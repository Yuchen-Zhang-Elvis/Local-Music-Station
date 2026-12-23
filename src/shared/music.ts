import type { DynamicPlaylist, LibraryAction, Tag } from "./library.js";

/** Metadata for a local track. Playback ID is derived from the absolute path; content identity is separate. */
export interface Track {
	readonly id: string;
	readonly contentHash?: string;
	readonly songId?: string;
	readonly tags?: readonly Tag[];
	readonly title: string;
	readonly artist: string;
	readonly album: string;
	readonly duration: number | null;
	readonly relativePath: string;
}

export interface MusicLibrary {
	readonly folder: string;
	readonly tracks: readonly Track[];
	readonly warnings: readonly string[];
	readonly playlists?: readonly DynamicPlaylist[];
}

/** Only the operations required by the renderer are exposed across IPC. */
export interface MusicAPI {
	chooseFolder(): Promise<MusicLibrary | null>;
	rescan(): Promise<MusicLibrary | null>;
	updateLibrary(action: LibraryAction): Promise<MusicLibrary>;
	listPlaylists(): Promise<readonly DynamicPlaylist[]>;
}

/** Returns a clock-style representation of a duration measured in seconds. */
export function formatTime(seconds: number | null): string {
	if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return "--:--";
	const total = Math.floor(seconds);
	const minutes = Math.floor(total / 60);
	return `${minutes}:${String(total % 60).padStart(2, "0")}`;
}

/** Returns matching tracks without changing the original library or its order. */
export function searchTracks(tracks: readonly Track[], query: string): Track[] {
	const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
	return tracks.filter((track) => {
		const text = [track.title, track.artist, track.album, track.relativePath].join(" ").toLowerCase();
		return words.every((word) => text.includes(word));
	});
}
