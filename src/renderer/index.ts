import { formatTime, type MusicAPI, type MusicLibrary, searchTracks, type Track } from "../shared/music.js";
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

/** Renders the library without inserting untrusted metadata as HTML. */
function renderLibrary(): void {
	const tracks = searchTracks(library?.tracks ?? [], search.value);
	const fragment = document.createDocumentFragment();
	for (const [index, track] of tracks.entries()) {
		const row = document.createElement("tr");
		row.dataset.id = track.id;
		const number = row.insertCell();
		number.className = "number";
		number.textContent = String(index + 1).padStart(2, "0");
		const title = row.insertCell();
		const button = document.createElement("button");
		button.className = "track-button";
		button.textContent = track.title;
		button.title = track.relativePath;
		button.addEventListener("click", () => void player.select(track.id));
		title.append(button);
		for (const value of [track.artist, track.album, formatTime(track.duration)]) {
			const cell = row.insertCell();
			cell.textContent = value;
			cell.title = value;
		}
		row.addEventListener("dblclick", () => void player.select(track.id));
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
			? "试试不同的关键词。"
			: "支持 MP3、FLAC、WAV、OGG、M4A 等常见格式。";
	updateActiveRow();
}
function updateActiveRow(): void {
	const current = player.current?.id;
	for (const row of rows.rows) {
		const active = row.dataset.id === current;
		row.classList.toggle("active", active);
		row.setAttribute("aria-selected", String(active));
		row.cells[0].textContent = active ? (player.playing ? "♪" : "•") : String(row.rowIndex).padStart(2, "0");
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
	choose.disabled = true;
	rescan.disabled = true;
	element("status").textContent = "正在扫描音乐文件…";
	try {
		const result = await action();
		if (result) {
			library = result;
			search.value = "";
			player.replace(result.tracks);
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
		choose.disabled = false;
		rescan.disabled = !library;
	}
}
choose.addEventListener("click", () => void scan(() => window.music.chooseFolder()));
rescan.addEventListener("click", () => void scan(() => window.music.rescan()));
search.addEventListener("input", renderLibrary);
play.addEventListener("click", () => void player.toggle());
previous.addEventListener("click", () => void player.previous());
next.addEventListener("click", () => void player.advance());
loop.addEventListener("click", () => player.toggleLoop());
progress.addEventListener("input", () => player.seek(Number(progress.value)));
volume.addEventListener("input", () => player.setVolume(Number(volume.value)));
startTheme();
renderLibrary();
renderPlayer();
