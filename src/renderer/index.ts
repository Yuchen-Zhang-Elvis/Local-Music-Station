import { filterTracks, type LibraryAction } from "../shared/library.js";
import { formatTime, type MusicAPI, type MusicLibrary, type Track } from "../shared/music.js";
import { LibraryTools } from "./library-tools.js";
import { Player } from "./player.js";
import { startTheme } from "./theme.js";

declare global {
	interface Window {
		music: MusicAPI;
	}
}
function element<T extends HTMLElement>(id: string): T {
	const node = document.getElementById(id);
	if (!node) throw new Error(`Missing element: ${id}`);
	return node as T;
}
const choose = element<HTMLButtonElement>("choose");
const rescan = element<HTMLButtonElement>("rescan");
const search = element<HTMLInputElement>("search");
const rows = element<HTMLTableSectionElement>("rows");
const play = element<HTMLButtonElement>("play");
const previous = element<HTMLButtonElement>("previous");
const next = element<HTMLButtonElement>("next");
const loop = element<HTMLButtonElement>("loop");
const progress = element<HTMLInputElement>("progress");
const volume = element<HTMLInputElement>("volume");
const audio = element<HTMLAudioElement>("audio");
let library: MusicLibrary | null = null;
let selectedId: string | undefined;
let selectedPlaying = false;
const player = new Player(audio, renderPlayer);
let queueIds: string[] = [];
let busy = false;
const tools = new LibraryTools({ changed: renderLibrary, mutate, playView, search });

function visibleTracks(): Track[] {
	return filterTracks(library?.tracks ?? [], tools.rule);
}

function replaceQueue(tracks: readonly Track[]): void {
	queueIds = tracks.map((track) => track.id);
	player.replace(tracks);
}

function playTrack(id: string): void {
	const scope = tools.playlistId ? visibleTracks() : (library?.tracks ?? []);
	if (scope.length !== queueIds.length || scope.some((track, i) => track.id !== queueIds[i])) {
		replaceQueue(scope);
	}
	void player.select(id);
}

function playView(): void {
	const tracks = visibleTracks();
	if (!tracks.length) return;
	replaceQueue(tracks);
	void player.select(tracks[0].id);
}

function setBusy(value: boolean): void {
	busy = value;
	choose.disabled = value;
	rescan.disabled = value || !library;
	tools.setBusy(value);
}

async function mutate(action: LibraryAction): Promise<void> {
	if (busy) throw new Error("请等待当前操作完成");
	setBusy(true);
	try {
		const result = await window.music.updateLibrary(action);
		library = result;
		tools.setPlaylists(result.playlists ?? []);
		player.refreshTracks(result.tracks);
		renderLibrary();
		element("library-message").textContent = "已保存到本地音乐库";
	} finally {
		setBusy(false);
	}
}

/** Renders the library without inserting untrusted metadata as HTML. */
function renderLibrary(): void {
	const tracks = visibleTracks();
	tools.refresh(tracks, library !== null);
	const fragment = document.createDocumentFragment();
	for (const [index, track] of tracks.entries()) {
		const row = document.createElement("tr");
		row.dataset.id = track.id;
		const number = row.insertCell();
		number.className = "number";
		const checkbox = document.createElement("input");
		checkbox.type = "checkbox";
		checkbox.className = "track-select";
		checkbox.checked = tools.isSelected(track.id);
		checkbox.dataset.unavailable = String(!track.contentHash);
		checkbox.disabled = busy || !track.contentHash;
		checkbox.setAttribute("aria-label", `选择 ${track.title}`);
		if (!track.contentHash) checkbox.title = "无法识别文件内容，不能保存标签";
		checkbox.addEventListener("change", () => tools.setSelected(track.id, checkbox.checked));
		const marker = document.createElement("span");
		marker.className = "track-number";
		marker.textContent = String(index + 1).padStart(2, "0");
		number.append(checkbox, marker);
		const title = row.insertCell();
		const button = document.createElement("button");
		button.className = "track-button";
		button.textContent = track.title;
		button.title = track.relativePath;
		button.addEventListener("click", (event) => {
			if (event.detail <= 1) playTrack(track.id);
		});
		title.append(button);
		if (track.tags?.length) {
			const chips = document.createElement("div");
			chips.className = "track-tags";
			for (const tag of track.tags) {
				const chip = document.createElement("span");
				chip.textContent = tag;
				chips.append(chip);
			}
			title.append(chips);
		}
		for (const value of [track.artist, track.album, formatTime(track.duration)]) {
			const cell = row.insertCell();
			cell.textContent = value;
			cell.title = value;
		}
		row.addEventListener("dblclick", (event) => {
			if (event.target instanceof Element && event.target.closest("button, input, label")) return;
			playTrack(track.id);
		});
		fragment.append(row);
	}
	rows.replaceChildren(fragment);
	element("count").textContent = `${tracks.length} / ${library?.tracks.length ?? 0} 首`;
	element("empty").hidden = tracks.length > 0;
	element("empty-title").textContent = !library
		? "你的音乐，从这里开始"
		: library.tracks.length
			? "没有找到匹配的歌曲"
			: "文件夹中没有支持的音频";
	element("empty-detail").textContent = !library
		? "选择本地文件夹，建立你的私人音乐库。"
		: library.tracks.length
			? "试试不同的关键词或标签筛选条件。"
			: "支持 MP3、FLAC、WAV、OGG、M4A 等常见格式。";
	updateActiveRow();
}
function updateActiveRow(): void {
	const current = player.current?.id;
	for (const row of rows.rows) {
		const active = row.dataset.id === current;
		row.classList.toggle("active", active);
		row.setAttribute("aria-selected", String(active));
		row.classList.toggle("playing", active && player.playing);
		const marker = row.querySelector(".track-number");
		if (marker) marker.textContent = active ? (player.playing ? "♪" : "•") : String(row.rowIndex).padStart(2, "0");
	}
	selectedId = current;
	selectedPlaying = player.playing;
}
function renderPlayer(): void {
	const track: Track | undefined = player.current;
	element("now-title").textContent = track?.title ?? "尚未播放";
	element("now-artist").textContent = track?.artist ?? "选择一首歌曲";
	element("elapsed").textContent = formatTime(player.time);
	element("duration").textContent = formatTime(track ? player.duration : null);
	element("queue-position").textContent = track ? `队列 ${player.position + 1} / ${player.size}` : "未选择歌曲";
	progress.max = String(player.duration || 1);
	progress.value = String(player.time);
	progress.disabled = !track || !Number.isFinite(audio.duration);
	play.textContent = player.playing ? "Ⅱ" : "▶";
	play.title = player.playing ? "暂停" : "播放";
	play.setAttribute("aria-label", play.title);
	for (const control of [play, previous, next]) control.disabled = player.size === 0;
	loop.classList.toggle("enabled", player.loop);
	loop.setAttribute("aria-pressed", String(player.loop));
	volume.value = String(player.volume);
	element("player-error").textContent = player.message;
	if (selectedId !== track?.id || selectedPlaying !== player.playing) updateActiveRow();
}
async function scan(action: () => Promise<MusicLibrary | null>): Promise<void> {
	if (busy) return;
	setBusy(true);
	element("status").textContent = "正在扫描音乐文件…";
	try {
		const result = await action();
		if (result) {
			library = result;
			tools.clearSelection();
			tools.setPlaylists(result.playlists ?? []);
			// Saved rules remain selected across folder changes; ad-hoc search is reset.
			tools.selectPlaylist(tools.playlistId);
			replaceQueue(tools.playlistId ? visibleTracks() : result.tracks);
			element("folder").textContent = result.folder;
			element("folder").title = result.folder;
			element("warnings").hidden = result.warnings.length === 0;
			element("warning-list").textContent = result.warnings.join("\n");
			element("warning-count").textContent = `${result.warnings.length} 条扫描提示`;
			renderLibrary();
		}
		element("status").textContent = library ? `已加载 ${library.tracks.length} 首歌曲` : "等待选择文件夹";
	} catch (error) {
		element("status").textContent = `扫描失败：${error instanceof Error ? error.message : String(error)}`;
	} finally {
		setBusy(false);
	}
}
choose.addEventListener("click", () => void scan(() => window.music.chooseFolder()));
rescan.addEventListener("click", () => void scan(() => window.music.rescan()));
search.addEventListener("input", () => {
	tools.clearSelection();
	renderLibrary();
});
play.addEventListener("click", () => void player.toggle());
previous.addEventListener("click", () => void player.previous());
next.addEventListener("click", () => void player.advance());
loop.addEventListener("click", () => player.toggleLoop());
progress.addEventListener("input", () => player.seek(Number(progress.value)));
volume.addEventListener("input", () => player.setVolume(Number(volume.value)));
startTheme();
renderLibrary();
renderPlayer();

// Load saved rules even before the user selects a folder. Avoid overwriting a newer scan.
void window.music
	.listPlaylists()
	.then((playlists) => {
		if (!library) {
			tools.setPlaylists(playlists);
			renderLibrary();
		}
	})
	.catch((error: unknown) => {
		element("library-message").textContent = error instanceof Error ? error.message : String(error);
	});
