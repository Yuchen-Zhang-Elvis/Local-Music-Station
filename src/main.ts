import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { app, BrowserWindow, dialog, ipcMain, protocol } from "electron";
import { parseFile } from "music-metadata";
import { serveAudio } from "./server/services/media.js";
import { scanLibrary } from "./server/services/scanner.js";
import type { MusicLibrary } from "./shared/music.js";

protocol.registerSchemesAsPrivileged([
	{ scheme: "localmusic", privileges: { standard: true, secure: true, stream: true, supportFetchAPI: true } },
	{ scheme: "musicapp", privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);
let window: BrowserWindow | null = null;
let paths = new Map<string, string>();
let folder: string | null = null;
let busy = false;

/** Loads tags through a mature parser; the original music is never modified. */
async function loadLibrary(directory: string): Promise<MusicLibrary> {
	const result = await scanLibrary(directory, async (path) => {
		const { common, format } = await parseFile(path, { duration: true, skipCovers: true });
		return { title: common.title, artist: common.artist, album: common.album, duration: format.duration };
	});
	paths = result.paths;
	folder = result.library.folder;
	return result.library;
}

function createWindow(): void {
	window = new BrowserWindow({
		width: 1180,
		height: 780,
		minWidth: 760,
		minHeight: 530,
		title: "Local Music",
		backgroundColor: "#11151c",
		autoHideMenuBar: true,
		webPreferences: {
			preload: fileURLToPath(new URL("./preload.cjs", import.meta.url)),
			contextIsolation: true,
			nodeIntegration: false,
			sandbox: true,
		},
	});
	window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
	window.webContents.on("will-navigate", (event) => event.preventDefault());
	void window.loadURL("musicapp://app/public/index.html");
	window.on("closed", () => {
		window = null;
	});
}

void app.whenReady().then(() => {
	protocol.handle("localmusic", (request) => serveAudio(request, paths));
	// Serve only bundled UI assets; this scheme cannot browse the local disk.
	const root = fileURLToPath(new URL("../", import.meta.url));
	const allowed = new Set([
		"/public/index.html",
		"/public/style.css",
		"/dist/renderer/index.js",
		"/dist/renderer/player.js",
		"/dist/renderer/theme.js",
		"/dist/renderer/theme-clock.js",
		"/dist/shared/music.js",
		"/dist/shared/playback-queue.js",
	]);
	protocol.handle("musicapp", async (request) => {
		const url = new URL(request.url);
		if (url.hostname !== "app" || !allowed.has(url.pathname)) return new Response(null, { status: 404 });
		const path = resolve(root, `.${url.pathname}`);
		if (!path.startsWith(resolve(root) + sep)) return new Response(null, { status: 403 });
		try {
			const type = extname(path) === ".html" ? "text/html" : extname(path) === ".css" ? "text/css" : "text/javascript";
			return new Response(new Uint8Array(await readFile(path)), {
				headers: { "Content-Type": `${type}; charset=utf-8` },
			});
		} catch {
			return new Response(null, { status: 404 });
		}
	});
	ipcMain.handle("music:choose", async (event) => {
		if (!window || event.sender !== window.webContents || busy) return null;
		busy = true;
		try {
			const result = await dialog.showOpenDialog(window, {
				title: "Choose your music folder",
				properties: ["openDirectory"],
			});
			return result.canceled || !result.filePaths[0] ? null : await loadLibrary(result.filePaths[0]);
		} finally {
			busy = false;
		}
	});
	ipcMain.handle("music:rescan", async (event) => {
		if (!window || event.sender !== window.webContents || !folder || busy) return null;
		busy = true;
		try {
			return await loadLibrary(folder);
		} finally {
			busy = false;
		}
	});
	createWindow();
	app.on("activate", () => {
		if (!window) createWindow();
	});
});
app.on("window-all-closed", () => {
	if (process.platform !== "darwin") app.quit();
});
