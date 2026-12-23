import {
	type DynamicPlaylist,
	type FilterMode,
	type LibraryAction,
	MAX_TAGS,
	type PlaylistRule,
	TAG_GROUPS,
	type Tag,
} from "../shared/library.js";
import type { Track } from "../shared/music.js";

function element<T extends HTMLElement>(id: string): T {
	const node = document.getElementById(id);
	if (!node) throw new Error(`Missing element: ${id}`);
	return node as T;
}
function make<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string): HTMLElementTagNameMap[K] {
	const node = document.createElement(tag);
	if (text !== undefined) node.textContent = text;
	return node;
}
function field(label: string, control: HTMLElement): HTMLLabelElement {
	const wrapper = make("label", label);
	wrapper.className = "dialog-field";
	wrapper.append(control);
	return wrapper;
}
function options(items: readonly [string, string][], value: string): HTMLSelectElement {
	const select = make("select");
	for (const [key, label] of items) {
		const option = make("option", label);
		option.value = key;
		select.append(option);
	}
	select.value = value;
	return select;
}
function tagPicker(initial: readonly Tag[], limit: number): { node: HTMLElement; read: () => Tag[] } {
	const node = make("div");
	node.className = "tag-picker";
	const inputs = new Map<Tag, HTMLInputElement>();
	const counter = make("p");
	const read = (): Tag[] => [...inputs].filter(([, input]) => input.checked).map(([tag]) => tag);
	const update = (): void => {
		const count = read().length;
		counter.textContent = `已选 ${count} / ${limit} 个标签`;
		for (const input of inputs.values()) input.disabled = !input.checked && count >= limit;
	};
	for (const group of TAG_GROUPS) {
		const section = make("fieldset");
		section.append(make("legend", group.name));
		for (const tag of group.tags) {
			const label = make("label");
			label.className = "tag-choice";
			const input = make("input");
			input.type = "checkbox";
			input.checked = initial.includes(tag);
			input.addEventListener("change", update);
			inputs.set(tag, input);
			label.append(input, make("span", tag));
			section.append(label);
		}
		node.append(section);
	}
	node.append(counter);
	update();
	return { node, read };
}

interface Hooks {
	changed(): void;
	mutate(action: LibraryAction): Promise<void>;
	playView(): void;
	search: HTMLInputElement;
}

/** Owns view rules, transient selection and the smart-library dialogs. */
export class LibraryTools {
	private readonly selected = new Set<string>();
	private tags: Tag[] = [];
	private mode: FilterMode = "and";
	private playlists: readonly DynamicPlaylist[] = [];
	private visible: readonly Track[] = [];
	private loaded = false;
	private busy = false;
	private submitting = false;
	private readonly playlist = element<HTMLSelectElement>("playlist-select");
	private readonly dialog = element<HTMLDialogElement>("library-dialog");
	private readonly body = element<HTMLElement>("dialog-content");
	private readonly all = element<HTMLInputElement>("select-visible");
	private submit: (() => Promise<void> | void) | undefined;

	public constructor(private readonly hooks: Hooks) {
		this.playlist.addEventListener("change", () => this.applyPlaylist());
		this.all.addEventListener("change", () => {
			this.selected.clear();
			if (this.all.checked) for (const track of this.visible) if (track.contentHash) this.selected.add(track.id);
			this.hooks.changed();
		});
		element("filter-tags").addEventListener("click", () => this.editFilter());
		element("edit-tags").addEventListener("click", () => this.editTags());
		element("edit-metadata").addEventListener("click", () => this.editMetadata());
		element("link-tracks").addEventListener("click", () => this.link());
		element("save-playlist").addEventListener("click", () => this.savePlaylist(false));
		element("update-playlist").addEventListener("click", () => this.savePlaylist(true));
		element("delete-playlist").addEventListener("click", () => this.deletePlaylist());
		element("play-view").addEventListener("click", () => this.hooks.playView());
		for (const id of ["dialog-close", "dialog-cancel"])
			element(id).addEventListener("click", () => {
				if (!this.submitting) this.dialog.close();
			});
		this.dialog.addEventListener("cancel", (event) => {
			if (this.submitting) event.preventDefault();
		});
		element("library-form").addEventListener("submit", (event) => {
			event.preventDefault();
			void this.finish();
		});
	}

	public get rule(): PlaylistRule {
		return { query: this.hooks.search.value, tags: [...this.tags], mode: this.mode };
	}
	public get playlistId(): string {
		return this.playlist.value;
	}
	public isSelected(id: string): boolean {
		return this.selected.has(id);
	}
	public setSelected(id: string, checked: boolean): void {
		if (checked) this.selected.add(id);
		else this.selected.delete(id);
		this.updateControls();
	}
	public clearSelection(): void {
		this.selected.clear();
	}
	public setBusy(busy: boolean): void {
		this.busy = busy;
		this.updateControls();
	}
	public setPlaylists(playlists: readonly DynamicPlaylist[]): void {
		const current = this.playlist.value;
		this.playlists = playlists;
		this.playlist.replaceChildren();
		for (const [id, name] of [["", "全部音乐"], ...playlists.map((p) => [p.id, p.name])]) {
			const option = make("option", name);
			option.value = id;
			this.playlist.append(option);
		}
		this.playlist.value = playlists.some((p) => p.id === current) ? current : "";
	}
	public selectPlaylist(id: string): void {
		this.playlist.value = id;
		this.applyPlaylist();
	}
	public refresh(visible: readonly Track[], loaded: boolean): void {
		this.visible = visible;
		this.loaded = loaded;
		const allowed = new Set(visible.filter((track) => track.contentHash).map((track) => track.id));
		for (const id of this.selected) if (!allowed.has(id)) this.selected.delete(id);
		const saved = this.playlists.find((p) => p.id === this.playlistId);
		element("library-title").textContent = saved?.name ?? "全部音乐";
		element("filter-summary").textContent = this.tags.length
			? `${this.mode === "and" ? "全部匹配" : "任一匹配"}：${this.tags.join(" · ")}`
			: "所有标签";
		this.updateControls();
	}
	private updateControls(): void {
		const count = this.selected.size;
		const selectable = this.visible.filter((track) => track.contentHash).length;
		const disabled = this.busy || !this.loaded;
		this.all.disabled = disabled || !selectable;
		this.all.checked = selectable > 0 && count === selectable;
		this.all.indeterminate = count > 0 && count < selectable;
		element("selection-count").textContent = `已选 ${count} 首`;
		for (const [id, unavailable] of Object.entries({
			"edit-tags": !count,
			"edit-metadata": count !== 1,
			"link-tracks": count !== 2,
			"save-playlist": false,
			"update-playlist": !this.playlistId,
			"delete-playlist": !this.playlistId,
			"play-view": !this.visible.length,
		}))
			element<HTMLButtonElement>(id).disabled = disabled || unavailable;
		for (const id of ["update-playlist", "delete-playlist"]) element(id).hidden = !this.playlistId;
		element<HTMLButtonElement>("filter-tags").disabled = this.busy;
		this.playlist.disabled = this.busy;
		for (const input of document.querySelectorAll<HTMLInputElement>(".track-select"))
			input.disabled = this.busy || input.dataset.unavailable === "true";
	}
	private applyPlaylist(): void {
		const saved = this.playlists.find((p) => p.id === this.playlistId);
		this.tags = [...(saved?.tags ?? [])];
		this.mode = saved?.mode ?? "and";
		this.hooks.search.value = saved?.query ?? "";
		this.selected.clear();
		this.hooks.changed();
	}
	private open(title: string, submit: () => Promise<void> | void): void {
		element("dialog-title").textContent = title;
		element("dialog-error").textContent = "";
		this.submit = submit;
		this.dialog.showModal();
	}
	private async finish(): Promise<void> {
		if (!this.submit || this.submitting) return;
		this.submitting = true;
		const button = element<HTMLButtonElement>("dialog-submit");
		button.disabled = true;
		try {
			await this.submit();
			this.dialog.close();
		} catch (error) {
			element("dialog-error").textContent = error instanceof Error ? error.message : String(error);
		} finally {
			this.submitting = false;
			button.disabled = false;
		}
	}
	private editFilter(): void {
		const mode = options(
			[
				["and", "AND · 全部匹配"],
				["or", "OR · 任一匹配"],
			],
			this.mode,
		);
		const picker = tagPicker(
			this.tags,
			TAG_GROUPS.reduce((sum, group) => sum + group.tags.length, 0),
		);
		this.body.replaceChildren(field("匹配方式", mode), picker.node);
		this.open("标签筛选", () => {
			this.tags = picker.read();
			this.mode = mode.value === "or" ? "or" : "and";
			this.selected.clear();
			this.hooks.changed();
		});
	}
	private editTags(): void {
		const tracks = this.visible.filter((track) => this.selected.has(track.id));
		if (!tracks.length) return;
		const single = tracks.length === 1;
		const picker = tagPicker(single ? (tracks[0].tags ?? []) : [], MAX_TAGS);
		const operation = options(
			[
				["add", "追加所选标签"],
				["remove", "移除所选标签"],
				["replace", "替换全部标签"],
			],
			single ? "replace" : "add",
		);
		this.body.replaceChildren(
			make("p", single ? tracks[0].title : `批量操作 ${tracks.length} 首歌曲；任何歌曲超过五个标签时整批取消。`),
		);
		if (!single) this.body.append(field("操作", operation));
		this.body.append(picker.node);
		this.open("编辑歌曲标签", () =>
			this.hooks.mutate({
				kind: "tags",
				ids: tracks.map((t) => t.id),
				tags: picker.read(),
				operation: single ? "replace" : (operation.value as "add" | "remove" | "replace"),
			}),
		);
	}
	private editMetadata(): void {
		const track = this.visible.find((t) => this.selected.has(t.id));
		if (!track) return;
		const inputs = ["title", "artist", "album"].map((key) => {
			const input = make("input");
			input.type = "text";
			input.maxLength = 300;
			input.value = track[key as "title" | "artist" | "album"];
			input.placeholder = "留空恢复扫描信息";
			return input;
		});
		this.body.replaceChildren(
			make("p", "仅保存到本地音乐库；留空恢复原始扫描信息。"),
			field("歌名", inputs[0]),
			field("歌手", inputs[1]),
			field("专辑", inputs[2]),
		);
		this.open("编辑歌曲信息", () =>
			this.hooks.mutate({
				kind: "metadata",
				id: track.id,
				metadata: { title: inputs[0].value, artist: inputs[1].value, album: inputs[2].value },
			}),
		);
	}
	private link(): void {
		const tracks = this.visible.filter((track) => this.selected.has(track.id));
		if (tracks.length !== 2) return;
		const target = options(
			tracks.map((track) => [track.id, `${track.title} · ${track.relativePath}`]),
			tracks[0].id,
		);
		this.body.replaceChildren(
			make(
				"p",
				"仅在两首歌确为同一录音时关联。关联后共享标签与手动信息，冲突时保留主版本的信息；标签合并超过五个会拒绝操作。此版本没有撤销关联功能。",
			),
			field("保留的主版本", target),
		);
		this.open("关联不同编码版本", () => {
			const source = tracks.find((track) => track.id !== target.value);
			if (!source) throw new Error("请选择主版本");
			return this.hooks.mutate({ kind: "link", target: target.value, source: source.id });
		});
	}
	private savePlaylist(update: boolean): void {
		const existing = update ? this.playlists.find((p) => p.id === this.playlistId) : undefined;
		const input = make("input");
		input.maxLength = 80;
		input.required = true;
		input.value = existing?.name ?? "";
		const rule = this.rule;
		this.body.replaceChildren(
			field("歌单名称", input),
			make("p", `关键词：${rule.query || "无"}；标签：${rule.tags.join("、") || "不限"}；${rule.mode.toUpperCase()}`),
			make("p", "歌单保存规则，不保存固定歌曲列表。重新扫描或修改标签后自动重新匹配。"),
		);
		this.open(update ? "更新动态歌单" : "保存动态歌单", async () => {
			const name = input.value.trim();
			await this.hooks.mutate({ kind: "save-playlist", ...(existing ? { id: existing.id } : {}), name, rule });
			const saved = this.playlists.find((p) => p.name === name);
			if (saved) this.selectPlaylist(saved.id);
		});
	}
	private deletePlaylist(): void {
		const saved = this.playlists.find((p) => p.id === this.playlistId);
		if (!saved) return;
		this.body.replaceChildren(make("p", `删除歌单「${saved.name}」？只删除筛选规则，不删除歌曲和标签。`));
		this.open("删除动态歌单", async () => {
			await this.hooks.mutate({ kind: "delete-playlist", id: saved.id });
			this.selectPlaylist("");
		});
	}
}
