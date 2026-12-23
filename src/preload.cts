import { contextBridge, ipcRenderer } from "electron";

// The renderer receives a small, fixed API instead of raw Node or IPC access.
contextBridge.exposeInMainWorld("music", {
	chooseFolder: () => ipcRenderer.invoke("music:choose"),
	rescan: () => ipcRenderer.invoke("music:rescan"),
	listPlaylists: () => ipcRenderer.invoke("music:playlists"),
	updateLibrary: (action: unknown) => ipcRenderer.invoke("music:update", action),
});
