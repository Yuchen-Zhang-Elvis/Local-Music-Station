import { rejects } from "node:assert/strict";
import { copyFile, mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, test } from "vitest";
import { LibraryStore } from "../src/server/services/library-store.js";
import { scanLibrary } from "../src/server/services/scanner.js";
import { filterTracks, type PlaylistRule, type Tag } from "../src/shared/library.js";
import type { MusicLibrary, Track } from "../src/shared/music.js";
import { PlaybackQueue } from "../src/shared/playback-queue.js";

const track = (id: string, tags: Tag[] = []): Track => ({
	id,
	contentHash: id.repeat(64),
	title: `Song ${id}`,
	artist: "Artist",
	album: "Album",
	duration: 60,
	relativePath: `${id}.mp3`,
	tags,
});
const a = track("a");
const b = track("b");
const library: MusicLibrary = { folder: "test", tracks: [a, b], warnings: [] };
const five: Tag[] = ["中文", "流行", "燃", "驾驶", "运动"];

async function withStore(run: (store: LibraryStore, path: string, root: string) => Promise<void>): Promise<void> {
	const root = await mkdtemp(join(tmpdir(), "local-music-store-"));
	const path = join(root, "data", "library-v1.json");
	try {
		await run(new LibraryStore(path), path, root);
	} finally {
		await rm(root, { recursive: true, force: true });
	}
}

describe("Content identity", () => {
	test("preserves the content hash across rename, copy and folder changes while playback IDs differ", async () => {
		await withStore(async (store, path, root) => {
			const first = join(root, "first");
			const second = join(root, "second");
			await mkdir(first);
			await mkdir(second);
			await writeFile(join(first, "original.mp3"), "identical audio bytes");
			const original = await scanLibrary(first, async () => ({}));
			const originalTrack = original.library.tracks[0];
			await store.update(original.library, {
				kind: "tags",
				ids: [originalTrack.id],
				tags: ["中文"],
				operation: "replace",
			});
			await rename(join(first, "original.mp3"), join(second, "moved.mp3"));
			await copyFile(join(second, "moved.mp3"), join(second, "copy.wav"));
			const scan = await scanLibrary(second, async () => ({}));
			const restored = await new LibraryStore(path).view(scan.library);
			expect(scan.paths.size).toBe(2);
			expect(new Set(restored.tracks.map((t) => t.id)).size).toBe(2);
			for (const t of restored.tracks) {
				expect(t.contentHash).toBe(originalTrack.contentHash);
				expect(t.id === originalTrack.id).toBe(false);
				expect(t.tags).toEqual(["中文"]);
			}
			await writeFile(join(second, "moved.mp3"), "different audio bytes");
			const changed = await store.view((await scanLibrary(second, async () => ({}))).library);
			expect(changed.tracks.find((t) => t.relativePath === "moved.mp3")?.tags).toEqual([]);
		});
	});
});

describe("Persistent smart library", () => {
	test("starts empty and persists metadata and unique tags across repository instances", async () => {
		await withStore(async (store, path) => {
			expect((await store.view(library)).tracks[0].tags).toEqual([]);
			await store.update(library, { kind: "tags", ids: ["a"], tags: ["燃", "燃"], operation: "add" });
			await store.update(library, {
				kind: "metadata",
				id: "a",
				metadata: { title: "New title", artist: "New artist" },
			});
			const restored = await new LibraryStore(path).view(library);
			expect(restored.tracks[0].tags).toEqual(["燃"]);
			expect(restored.tracks[0].title).toBe("New title");
			expect(restored.tracks[0].album).toBe("Album");
			expect(restored.tracks[1].title).toBe("Song b");
			const reset = await store.update(library, { kind: "metadata", id: "a", metadata: { title: "", artist: "" } });
			expect(reset.tracks[0].title).toBe(a.title);
			expect(reset.tracks[0].artist).toBe(a.artist);
		});
	});
	test("enforces five tags and rejects unknown tags and IDs without partial writes", async () => {
		await withStore(async (store, path) => {
			await store.update(library, { kind: "tags", ids: ["b"], tags: five, operation: "replace" });
			const before = await readFile(path, "utf8");
			await rejects(store.update(library, { kind: "tags", ids: ["a", "b"], tags: ["治愈"], operation: "add" }));
			await rejects(store.update(library, { kind: "tags", ids: ["a"], tags: ["custom"], operation: "add" }));
			await rejects(store.update(library, { kind: "tags", ids: ["a", "missing"], tags: ["燃"], operation: "replace" }));
			expect(await readFile(path, "utf8")).toBe(before);
		});
	});
	test("supports batch add, remove and replace including identical copies", async () => {
		await withStore(async (store) => {
			const copies = { ...library, tracks: [a, { ...a, id: "copy" }, b] };
			const added = await store.update(copies, {
				kind: "tags",
				ids: ["a", "copy", "b"],
				tags: ["燃", "驾驶"],
				operation: "add",
			});
			expect(added.tracks.map((t) => t.tags)).toEqual([
				["燃", "驾驶"],
				["燃", "驾驶"],
				["燃", "驾驶"],
			]);
			const removed = await store.update(copies, { kind: "tags", ids: ["copy"], tags: ["燃"], operation: "remove" });
			expect(removed.tracks.map((t) => t.tags)).toEqual([["驾驶"], ["驾驶"], ["燃", "驾驶"]]);
			const replaced = await store.update(copies, { kind: "tags", ids: ["a", "b"], tags: [], operation: "replace" });
			expect(replaced.tracks.map((t) => t.tags)).toEqual([[], [], []]);
		});
	});
	test("explicitly links different encodings and preserves target overrides", async () => {
		await withStore(async (store, path) => {
			await store.update(library, { kind: "tags", ids: ["a"], tags: ["中文"], operation: "replace" });
			await store.update(library, { kind: "tags", ids: ["b"], tags: ["燃"], operation: "replace" });
			await store.update(library, { kind: "metadata", id: "a", metadata: { title: "Main" } });
			await store.update(library, { kind: "metadata", id: "b", metadata: { title: "Other", artist: "Artist B" } });
			const linked = await store.update(library, { kind: "link", target: "a", source: "b" });
			expect(linked.tracks[0].songId).toBe(linked.tracks[1].songId);
			expect(linked.tracks.map((t) => t.title)).toEqual(["Main", "Main"]);
			expect(linked.tracks[0].tags).toEqual(["中文", "燃"]);
			const otherFolder = await new LibraryStore(path).view({ ...library, tracks: [{ ...b, id: "moved" }] });
			expect(otherFolder.tracks[0].artist).toBe("Artist B");
			expect(otherFolder.tracks[0].tags).toEqual(["中文", "燃"]);
		});
	});
	test("rejects link when union of tags exceeds the limit", async () => {
		await withStore(async (store, path) => {
			await store.update(library, { kind: "tags", ids: ["a"], tags: five, operation: "replace" });
			await store.update(library, { kind: "tags", ids: ["b"], tags: ["治愈"], operation: "replace" });
			const before = await readFile(path, "utf8");
			await rejects(store.update(library, { kind: "link", target: "a", source: "b" }));
			expect(await readFile(path, "utf8")).toBe(before);
		});
	});
	test("saves, updates, reloads and deletes playlist rules rather than track IDs", async () => {
		await withStore(async (store, path) => {
			const rule: PlaylistRule = { query: "Song", tags: ["燃"], mode: "and" };
			const saved = await store.update(library, { kind: "save-playlist", name: "Workout", rule });
			const id = saved.playlists?.[0].id;
			if (!id) throw new Error("Missing playlist ID");
			expect(filterTracks(saved.tracks, rule)).toEqual([]);
			const tagged = await store.update(library, { kind: "tags", ids: ["b"], tags: ["燃"], operation: "add" });
			const restored = await new LibraryStore(path).view(library);
			expect(filterTracks(tagged.tracks, restored.playlists?.[0] ?? rule).map((t) => t.id)).toEqual(["b"]);
			await rejects(store.update(library, { kind: "save-playlist", name: "workout", rule }));
			const updated = await store.update(library, {
				kind: "save-playlist",
				id,
				name: "Drive",
				rule: { ...rule, tags: [], mode: "or" },
			});
			expect(updated.playlists?.[0].name).toBe("Drive");
			expect(filterTracks(updated.tracks, updated.playlists?.[0] ?? rule)).toHaveLength(2);
			await store.update(library, { kind: "delete-playlist", id });
			expect(await new LibraryStore(path).playlists()).toEqual([]);
			expect((await store.view(library)).tracks[1].tags).toEqual(["燃"]);
		});
	});
	test("rejects editing unidentified tracks and malformed commands", async () => {
		await withStore(async (store) => {
			const unidentified = { ...library, tracks: [{ ...a, contentHash: undefined }] };
			await rejects(store.update(unidentified, { kind: "metadata", id: "a", metadata: { title: "bad" } }));
			await rejects(store.update(library, { kind: "tags", ids: ["a"], tags: [], operation: "bad" }));
			await rejects(
				store.update(library, { kind: "save-playlist", name: "bad", rule: { query: "", tags: [], mode: "bad" } }),
			);
		});
	});
	test("preserves malformed database files instead of silently overwriting them", async () => {
		await withStore(async (store, path) => {
			await mkdir(dirname(path), { recursive: true });
			await writeFile(path, "{ broken json");
			await rejects(store.view(library));
			await rejects(store.update(library, { kind: "tags", ids: ["a"], tags: [], operation: "replace" }));
			expect(await readFile(path, "utf8")).toBe("{ broken json");
		});
	});
});

describe("Smart filters and playback", () => {
	test("supports AND, OR, empty tags and text search without changing input order", () => {
		const tracks = [track("a", ["中文", "燃"]), track("b", ["燃"]), track("c", [])];
		const rule: PlaylistRule = { query: "", tags: ["中文", "燃"], mode: "and" };
		expect(filterTracks(tracks, rule).map((t) => t.id)).toEqual(["a"]);
		expect(filterTracks(tracks, { ...rule, mode: "or" }).map((t) => t.id)).toEqual(["a", "b"]);
		expect(filterTracks(tracks, { ...rule, tags: [], mode: "or" })).toEqual(tracks);
		expect(filterTracks(tracks, { ...rule, query: "b.mp3", mode: "or" }).map((t) => t.id)).toEqual(["b"]);
	});
	test("refreshes queue metadata without moving the selection or changing order", () => {
		const queue = new PlaybackQueue();
		queue.replace([b, a]);
		queue.select("b");
		queue.refresh([
			{ ...a, title: "New A" },
			{ ...b, title: "New B" },
		]);
		expect(queue.current?.title).toBe("New B");
		expect(queue.position).toBe(0);
		expect(queue.next()?.title).toBe("New A");
		expect(queue.size).toBe(2);
	});
});
