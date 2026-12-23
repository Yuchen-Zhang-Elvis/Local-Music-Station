import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import {
	type DynamicPlaylist,
	MAX_TAGS,
	type MetadataOverride,
	type PlaylistRule,
	TAGS,
	type Tag,
} from "../../shared/library.js";
import type { MusicLibrary, Track } from "../../shared/music.js";

interface SongRecord {
	id: string;
	hashes: string[];
	tags: Tag[];
	metadata: MetadataOverride;
}
interface Database {
	version: 1;
	songs: SongRecord[];
	playlists: DynamicPlaylist[];
}

function object(value: unknown): Record<string, unknown> {
	if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("无效的数据对象");
	return value as Record<string, unknown>;
}
function text(value: unknown, max: number, allowEmpty = false): string {
	if (typeof value !== "string" || value.length > max || (!allowEmpty && !value.trim())) {
		throw new Error("无效的文本或长度超限");
	}
	return value.trim();
}
function array(value: unknown): unknown[] {
	if (!Array.isArray(value)) throw new Error("无效的列表");
	return value;
}
function hash(value: unknown): string {
	if (typeof value !== "string" || !/^[a-f0-9]{64}$/.test(value)) throw new Error("无效的文件身份");
	return value;
}
function tagList(value: unknown, max = TAGS.length): Tag[] {
	const tags: Tag[] = [];
	for (const item of array(value)) {
		if (!TAGS.includes(item as Tag)) throw new Error("存在未知标签");
		const tag = item as Tag;
		if (!tags.includes(tag)) tags.push(tag);
	}
	if (tags.length > max) throw new Error(`每首歌最多 ${max} 个标签`);
	return tags;
}
function metadata(value: unknown): MetadataOverride {
	const raw = object(value);
	const result: { title?: string; artist?: string; album?: string } = {};
	for (const field of ["title", "artist", "album"] as const) {
		if (raw[field] !== undefined) {
			const trimmed = text(raw[field], 300, true);
			if (trimmed) result[field] = trimmed;
		}
	}
	return result;
}
function rule(value: unknown): PlaylistRule {
	const raw = object(value);
	if (raw.mode !== "and" && raw.mode !== "or") throw new Error("无效的筛选模式");
	return { query: text(raw.query, 300, true), tags: tagList(raw.tags), mode: raw.mode };
}
function decode(value: unknown): Database {
	const raw = object(value);
	if (raw.version !== 1) throw new Error("不支持的音乐库数据版本");
	const hashes = new Set<string>();
	const ids = new Set<string>();
	const songs = array(raw.songs).map((value): SongRecord => {
		const item = object(value);
		const id = text(item.id, 100);
		const aliases = array(item.hashes).map(hash);
		if (!aliases.length || ids.has(id)) throw new Error("重复或缺失歌曲身份");
		ids.add(id);
		for (const alias of aliases) {
			if (hashes.has(alias)) throw new Error("重复的内容哈希");
			hashes.add(alias);
		}
		return { id, hashes: aliases, tags: tagList(item.tags, MAX_TAGS), metadata: metadata(item.metadata) };
	});
	const playlistIds = new Set<string>();
	const playlists = array(raw.playlists).map((value): DynamicPlaylist => {
		const item = object(value);
		const id = text(item.id, 100);
		if (playlistIds.has(id)) throw new Error("重复的歌单身份");
		playlistIds.add(id);
		return { id, name: text(item.name, 80), ...rule(item) };
	});
	return { version: 1, songs, playlists };
}

/** Local JSON repository. Only validated commands can mutate it. */
export class LibraryStore {
	public constructor(private readonly path: string) {}

	private async load(): Promise<Database> {
		try {
			return decode(JSON.parse(await readFile(this.path, "utf8")));
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code === "ENOENT") return { version: 1, songs: [], playlists: [] };
			throw new Error("音乐库数据无法读取；原文件已保留，请检查备份。", { cause: error });
		}
	}

	private async save(data: Database): Promise<void> {
		await mkdir(dirname(this.path), { recursive: true });
		const temp = `${this.path}.${randomUUID()}.tmp`;
		try {
			await writeFile(temp, `${JSON.stringify(data, null, 2)}\n`, { flag: "wx", mode: 0o600, flush: true });
			await rename(temp, this.path);
		} finally {
			await rm(temp, { force: true }).catch(() => undefined);
		}
	}

	private decorate(library: MusicLibrary, data: Database): MusicLibrary {
		const byHash = new Map(data.songs.flatMap((song) => song.hashes.map((key) => [key, song] as const)));
		const tracks = library.tracks.map((track): Track => {
			const song = track.contentHash ? byHash.get(track.contentHash) : undefined;
			return { ...track, ...song?.metadata, songId: song?.id ?? track.contentHash, tags: song?.tags ?? [] };
		});
		return { ...library, tracks, playlists: data.playlists };
	}

	public async view(library: MusicLibrary): Promise<MusicLibrary> {
		return this.decorate(library, await this.load());
	}

	public async playlists(): Promise<readonly DynamicPlaylist[]> {
		return (await this.load()).playlists;
	}

	/** Caller serializes writes; validation failure never changes the on-disk snapshot. */
	public async update(library: MusicLibrary, action: unknown): Promise<MusicLibrary> {
		const data = await this.load();
		const input = object(action);
		const tracks = new Map(library.tracks.map((track) => [track.id, track]));
		const byHash = new Map(data.songs.flatMap((song) => song.hashes.map((key) => [key, song] as const)));
		const record = (id: unknown): SongRecord => {
			const track = tracks.get(text(id, 100));
			if (!track?.contentHash) throw new Error("歌曲不存在或无法识别文件内容，请重新扫描");
			const key = hash(track.contentHash);
			const existing = byHash.get(key);
			if (existing) return existing;
			const song = { id: key, hashes: [key], tags: [], metadata: {} };
			data.songs.push(song);
			byHash.set(key, song);
			return song;
		};
		switch (input.kind) {
			case "tags": {
				const ids = array(input.ids);
				if (!ids.length || ids.length > tracks.size) throw new Error("请选择有效歌曲");
				const tags = tagList(input.tags, MAX_TAGS);
				const operation = input.operation;
				if (operation !== "add" && operation !== "remove" && operation !== "replace") throw new Error("无效操作");
				for (const song of new Set(ids.map(record))) {
					const next =
						operation === "replace"
							? tags
							: operation === "add"
								? [...new Set([...song.tags, ...tags])]
								: song.tags.filter((tag) => !tags.includes(tag));
					song.tags = tagList(next, MAX_TAGS);
				}
				break;
			}
			case "metadata":
				record(input.id).metadata = metadata(input.metadata);
				break;
			case "link": {
				const target = record(input.target);
				const source = record(input.source);
				if (target !== source) {
					target.tags = tagList([...target.tags, ...source.tags], MAX_TAGS);
					target.metadata = { ...source.metadata, ...target.metadata };
					target.hashes.push(...source.hashes);
					data.songs = data.songs.filter((song) => song !== source);
				}
				break;
			}
			case "save-playlist": {
				const name = text(input.name, 80);
				const next = rule(input.rule);
				const id = input.id === undefined ? randomUUID() : text(input.id, 100);
				const index = data.playlists.findIndex((playlist) => playlist.id === id);
				if (input.id !== undefined && index < 0) throw new Error("歌单不存在");
				if (
					data.playlists.some((playlist) => playlist.id !== id && playlist.name.toLowerCase() === name.toLowerCase())
				) {
					throw new Error("歌单名称已存在");
				}
				const playlist = { id, name, ...next };
				if (index < 0) data.playlists.push(playlist);
				else data.playlists[index] = playlist;
				break;
			}
			case "delete-playlist": {
				const id = text(input.id, 100);
				if (!data.playlists.some((playlist) => playlist.id === id)) throw new Error("歌单不存在");
				data.playlists = data.playlists.filter((playlist) => playlist.id !== id);
				break;
			}
			default:
				throw new Error("不支持的音乐库操作");
		}
		await this.save(data);
		return this.decorate(library, data);
	}
}
