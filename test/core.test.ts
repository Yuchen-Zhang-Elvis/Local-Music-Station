import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { parseRange, serveAudio } from "../src/server/services/media.js";
import { scanLibrary } from "../src/server/services/scanner.js";
import { formatTime, searchTracks, type Track } from "../src/shared/music.js";
import { PlaybackQueue } from "../src/shared/playback-queue.js";

const track = (id: string, title: string): Track => ({
	id,
	title,
	artist: "Artist",
	album: "Album",
	duration: 60,
	relativePath: `${id}.mp3`,
});
const a = track("a", "First song");
const b = track("b", "Second song");

describe("PlaybackQueue", () => {
	test("empty queue has no selection or next track", () => {
		const queue = new PlaybackQueue();
		expect(queue.current).toBeUndefined();
		expect(queue.next()).toBeUndefined();
		expect(queue.previous()).toBeUndefined();
	});
	test("selects tracks by ID and preserves selection on invalid ID", () => {
		const queue = new PlaybackQueue();
		queue.replace([a, b]);
		expect(queue.select("b")).toEqual(b);
		expect(queue.select("missing")).toBeUndefined();
		expect(queue.current).toEqual(b);
	});
	test("manual navigation wraps but automatic navigation stops", () => {
		const queue = new PlaybackQueue();
		queue.replace([a, b]);
		expect(queue.next()).toEqual(a);
		expect(queue.previous()).toEqual(b);
		expect(queue.next(false)).toBeUndefined();
		expect(queue.current).toEqual(b);
		expect(queue.next()).toEqual(a);
	});
	test("replacing a queue copies the array and resets selection", () => {
		const queue = new PlaybackQueue();
		const tracks = [a, b];
		queue.replace(tracks);
		tracks.pop();
		expect(queue.size).toBe(2);
		queue.next();
		queue.replace([b]);
		expect(queue.current).toBeUndefined();
		expect(queue.next()).toEqual(b);
	});
});

describe("Music library utilities", () => {
	test("search matches multiple words without mutating library", () => {
		const tracks = [a, b];
		expect(searchTracks(tracks, "ARTIST first")).toEqual([a]);
		expect(searchTracks(tracks, "   ")).toEqual(tracks);
		expect(searchTracks(tracks, "missing")).toEqual([]);
		expect(tracks).toHaveLength(2);
	});
	test("formats valid and unknown durations", () => {
		expect(formatTime(65.9)).toBe("1:05");
		expect(formatTime(0)).toBe("0:00");
		expect(formatTime(null)).toBe("--:--");
		expect(formatTime(Infinity)).toBe("--:--");
	});
	test("recursively scans supported files and falls back on metadata failure", async () => {
		const root = await mkdtemp(join(tmpdir(), "music-test-"));
		try {
			await mkdir(join(root, "nested"));
			await writeFile(join(root, "b.MP3"), "fake audio");
			await writeFile(join(root, "nested", "a.wav"), "fake audio");
			await writeFile(join(root, "ignore.txt"), "not audio");
			const fakeRead = async (path: string) => {
				if (path.endsWith(".wav")) throw Error("invalid tags");
				return { title: "Zebra", artist: "Tester", duration: 90 };
			};
			const result = await scanLibrary(root, fakeRead);
			expect(result.library.tracks.map((t) => t.title)).toEqual(["a", "Zebra"]);
			expect(result.library.warnings).toHaveLength(1);
			expect(result.paths.size).toBe(2);
			expect((await scanLibrary(root, fakeRead)).library.tracks.map((t) => t.id)).toEqual(
				result.library.tracks.map((t) => t.id),
			);
		} finally {
			await rm(root, { recursive: true, force: true });
		}
	});
	test("empty folder returns an empty library", async () => {
		const root = await mkdtemp(join(tmpdir(), "music-empty-"));
		try {
			expect((await scanLibrary(root, async () => ({}))).library.tracks).toEqual([]);
		} finally {
			await rm(root, { recursive: true, force: true });
		}
	});
});

describe("Audio streaming", () => {
	test("parses explicit, open-ended and suffix ranges", () => {
		expect(parseRange("bytes=2-4", 10)).toEqual({ start: 2, end: 4 });
		expect(parseRange("bytes=7-", 10)).toEqual({ start: 7, end: 9 });
		expect(parseRange("bytes=-3", 10)).toEqual({ start: 7, end: 9 });
		expect(parseRange("bytes=7-99", 10)).toEqual({ start: 7, end: 9 });
	});
	test("rejects invalid and unsatisfiable ranges", () => {
		for (const value of ["bytes=10-", "bytes=5-2", "bytes=-0", "bytes=-", "bytes=1-2,4-5", "wrong"]) {
			expect(parseRange(value, 10)).toBeUndefined();
		}
	});
	test("streams approved bytes, rejects unknown IDs, handles HEAD and ranges", async () => {
		const root = await mkdtemp(join(tmpdir(), "music-stream-"));
		try {
			const path = join(root, "song.mp3");
			await writeFile(path, "0123456789");
			const paths = new Map([["approved", path]]);
			const url = "localmusic://track/approved";
			const full = await serveAudio(new Request(url), paths);
			expect(full.status).toBe(200);
			expect(await full.text()).toBe("0123456789");
			const part = await serveAudio(new Request(url, { headers: { Range: "bytes=2-4" } }), paths);
			expect(part.status).toBe(206);
			expect(part.headers.get("content-range")).toBe("bytes 2-4/10");
			expect(await part.text()).toBe("234");
			const head = await serveAudio(new Request(url, { method: "HEAD" }), paths);
			expect(head.headers.get("content-length")).toBe("10");
			expect(await head.text()).toBe("");
			expect((await serveAudio(new Request(url, { headers: { Range: "bytes=20-" } }), paths)).status).toBe(416);
			expect((await serveAudio(new Request("localmusic://track/unknown"), paths)).status).toBe(404);
			expect((await serveAudio(new Request("localmusic://other/approved"), paths)).status).toBe(404);
		} finally {
			await rm(root, { recursive: true, force: true });
		}
	});
});
