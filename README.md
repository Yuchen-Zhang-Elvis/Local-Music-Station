# Local Music Station · V0.2.0

**A local-first desktop music player for Windows.**

Built with TypeScript and Electron, Local Music Station brings locally stored audio into a searchable music library. The project aims to provide a lightweight, private and personalized listening experience through flexible music organization, dynamic visual themes and modular desktop features.

[简体中文](#简体中文)

## English

### 1. Features

- **Local Music Library:** Recursively discover supported audio files within a selected folder and rescan the library when its contents change.
- **Metadata Extraction:** Read track titles, artists, albums and durations, with fallback handling for missing or unreadable metadata.
- **Instant Search:** Search titles, artists, albums and relative file paths using case-insensitive keywords. Multiple space-separated keywords must all match.
- **Music Playback:** Play, pause, seek, adjust volume, skip tracks and enable single-track repeat.
- **Circadian Themes:** Four local-time themes with continuous three-color breathing animations.
- **Dynamic Backgrounds:** Multi-stage background transitions throughout the morning and afternoon, with an independently animated upper-right glow.
- **Translucent Music Library:** A semi-transparent song list that allows the dynamic background to remain visible.
- **Theme Time Machine (Experimental):** An interactive virtual clock for manually adjusting and previewing circadian themes without changing system time.
- **Smart Music Library:** Fixed tags, batch editing, rule-based playlists, local metadata overrides and persistent content identity.
- **Local-First Operation:** No account, cloud service, online music search or telemetry. Original audio files remain unchanged.

### 2. Circadian Theme System

#### 2.1 Theme Schedule

The application selects its visual theme according to local time.

| Local Time | Theme | Visual Style |
| --- | --- | --- |
| 06:00–12:00 | Mint Awakening | Dark to mint green to warm white, with mint and cyan accents |
| 12:00–17:00 | Rosy Afternoon | Warm white to cream yellow, caramel brown and dark, with rose-red accents |
| 17:00–21:00 | Sunset Glow | Dark background with warm orange and red accents |
| 21:00–06:00 | Midnight Glow | Dark background with gold, rose and purple accents |

The starting time is inclusive and the ending time is exclusive.

In normal mode, the application refreshes its theme and background progress every 15 seconds and when the window regains focus.

#### 2.2 Breathing Color Animation

Each theme contains three accent color anchors. CSS continuously interpolates between these colors using linear animation.

| Parameter | Value |
| --- | --- |
| Color anchors per theme | 3 |
| Directional transition duration | 10 seconds |
| Full animation cycle | 20 seconds |
| Timing function | Linear |
| Intentional endpoint pause | None |
| Animation direction | Alternating |
| Reduced-motion preference | Supported |

The breathing accent is shared by buttons, selected tracks, playback controls and decorative interface elements.

#### 2.3 Dynamic Daytime Background

The main background follows a series of time-dependent color anchors.

| Local Time | Background | Hex |
| --- | --- | --- |
| 06:00 | Morning Dark | `#11151c` |
| 09:00 | Mint Green | `#73b69f` |
| 12:00 | Warm White | `#faf3eb` |
| 13:40 | Cream Yellow | `#e7cb89` |
| 15:20 | Caramel Brown | `#9c6745` |
| 17:00 | Sunset Dark | `#171311` |

The morning transition passes through mint green rather than directly interpolating between black and white.

The afternoon transition passes through cream yellow and caramel brown before reaching the sunset background.

TypeScript calculates the current transition progress, while CSS uses `color-mix()` to interpolate between adjacent color anchors.

Sunset and midnight retain their original background behavior.

#### 2.4 Dynamic Breathing Glow

The main background consists of three conceptual regions:

- **Region A:** Time-dependent primary background.
- **Region B:** Upper-right decorative glow driven by the animated accent color.
- **Region C:** Continuous gradient connecting the primary background and the glow.

The glow is rendered using CSS `radial-gradient()` and `color-mix()`.

The primary background follows the active clock, while the accent animation operates independently. CSS automatically recalculates the intermediate gradient whenever either color changes.

This separation avoids the need for JavaScript-based per-frame color rendering.

#### 2.5 Translucent Music Library

The song list uses a background opacity of 60%, allowing the dynamic background to remain partially visible.

Text, controls and borders retain their own opacity. Theme-specific color adjustments improve readability over changing daytime backgrounds.

### 3. Theme Time Machine (Experimental)

Introduced in V0.1.3, Theme Time Machine is an experimental interface for testing and manually previewing the circadian theme system.

The feature is accessible through a small clock button below the music folder controls in the sidebar.

#### 3.1 Controls

- A compact popup contained within the sidebar.
- An interactive 24-hour analog clock.
- A draggable blue hour hand.
- A digital display of the selected virtual time.
- Keyboard adjustment using arrow keys.
- A short opening animation.
- A close button and Escape-key support.

#### 3.2 Virtual Time Behavior

Opening the clock initializes the preview using the current local time.

Dragging the hour hand changes the virtual time and immediately updates the corresponding theme and dynamic background.

After the pointer is released, virtual time continues advancing at normal speed.

For example, setting the clock to 16:59 will cause the application to enter the sunset theme approximately one minute later.

Closing the clock restores the actual local time immediately.

| Mode | Time Source | Update Frequency |
| --- | --- | --- |
| Normal operation | System local time | Every 15 seconds |
| Experimental preview | Virtual clock | Every second |
| Pointer dragging | Selected dial position | During interaction |
| Preview closed | System local time | Immediate |

#### 3.3 Implementation

The virtual clock maintains an independent time anchor and uses `performance.now()` to calculate elapsed time.

The existing theme selection and background calculation functions receive time from the active clock.

The virtual clock does not modify the operating system clock, system settings, music playback position or original audio files.

Music playback remains independent of the preview session.

#### 3.4 Experimental Limitations

The feature is primarily intended for development, visual testing and theme evaluation.

Some interface elements, particularly the sidebar and bottom playback controls, may transition abruptly when crossing theme boundaries.

Further transition refinements are planned for future releases.

### 4. Getting Started

#### Requirements

- Windows 11 (current target platform)
- Node.js 22.12 or later; Node.js 24 recommended
- pnpm 10 recommended
- VS Code recommended for development

No separate Electron installation, Python environment, database server or C++ compiler is required for the current version.

#### Installation

Clone or download this repository:

```bash
git clone https://github.com/Yuchen-Zhang-Elvis/Local-Music-Station.git
cd Local-Music-Station
```

Confirm the development environment:

```bash
node -v
pnpm -v
```

Install dependencies, compile, test and launch:

```bash
pnpm install
pnpm build
pnpm test
pnpm start
```

The initial installation requires an internet connection. Music playback works offline after installation.

`pnpm start` also runs the application build automatically.

If pnpm reports that Electron's installation script was blocked, run:

```bash
pnpm approve-builds
pnpm rebuild electron
```

Approve only required and trusted dependencies.

#### Optional: External Download Cache

For computers with limited system-drive storage, the Electron download cache can be placed on another drive.

Git Bash:

```bash
export ELECTRON_CACHE="E:/DevCache/electron"
pnpm install
```

PowerShell:

```powershell
$env:ELECTRON_CACHE = "E:\DevCache\electron"
pnpm install
```

Inspect the existing pnpm store before changing its location:

```bash
pnpm store path
```

Adjust the example paths according to the local storage configuration.

### 5. Using Local Music Station

1. Click **选择音乐文件夹** (Select Music Folder).
2. Select a folder containing supported audio files, or use the generated WAV samples in `demo-music/`.
3. Select a track to begin playback.
4. Use the bottom playback controls to pause, skip, seek, adjust volume or enable single-track repeat.
5. Use the search field to filter the visible music library.
6. Click **重新扫描** (Rescan) after modifying the music folder.
7. Open the experimental theme clock to preview a different time of day.

#### Supported Audio Formats

| Format | Extension |
| --- | --- |
| MP3 | `.mp3` |
| WAV | `.wav` |
| FLAC | `.flac` |
| Ogg | `.ogg`, `.oga` |
| Opus | `.opus` |
| MPEG-4 Audio | `.m4a` |
| AAC | `.aac` |
| WebM Audio | `.webm` |

Actual playback capability depends on the internal audio codec and Chromium's decoding support.

DRM-protected audio and WMA are not supported.

Metadata extraction and audio decoding are separate operations. Missing metadata or a scan warning does not necessarily indicate that an audio file is unplayable.

#### Playback Behavior

- Search and tag changes filter the displayed library without interrupting the current playback queue. Explicit playlist playback uses the current view.
- Manual previous and next controls wrap around the queue.
- Pressing previous after more than three seconds returns to the beginning of the current track.
- Automatic sequential playback stops at the final track unless single-track repeat is enabled.
- Selecting a new folder or rescanning resets the playback queue.
- Canceling folder selection preserves the existing library.

Music folder selection is still session-local. Tags, manual metadata overrides, file associations and dynamic playlist rules persist across folders and application restarts.

#### Smart Music Library

1. Select one or more songs using the row checkboxes, or select all visible songs.
2. Click **编辑标签** to edit tags. A song may have at most five predefined tags. Batch operations support addition, removal and replacement. The entire operation is rejected if any song would exceed the limit.
3. Use **标签筛选** to choose tags and AND (all) or OR (any). The search field and tag rule are combined.
4. Click **保存规则** to save the current query and tag rule as a named dynamic playlist. Select a saved rule in the playlist menu; use **更新歌单** or **删除歌单** to manage it.
5. Click **播放列表** to explicitly play the current view. Clicking a track in a saved playlist uses that view as its queue. Changing a filter alone does not interrupt an existing queue; ordinary search continues to filter the display only.
6. Select a single song and click **编辑信息** to override title, artist or album. Clearing a field restores its scanned value. Edits affect local display, not embedded audio tags.
7. Select two file versions and click **关联版本** only if they are the same recording. The chosen main version wins conflicting manual metadata; tags are merged only if the result contains at most five. Both files retain independent playback IDs. This version has no unlink operation.

#### Identity and local data

The scanner retains path-based IDs for playback and computes SHA-256 over file contents using bounded streaming reads. Identical bytes share tags and edited metadata even after renaming, copying or moving the file. Different encodings can be manually associated; changed bytes require rescanning and may need a new association. SHA-256 is not an audio fingerprint.

The main process stores versioned JSON in `app.getPath("userData")/library-v1.json` (on Windows, normally under `%APPDATA%\local-music`). The file contains song identities, tag assignments, metadata overrides and playlist rules, not audio files. Updates are validated and written to a temporary file before replacement. Invalid or unreadable data is not silently overwritten. Back up this file before manual editing or deleting app data. The current music folder is not automatically reopened on startup.

### 6. Architecture

```text
Local-Music-Station/
├── src/
│   ├── main.ts
│   ├── preload.cts
│   ├── shared/
│   │   ├── music.ts
│   │   ├── library.ts
│   │   └── playback-queue.ts
│   ├── server/
│   │   └── services/
│   │       ├── scanner.ts
│   │       ├── library-store.ts
│   │       └── media.ts
│   └── renderer/
│       ├── index.ts
│       ├── library-tools.ts
│       ├── player.ts
│       ├── theme.ts
│       └── theme-clock.ts
├── public/
│   ├── index.html
│   └── style.css
├── test/
│   ├── core.test.ts
│   ├── library.test.ts
│   ├── theme.test.ts
│   ├── theme-clock.test.ts
│   └── tsconfig.json
├── implementation-plans/
├── demo-music/
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
├── biome.json
├── .gitignore
└── README.md
```

#### Module Responsibilities

| Module | Responsibility |
| --- | --- |
| `main.ts` | Electron lifecycle, IPC and local resource protocols |
| `preload.cts` | Restricted renderer API through contextBridge |
| `music.ts` | Track types, search and formatting |
| `library.ts` | Fixed tag catalog, rules and filter logic |
| `library-store.ts` | Validated local JSON repository, song aliases and playlist rules |
| `library-tools.ts` | Library selections, tag/metadata dialogs and playlist controls |
| `playback-queue.ts` | Queue management and navigation |
| `scanner.ts` | File discovery and metadata extraction |
| `media.ts` | Read-only audio streaming and HTTP Range support |
| `index.ts` | DOM rendering and interface event binding |
| `player.ts` | Audio playback controller |
| `theme.ts` | Theme selection and background transition progress |
| `theme-clock.ts` | Virtual time management and interactive clock controls |
| `index.html` | Interface structure |
| `style.css` | Layout, palettes, transparency and animations |

The application uses native HTML, CSS and TypeScript without introducing a separate frontend framework.

Electron provides desktop integration, `music-metadata` handles audio metadata extraction, and Chromium's `HTMLAudioElement` handles audio decoding and playback.

Business logic is separated from interface and system operations. Typed interfaces, encapsulated state, modular responsibilities and behavior-based testing support maintainability.

File paths are managed by the main process. The renderer accesses tracks through playback IDs; persistent song records use content hashes and explicitly linked identities.

The scanner skips symbolic links and limits concurrent metadata reads. Audio streaming supports byte-range requests for seeking.

### 7. Development and Testing

| Command | Purpose |
| --- | --- |
| `pnpm install` | Install project dependencies |
| `pnpm build` | Compile application TypeScript |
| `pnpm test` | Run Vitest tests |
| `pnpm test:watch` | Run tests in watch mode |
| `pnpm exec tsc -p test/tsconfig.json` | Type-check test files |
| `pnpm lint` | Check code using Biome |
| `pnpm format:fix` | Apply code formatting |
| `pnpm start` | Build and launch the application |

#### Test Coverage

**Core tests**

- Playback queue behavior.
- Previous and next track navigation.
- Search and filtering.
- File discovery.
- Metadata fallback.
- Audio streaming.

**Theme tests**

- Local-time theme boundaries.
- Morning and afternoon transition progress.
- Intermediate background anchor times.
- Sunset and midnight background behavior.

**Theme clock tests**

- Clock angle-to-time conversion.
- Invalid positions near the dial center.
- Initialization from local time.
- Virtual time progression after manual adjustment.
- Midnight rollover.
- Restoration of local time after closing the preview.

**Smart library tests**

- SHA-256 identity across renames, copies and directory changes.
- Persistent metadata and tags, validation and batch rollback.
- Explicit version association, dynamic playlist CRUD, AND/OR filtering and queue metadata refresh.
- Preservation of unreadable database files.

Unit tests do not replace desktop integration testing.

Interface changes should also be evaluated through actual Windows desktop playback, visual inspection and manual interaction.

### 8. Privacy and Security

Local Music Station does not modify, move, delete or upload original audio files.

The application uses:

- Electron context isolation.
- Renderer sandboxing.
- Disabled renderer Node integration.
- Restricted IPC interfaces.
- Local resource allowlists.
- Content Security Policy.

The experimental theme clock operates entirely within the application and does not modify operating system settings.

These measures do not constitute a complete security audit. Trusted local media files are recommended.

Personal music, lyrics, local databases and secrets should remain outside the repository or be excluded through `.gitignore`.

Only original, generated or appropriately licensed sample assets should be committed.

### 9. Known Limitations

- Text directly over the changing main background may lose contrast at certain times of day.
- Sidebar and bottom playback themes may switch abruptly across time boundaries.
- Double-clicking a title no longer deliberately triggers multiple load handlers; unusual rapid interactions still require desktop regression testing.
- Missing or unreadable metadata may result in English fallback labels within the Chinese interface.
- Full-file hashing adds scan time, especially for large libraries; no hash cache yet.
- Playlist rules operate on the currently scanned folder tree, not a global index of disconnected folders.
- File content changes may break identity; alternate encodings require explicit association, with no unlink UI in this version.
- Music folder selection is not persisted. Database backups are manual.
- The experimental theme clock requires further interface refinement.

### 10. Development Roadmap

| Version | Release | Development |
| --- | --- | --- |
| V0.1.0 | Local Music Station | Local playback, metadata extraction, search and initial themes |
| V0.1.1 | Circadian Theme | Three-color breathing animations and Rosy Afternoon |
| V0.1.2 | Circadian Background | Multi-stage daytime backgrounds, dynamic glow and translucent library |
| V0.1.3 | Theme Time Machine | Experimental virtual theme clock |
| V0.2.0 | Smart Music Library | Song identity, tags, dynamic playlists and persistence (current) |
| V0.3.0 | Mini Player | Draggable, always-on-top mini player |
| V0.4.0 | Desktop Lyrics | Synchronized translucent desktop lyrics |
| Future | Modular Extensions | Audio fingerprint matching and optional local AI assistance |

#### V0.2.0 — Smart Music Library

This release establishes local music organization and persistent data: streamed SHA-256 identity, a predefined tag catalog (five per song), individual and batch edits, AND/OR rule-based playlists, local metadata overrides, manual content associations, and playback interaction improvements. No audio files are rewritten. The fixed catalog is defined in `src/shared/library.ts`.

Future work includes hash caching, undoing associations, audio fingerprints, and further visual refinements.

#### V0.3.0 — Mini Player

- Compact desktop playback window.
- Always-on-top mode.
- Draggable interface.
- Shared playback state with the main application.

#### V0.4.0 — Desktop Lyrics

- Local LRC lyric parsing.
- Real-time lyric synchronization.
- Translucent desktop lyric overlay.
- Adjustable position and opacity.
- Optional mouse-through behavior.

### 11. Technologies

- [TypeScript](https://www.typescriptlang.org/)
- [Electron](https://github.com/electron/electron)
- [music-metadata](https://github.com/Borewit/music-metadata)
- [HTMLAudioElement](https://developer.mozilla.org/en-US/docs/Web/API/HTMLAudioElement)
- [Vitest](https://vitest.dev/)
- [Biome](https://biomejs.dev/)
- [pnpm](https://pnpm.io/)

---

## 简体中文

**Local Music Station 是一款以本地音乐管理为核心的 Windows 桌面音乐播放器。**

项目使用 TypeScript 和 Electron 开发，旨在提供轻量、私密且具有个性化视觉体验的本地音乐播放环境，并通过模块化开发逐步扩展音乐管理、动态歌单、迷你播放器及桌面歌词等功能。

### 1. 主要功能

- **本地音乐库：** 递归扫描指定文件夹中的音频文件，支持重新扫描。
- **元数据读取：** 读取歌曲名称、歌手、专辑及时长，并处理信息缺失与解析失败的情况。
- **实时搜索：** 支持歌名、歌手、专辑和相对路径搜索，不区分英文大小写，多个关键词必须全部匹配。
- **音乐播放：** 播放、暂停、进度跳转、音量调节、切歌和单曲循环。
- **昼夜动态主题：** 根据时间自动选择四套主题，支持三色连续呼吸动画。
- **动态背景：** 清晨和午后采用多阶段背景渐变，同时保留右上角动态呼吸光斑。
- **半透明歌曲列表：** 在保持文字独立不透明的同时，使动态背景能够部分透过列表。
- **主题时光钟（实验性）：** 通过交互式虚拟时钟手动预览不同时间的动态主题。
- **智能音乐库：** 固定标签、批量编辑、动态歌单、手动元数据及持久化歌曲身份。
- **本地优先：** 无账号、云服务、联网歌曲搜索或遥测，不修改原始音频文件。

### 2. 昼夜动态主题系统

#### 2.1 主题时间表

| 本地时间 | 主题 | 视觉风格 |
| --- | --- | --- |
| 06:00–12:00 | 薄荷苏醒 | 黑色至薄荷绿再至暖奶白，青绿色点缀 |
| 12:00–17:00 | 午后微醺 | 暖奶白至奶油黄、焦糖棕再至深色，玫瑰红点缀 |
| 17:00–21:00 | 日落余晖 | 深色背景与暖橙红色 |
| 21:00–06:00 | 午夜流光 | 深色背景与金色、玫瑰色及紫色 |

时间区间包含起始时间，不包含结束时间。

正常模式下，程序每隔15秒以及窗口重新获得焦点时更新主题和背景渐变进度。

#### 2.2 三色呼吸动画

每个主题包含三个颜色锚点，通过 CSS 实现连续的双向线性渐变。

| 参数 | 数值 |
| --- | --- |
| 每个主题的颜色锚点 | 3 |
| 单向渐变时间 | 10秒 |
| 完整往返周期 | 20秒 |
| 渐变速度 | 线性 |
| 端点停留时间 | 无主动停留 |
| 动画方向 | 往返循环 |
| 减少动态效果设置 | 支持 |

按钮、播放控件、当前歌曲高亮以及界面装饰元素共享动态主题色。

#### 2.3 白天动态背景

主体背景根据时间在多个颜色锚点之间逐渐变化。

| 时间 | 背景色 | 色号 |
| --- | --- | --- |
| 06:00 | 清晨黑 | `#11151c` |
| 09:00 | 薄荷绿 | `#73b69f` |
| 12:00 | 暖奶白 | `#faf3eb` |
| 13:40 | 奶油黄 | `#e7cb89` |
| 15:20 | 焦糖棕 | `#9c6745` |
| 17:00 | 傍晚黑 | `#171311` |

清晨通过薄荷绿完成从黑色到暖奶白的过渡，而不是直接进行黑白插值。

午后通过奶油黄和焦糖棕逐渐过渡至傍晚的深色背景。

TypeScript 负责计算当前时间对应的渐变进度，CSS 通过 `color-mix()` 在相邻颜色锚点之间进行插值。

傍晚和午夜暂时保留原有背景机制。

#### 2.4 动态呼吸光斑

主体背景在设计上分为三个区域：

- **A区域：** 随时间变化的主体背景。
- **B区域：** 随主题色进行呼吸式变化的右上角光斑。
- **C区域：** 连接主体背景与光斑的连续渐变区域。

通过 CSS 的 `radial-gradient()` 和 `color-mix()` 实现动态背景混色。

主体背景随当前时间变化，呼吸主题色独立运行。任一颜色发生变化时，CSS 自动重新计算中间渐变区域。

不需要使用 JavaScript 逐帧计算和渲染背景颜色。

#### 2.5 半透明歌曲列表

歌曲列表背景采用60%的不透明度，使动态主体背景能够部分透过列表。

文字、边框及控件保持各自独立的不透明度，并针对不同时段进行颜色调整，以改善文字可读性。

### 3. 主题时光钟（实验性功能）

V0.1.3 引入 Theme Time Machine，即主题时光钟。

该功能主要用于动态主题开发、视觉测试和手动预览，可通过侧边栏音乐文件夹控制区域下方的时钟按钮打开。

#### 3.1 界面与交互

- 限制在侧边栏内部的小型弹窗。
- 24小时制交互式模拟钟表。
- 可拖动的蓝色时针。
- 当前虚拟时间的数字显示。
- 支持方向键调整时间。
- 柔和的弹窗展开动画。
- 支持关闭按钮和 Esc 键。

#### 3.2 虚拟时间机制

打开时钟时，虚拟时间初始化为当前本地时间。

拖动蓝色时针可以手动调整虚拟时间，主题和动态背景立即响应。

松开时针后，虚拟时间继续以正常速度流逝。

例如，将时钟调整到16:59，约一分钟后，播放器将自动切换至傍晚主题。

关闭时钟后，程序立即恢复真实本地时间。

| 运行状态 | 时间来源 | 更新频率 |
| --- | --- | --- |
| 正常模式 | 系统本地时间 | 每15秒 |
| 实验性预览 | 虚拟时钟 | 每秒 |
| 拖动指针 | 表盘选定时间 | 交互过程中实时更新 |
| 关闭弹窗 | 系统本地时间 | 立即恢复 |

#### 3.3 技术实现

虚拟时钟通过独立的时间锚点保存预览状态，并使用 `performance.now()` 计算实际经过的时间。

原有主题选择与背景渐变函数从当前活动时钟获取时间，不需要重新实现主题系统。

虚拟时钟不会修改操作系统时间、系统设置、音乐播放进度或原始音频文件。

音乐播放模块与虚拟时钟相互独立。

#### 3.4 实验性功能局限

当前主题时光钟主要服务于开发和视觉测试。

跨越主题时间边界时，侧边栏和底部播放器的颜色切换可能略显生硬。

后续版本将进一步优化跨主题过渡与交互体验。

### 4. 安装与启动

#### 环境要求

- Windows 11（当前目标平台）
- Node.js 22.12 或更高版本，推荐 Node.js 24
- 推荐 pnpm 10
- 推荐使用 VS Code 开发

当前版本不需要单独安装 Electron、Python、数据库服务器或 C++ 编译器。

#### 安装项目

克隆仓库：

```bash
git clone https://github.com/Yuchen-Zhang-Elvis/Local-Music-Station.git
cd Local-Music-Station
```

检查开发环境：

```bash
node -v
pnpm -v
```

安装依赖、编译、测试并启动：

```bash
pnpm install
pnpm build
pnpm test
pnpm start
```

首次安装依赖需要联网，安装完成后可以离线播放。

`pnpm start` 会自动执行应用编译。

如果 pnpm 提示 Electron 安装脚本被阻止，可以执行：

```bash
pnpm approve-builds
pnpm rebuild electron
```

仅批准必要且可信的依赖。

#### 可选：将下载缓存放到其他磁盘

如果系统盘空间有限，可以将 Electron 下载缓存设置到其他磁盘。

Git Bash：

```bash
export ELECTRON_CACHE="E:/DevCache/electron"
pnpm install
```

PowerShell：

```powershell
$env:ELECTRON_CACHE = "E:\DevCache\electron"
pnpm install
```

查看现有 pnpm 依赖仓库：

```bash
pnpm store path
```

示例路径可以根据实际磁盘配置进行调整。

### 5. 使用说明

1. 点击「选择音乐文件夹」。
2. 选择包含音频文件的目录，也可以使用 `demo-music/` 中自生成的 WAV 测试音频。
3. 选择歌曲开始播放。
4. 使用底部播放器控制暂停、切歌、进度、音量和单曲循环。
5. 使用搜索框筛选歌曲。
6. 文件夹内容发生变化后，点击「重新扫描」。
7. 点击实验性时钟按钮，可以手动预览不同时段的主题。

#### 支持的音频格式

| 格式 | 文件扩展名 |
| --- | --- |
| MP3 | `.mp3` |
| WAV | `.wav` |
| FLAC | `.flac` |
| Ogg | `.ogg`, `.oga` |
| Opus | `.opus` |
| MPEG-4 Audio | `.m4a` |
| AAC | `.aac` |
| WebM Audio | `.webm` |

实际播放能力取决于文件内部编码和 Chromium 的解码支持。

不支持 DRM 加密音频及 WMA。

元数据解析与音频解码相互独立，元数据缺失或扫描警告不一定意味着歌曲无法播放。

#### 当前播放规则

- 搜索和标签筛选不会打断现有播放队列；主动播放歌单时按当前列表建立队列。
- 手动上一首和下一首支持首尾循环。
- 当前歌曲播放超过3秒时，点击上一首将返回歌曲开头。
- 自动顺序播放在队列末尾停止，开启单曲循环则重复当前歌曲。
- 重新扫描或切换文件夹会重置播放队列。
- 取消文件夹选择不会改变现有音乐库。

音乐目录选择仍然仅在当前会话有效。标签、手动编辑的元数据、文件版本关联和动态歌单规则可以跨文件夹及软件重启保存。

#### 智能音乐库使用说明

1. 使用歌曲行前的复选框选择歌曲，或全选当前可见列表。
2. 点击「编辑标签」。每首歌最多五个预设标签；批量操作支持追加、移除和替换。如果任意一首歌超出上限，整批操作取消。
3. 点击「标签筛选」，选择 AND（全部匹配）或 OR（任一匹配）。关键词与标签条件同时生效。
4. 点击「保存规则」将当前关键词及标签筛选保存为命名动态歌单；通过下拉菜单选择歌单，可更新或删除规则。
5. 点击「播放列表」可按当前可见列表建立播放队列。在已保存的歌单中点击歌曲也会按当前歌单视图建立队列。单纯修改筛选条件不会打断正在播放的队列；普通搜索仍然只筛选显示。
6. 单选歌曲后点击「编辑信息」，可覆盖歌名、歌手、专辑。字段留空即恢复扫描信息，不修改音频文件内嵌标签。
7. 确认两首歌属于同一录音后，选择两项并点击「关联版本」。主版本的手动元数据优先，标签合并不得超过五个；文件仍保有独立播放 ID。当前版本不支持解除关联。

#### 歌曲身份与本地数据

扫描器保留基于文件路径的播放 ID，同时通过有界并发的流式读取计算文件内容 SHA-256。字节完全相同的文件即使移动、复制或改名，仍共享标签及手动信息。不同编码可以手动关联；文件内容改变后需重新扫描，可能需要重新关联。内容哈希并不是音频指纹。

数据保存在主进程的 `app.getPath("userData")/library-v1.json`（Windows 通常为 `%APPDATA%\local-music` 下）。JSON 中保存歌曲身份、标签、元数据覆盖和歌单规则，不保存音频本体。修改经验证后先写入临时文件，再替换原文件；损坏或无法读取的数据不会被静默覆盖。建议在手动修改或清除应用数据前备份该文件。当前版本尚不自动恢复上次选择的音乐目录。

### 6. 项目架构

```text
Local-Music-Station/
├── src/
│   ├── main.ts
│   ├── preload.cts
│   ├── shared/
│   │   ├── music.ts
│   │   ├── library.ts
│   │   └── playback-queue.ts
│   ├── server/
│   │   └── services/
│   │       ├── scanner.ts
│   │       ├── library-store.ts
│   │       └── media.ts
│   └── renderer/
│       ├── index.ts
│       ├── library-tools.ts
│       ├── player.ts
│       ├── theme.ts
│       └── theme-clock.ts
├── public/
│   ├── index.html
│   └── style.css
├── test/
│   ├── core.test.ts
│   ├── library.test.ts
│   ├── theme.test.ts
│   ├── theme-clock.test.ts
│   └── tsconfig.json
├── implementation-plans/
├── demo-music/
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
├── biome.json
├── .gitignore
└── README.md
```

#### 模块职责

| 模块 | 职责 |
| --- | --- |
| `main.ts` | Electron 生命周期、IPC及本地资源协议 |
| `preload.cts` | 通过 contextBridge 提供受限接口 |
| `music.ts` | 歌曲类型、搜索及格式化 |
| `library.ts` | 固定标签库、筛选规则及匹配逻辑 |
| `library-store.ts` | 本地 JSON 数据仓库、歌曲身份关联与歌单规则 |
| `library-tools.ts` | 列表选择、标签与信息弹窗及歌单控件 |
| `playback-queue.ts` | 播放队列及切歌逻辑 |
| `scanner.ts` | 文件扫描与元数据提取 |
| `media.ts` | 只读音频流与 HTTP Range 支持 |
| `index.ts` | DOM渲染及界面事件绑定 |
| `player.ts` | 音频播放控制器 |
| `theme.ts` | 主题选择及背景渐变进度计算 |
| `theme-clock.ts` | 虚拟时间管理及交互式时钟 |
| `index.html` | 页面结构 |
| `style.css` | 布局、配色、透明度及动态效果 |

前端采用原生 HTML、CSS 和 TypeScript，不额外引入前端框架。

Electron 提供桌面集成能力，`music-metadata` 负责读取音频元数据，Chromium 的 `HTMLAudioElement` 负责音频解码与播放。

核心业务逻辑与界面、系统操作分离，通过类型接口、状态封装、模块化职责和行为测试提高可维护性。

文件路径由主进程管理，渲染进程通过播放 ID 访问音频；持久化歌曲身份使用内容哈希和手动关联。

扫描器跳过符号链接并限制元数据读取并发数。音频流支持字节范围请求，实现播放进度跳转。

### 7. 开发与测试

| 命令 | 用途 |
| --- | --- |
| `pnpm install` | 安装项目依赖 |
| `pnpm build` | 编译 TypeScript 源码 |
| `pnpm test` | 运行 Vitest 测试 |
| `pnpm test:watch` | 持续监听并运行测试 |
| `pnpm exec tsc -p test/tsconfig.json` | 检查测试文件类型 |
| `pnpm lint` | 使用 Biome 检查代码 |
| `pnpm format:fix` | 自动格式化代码 |
| `pnpm start` | 编译并启动播放器 |

#### 测试范围

**核心功能测试**

- 播放队列。
- 上一首与下一首切换。
- 搜索与筛选。
- 文件扫描。
- 元数据回退。
- 音频流。

**主题系统测试**

- 本地时间主题边界。
- 清晨和午后背景渐变进度。
- 中间颜色锚点时间。
- 傍晚和午夜背景规则。

**虚拟时钟测试**

- 表盘角度与时间转换。
- 圆心附近无效位置处理。
- 本地时间初始化。
- 手动调整后的虚拟时间推进。
- 午夜跨日处理。
- 关闭预览后恢复真实时间。

**智能音乐库测试**

- 改名、复制和跨目录后的内容身份识别。
- 元数据及标签持久化、数据验证和批量操作失败保护。
- 版本关联、动态歌单增删改查、AND/OR 筛选及队列信息刷新。
- 无法解析的数据文件保护。

单元测试不能替代实际桌面端集成测试。

修改播放器或界面后，还应在 Windows 上进行实际音频播放、视觉检查及手动交互测试。

### 8. 隐私与安全

Local Music Station 不修改、移动、删除或上传原始音频文件。

项目采用以下安全机制：

- Electron 上下文隔离。
- 渲染进程沙箱。
- 禁用渲染进程 Node 集成。
- 受限 IPC 接口。
- 本地资源访问白名单。
- 内容安全策略。

实验性主题时钟完全运行在应用内部，不修改操作系统设置。

这些措施不等于完整安全审计，建议使用可信的本地音频文件。

个人音乐、歌词、本地数据库及密钥应存放在仓库之外，或通过 `.gitignore` 排除。

仓库仅应包含原创、自生成或具有适当授权的测试素材。

### 9. 已知局限

- 部分直接位于动态主体背景上的文字可能在特定时段出现对比度不足。
- 侧边栏与底部播放器跨主题切换时可能略显生硬。
- 已避免双击歌名时多个加载处理器重复触发；极端快速交互仍需桌面端回归测试。
- 元数据缺失时，中文界面中可能出现英文回退提示。
- 全文件哈希增加扫描耗时，暂未实现哈希缓存。
- 动态歌单仅匹配当前已扫描的目录树，并非跨离线目录的全局索引。
- 文件内容变化可能导致身份变化；不同编码需要手动关联，当前无解除关联界面。
- 不自动保存上次音乐目录，数据文件需要手动备份。
- 实验性主题时钟仍有进一步优化空间。

### 10. 开发路线

| 版本 | 名称 | 开发内容 |
| --- | --- | --- |
| V0.1.0 | Local Music Station | 本地播放、元数据读取、搜索及初版主题 |
| V0.1.1 | Circadian Theme | 三色呼吸动画与午后微醺主题 |
| V0.1.2 | Circadian Background | 多阶段动态背景、呼吸光斑与半透明列表 |
| V0.1.3 | Theme Time Machine | 实验性虚拟主题时钟 |
| V0.2.0 | Smart Music Library | 歌曲身份、标签、动态歌单及持久化（当前版本） |
| V0.3.0 | Mini Player | 可拖动、始终置顶的迷你播放器 |
| V0.4.0 | Desktop Lyrics | 同步半透明桌面歌词 |
| 未来扩展 | Modular Extensions | 音频指纹匹配与可选本地AI辅助功能 |

#### V0.2.0 — 智能音乐库

本版本建立了本地音乐管理与持久化机制：流式 SHA-256 内容身份、每首歌最多五个固定标签、单曲与批量编辑、AND/OR 动态歌单、本地元数据覆盖、手动文件身份关联及播放交互优化。不修改原始音频。固定标签库位于 `src/shared/library.ts`。

后续可优化哈希缓存、解除关联、音频指纹及跨主题视觉过渡。

#### V0.3.0 — 迷你播放器

- 紧凑型桌面播放窗口。
- 始终置顶模式。
- 可拖动界面。
- 与主播放器共享播放状态。

#### V0.4.0 — 桌面歌词

- 本地 LRC 歌词解析。
- 歌词实时同步。
- 半透明桌面歌词浮层。
- 位置及透明度调整。
- 可选鼠标穿透功能。

### 11. 技术与依赖

- [TypeScript](https://www.typescriptlang.org/)
- [Electron](https://github.com/electron/electron)
- [music-metadata](https://github.com/Borewit/music-metadata)
- [HTMLAudioElement](https://developer.mozilla.org/en-US/docs/Web/API/HTMLAudioElement)
- [Vitest](https://vitest.dev/)
- [Biome](https://biomejs.dev/)
- [pnpm](https://pnpm.io/)
