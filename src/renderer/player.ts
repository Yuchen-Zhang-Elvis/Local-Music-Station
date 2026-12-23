import type { Track } from "../shared/music.js";
import { PlaybackQueue } from "../shared/playback-queue.js";

/** Single owner of the audio element and queue, separate from DOM rendering. */
export class Player {
	private readonly queue = new PlaybackQueue();
	private generation = 0;
	private error = "";

	public constructor(
		private readonly audio: HTMLAudioElement,
		private readonly onChange: () => void,
		private readonly source: (track: Track) => string = (track) => `localmusic://track/${track.id}`,
	) {
		for (const event of ["play", "pause", "timeupdate", "durationchange", "loadedmetadata", "volumechange", "ended"]) {
			audio.addEventListener(event, () => this.onChange());
		}
		audio.addEventListener("error", () => {
			if (this.current && audio.error) {
				this.error = "Unable to play this file. It may be missing or use an unsupported codec.";
				this.onChange();
			}
		});
		audio.addEventListener("ended", () => {
			if (!audio.loop) void this.advance(false);
		});
	}

	public get current(): Track | undefined {
		return this.queue.current;
	}
	public get playing(): boolean {
		return !this.audio.paused && !this.audio.ended;
	}
	public get time(): number {
		return this.audio.currentTime || 0;
	}
	public get duration(): number {
		return Number.isFinite(this.audio.duration) ? this.audio.duration : (this.current?.duration ?? 0);
	}
	public get loop(): boolean {
		return this.audio.loop;
	}
	public get volume(): number {
		return this.audio.volume;
	}
	public get message(): string {
		return this.error;
	}
	public get position(): number {
		return this.queue.position;
	}
	public get size(): number {
		return this.queue.size;
	}

	/** Replaces the queue and stops any track from the previous library. */
	public replace(tracks: readonly Track[]): void {
		this.generation++;
		this.audio.pause();
		this.audio.removeAttribute("src");
		this.audio.load();
		this.queue.replace(tracks);
		this.error = "";
		this.onChange();
	}

	/** Updates displayed metadata without reloading the current audio. */
	public refreshTracks(tracks: readonly Track[]): void {
		this.queue.refresh(tracks);
		this.onChange();
	}

	private async playAudio(): Promise<void> {
		const generation = ++this.generation;
		try {
			await this.audio.play();
		} catch (error) {
			if (generation === this.generation) this.error = error instanceof Error ? error.message : "Playback failed";
		}
		if (generation === this.generation) this.onChange();
	}

	private async load(track: Track | undefined): Promise<void> {
		if (!track) return;
		this.error = "";
		this.audio.src = this.source(track);
		this.onChange();
		await this.playAudio();
	}

	public async select(id: string): Promise<void> {
		await this.load(this.queue.select(id));
	}
	public async advance(wrap = true): Promise<void> {
		await this.load(this.queue.next(wrap));
	}
	public async previous(): Promise<void> {
		if (this.time > 3) {
			this.seek(0);
			return;
		}
		await this.load(this.queue.previous());
	}
	public async toggle(): Promise<void> {
		if (!this.current) {
			await this.advance();
			return;
		}
		if (this.playing) {
			this.generation++;
			this.audio.pause();
		} else {
			this.error = "";
			await this.playAudio();
		}
	}
	public seek(seconds: number): void {
		if (Number.isFinite(this.audio.duration) && Number.isFinite(seconds)) {
			this.audio.currentTime = Math.max(0, Math.min(seconds, this.audio.duration));
		}
		this.onChange();
	}
	public toggleLoop(): void {
		this.audio.loop = !this.audio.loop;
		this.onChange();
	}
	public setVolume(volume: number): void {
		this.audio.volume = Math.max(0, Math.min(1, volume));
	}
}
