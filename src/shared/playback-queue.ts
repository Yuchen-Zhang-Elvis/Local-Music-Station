import type { Track } from "./music.js";

/** Maintains an ordered playback queue independently of the UI and audio engine. */
export class PlaybackQueue {
	private tracks: Track[] = [];
	private index = -1;

	public get current(): Track | undefined {
		return this.tracks[this.index];
	}
	public get size(): number {
		return this.tracks.length;
	}
	public get position(): number {
		return this.index;
	}

	/** Replaces the queue and resets the selection. */
	public replace(tracks: readonly Track[]): void {
		this.tracks = [...tracks];
		this.index = -1;
	}

	/** Refreshes metadata without changing queue membership or playback position. */
	public refresh(tracks: readonly Track[]): void {
		const byId = new Map(tracks.map((track) => [track.id, track]));
		this.tracks = this.tracks.map((track) => byId.get(track.id) ?? track);
	}

	/** Selects a track by ID, leaving the selection unchanged if it is absent. */
	public select(id: string): Track | undefined {
		const index = this.tracks.findIndex((track) => track.id === id);
		if (index === -1) return undefined;
		this.index = index;
		return this.current;
	}

	/** Advances to the next track. Automatic advancement stops at the last track. */
	public next(wrap = true): Track | undefined {
		if (this.size === 0) return undefined;
		if (this.index + 1 < this.size) this.index++;
		else if (wrap) this.index = 0;
		else return undefined;
		return this.current;
	}

	/** Selects the previous track, wrapping at the start of the queue. */
	public previous(): Track | undefined {
		if (this.size === 0) return undefined;
		this.index = this.index <= 0 ? this.size - 1 : this.index - 1;
		return this.current;
	}
}
