import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import { basename, extname, join, relative, resolve } from "node:path";
import type { MusicLibrary, Track } from "../../shared/music.js";

export const audioTypes: Readonly<Record<string, string>> = {
	".mp3": "audio/mpeg",
	".wav": "audio/wav",
	".flac": "audio/flac",
	".ogg": "audio/ogg",
	".oga": "audio/ogg",
	".opus": "audio/ogg",
	".m4a": "audio/mp4",
	".aac": "audio/aac",
	".webm": "audio/webm",
};

export interface AudioMetadata {
	title?: string;
	artist?: string;
	album?: string;
	duration?: number;
}
export type MetadataReader = (path: string) => Promise<AudioMetadata>;
export interface ScanResult {
	library: MusicLibrary;
	paths: Map<string, string>;
}

/** Recursively collects supported audio files, without following symbolic links. */
async function collectFiles(root: string, warnings: string[]): Promise<string[]> {
	const paths: string[] = [];
	const pending = [root];
	while (pending.length) {
		const folder = pending.pop();
		if (folder === undefined) break;
		try {
			for (const entry of await readdir(folder, { withFileTypes: true })) {
				const path = join(folder, entry.name);
				if (entry.isSymbolicLink()) continue;
				if (entry.isDirectory()) pending.push(path);
				else if (entry.isFile() && Object.hasOwn(audioTypes, extname(path).toLowerCase())) paths.push(path);
			}
		} catch (error) {
			if (folder === root) throw error;
			warnings.push(`Skipped inaccessible folder: ${relative(root, folder)}`);
		}
	}
	return paths;
}

/** Hash the complete file as a stream; reject files changing during the read. */
export async function hashFile(path: string): Promise<string> {
	const before = await stat(path);
	const hash = createHash("sha256");
	for await (const chunk of createReadStream(path)) hash.update(chunk);
	const after = await stat(path);
	if (before.size !== after.size || before.mtimeMs !== after.mtimeMs || before.ino !== after.ino) {
		throw new Error("File changed during scan");
	}
	return hash.digest("hex");
}

/** Reads metadata with bounded concurrency. Unreadable tags fall back to the file name. */
export async function scanLibrary(folder: string, readMetadata: MetadataReader): Promise<ScanResult> {
	const root = resolve(folder);
	const warnings: string[] = [];
	const files = await collectFiles(root, warnings);
	const paths = new Map<string, string>();
	const tracks: Track[] = [];
	let cursor = 0;
	const worker = async (): Promise<void> => {
		while (cursor < files.length) {
			const path = files[cursor++];
			const relativePath = relative(root, path);
			let tags: AudioMetadata = {};
			try {
				tags = await readMetadata(path);
			} catch {
				warnings.push(`Could not read metadata: ${relativePath}`);
			}
			let contentHash: string | undefined;
			try {
				contentHash = await hashFile(path);
			} catch {
				warnings.push(`Could not identify file contents: ${relativePath}`);
			}
			const id = createHash("sha256").update(path).digest("hex");
			paths.set(id, path);
			tracks.push({
				id,
				contentHash,
				relativePath,
				title: tags.title?.trim() || basename(path, extname(path)),
				artist: tags.artist?.trim() || "Unknown artist",
				album: tags.album?.trim() || "Unknown album",
				duration:
					typeof tags.duration === "number" && Number.isFinite(tags.duration) && tags.duration >= 0
						? tags.duration
						: null,
			});
		}
	};
	await Promise.all(Array.from({ length: Math.min(6, files.length) }, worker));
	tracks.sort(
		(a, b) =>
			a.title.localeCompare(b.title, undefined, { numeric: true }) || a.relativePath.localeCompare(b.relativePath),
	);
	return { library: { folder: root, tracks, warnings: warnings.sort() }, paths };
}
