import { searchTracks, type Track } from "./music.js";

/** Fixed catalog; IDs remain stable even if display labels change. */
export const TAG_GROUPS = [
	{ name: "语言", tags: ["中文", "英文", "日语", "韩语", "纯音乐", "其他语言"] },
	{ name: "曲风", tags: ["流行", "Funk", "R&B", "Rap", "摇滚", "爵士", "电子", "古风", "古典"] },
	{ name: "情绪", tags: ["Emo", "燃", "治愈", "轻松", "浪漫", "空灵", "史诗"] },
	{ name: "场景", tags: ["学习", "驾驶", "运动", "深夜"] },
] as const;
export type Tag = (typeof TAG_GROUPS)[number]["tags"][number];
export const MAX_TAGS = 5;
export const TAGS: readonly Tag[] = TAG_GROUPS.flatMap((group) => [...group.tags] as Tag[]);
export type FilterMode = "and" | "or";
export interface PlaylistRule {
	readonly query: string;
	readonly tags: readonly Tag[];
	readonly mode: FilterMode;
}
export interface DynamicPlaylist extends PlaylistRule {
	readonly id: string;
	readonly name: string;
}
export interface MetadataOverride {
	readonly title?: string;
	readonly artist?: string;
	readonly album?: string;
}
export type LibraryAction =
	| { kind: "tags"; ids: string[]; tags: Tag[]; operation: "add" | "remove" | "replace" }
	| { kind: "metadata"; id: string; metadata: MetadataOverride }
	| { kind: "link"; target: string; source: string }
	| { kind: "save-playlist"; id?: string; name: string; rule: PlaylistRule }
	| { kind: "delete-playlist"; id: string };

export function matchesTags(track: Track, rule: PlaylistRule): boolean {
	if (!rule.tags.length) return true;
	const tags = track.tags ?? [];
	return rule.mode === "and"
		? rule.tags.every((tag) => tags.includes(tag))
		: rule.tags.some((tag) => tags.includes(tag));
}

/** Rules are evaluated against the current library, never a saved list of paths. */
export function filterTracks(tracks: readonly Track[], rule: PlaylistRule): Track[] {
	return searchTracks(tracks, rule.query).filter((track) => matchesTags(track, rule));
}
