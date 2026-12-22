# Local Music · V0.1

**A local-first desktop music player for Windows.**

Built with TypeScript and Electron, Local Music brings locally stored audio into a single, searchable library. The goal is to provide a lightweight, private listening experience with flexible music organization and a desktop interface that adapts to the time of day.

[简体中文](#简体中文)

## English

### 1. Features

- **Local music library:** Select a folder, recursively discover supported audio files, and rescan when its contents change.
- **Metadata:** Read track titles, artists, albums and durations. Missing or unreadable metadata falls back to available file information.
- **Instant search:** Search titles, artists, albums and relative file paths using case-insensitive keywords. Multiple space-separated keywords must all match.
- **Playback:** Play, pause, seek, change volume, skip tracks and repeat a single track.
- **Circadian themes:** Automatically select a color palette using the computer's local time, with slow breathing color transitions.
- **Local-first operation:** No account, cloud service, online music search or telemetry. Original audio files are not modified.

### 2. Circadian themes

| Local time | Theme | Palette |
| --- | --- | --- |
| 06:00–12:00 | Morning | Dark background, mint green |
| 12:00–17:00 | Afternoon | Light background, soft blue |
| 17:00–21:00 | Sunset | Dark background, sunset orange |
| 21:00–06:00 | Midnight | Dark background, alternating gold and purple |

The starting time is inclusive and the ending time is exclusive. Theme selection uses the local system clock and is refreshed every 15 seconds and when the window regains focus. CSS animates the accent color over 14 seconds in each direction (28 seconds per full cycle). Derived interface colors follow the accent, while text colors remain stable within each theme. The animation respects the system's reduced-motion preference.

### 3. Getting started

#### Requirements

- Windows 11 (current target platform)
- Node.js 22.12 or later; Node.js 24 recommended
- pnpm 10 recommended
- VS Code recommended for development

No separate Electron installation, Python environment, database server or C++ compiler is required for the current version.

#### Installation and startup

Clone or download this repository, open its root folder in VS Code, and open the integrated terminal. Confirm that Node.js and pnpm are available:

```bash
node -v
pnpm -v
```

Install dependencies, compile, test and start:

```bash
pnpm install
pnpm build
pnpm test
pnpm start
```

The initial installation requires an internet connection. Playback works offline after installation. `pnpm start` also runs the build automatically.

If pnpm reports that Electron's installation script was blocked, run `pnpm approve-builds`, approve only the required trusted dependencies (`electron` and `esbuild`, if listed), and run `pnpm rebuild electron`. The package configuration already declares these permitted build dependencies.

#### Optional: keep download caches off the system drive

For computers with limited space on C:, set the Electron cache before installing dependencies. For example, in Git Bash:

```bash
export ELECTRON_CACHE="E:/DevCache/electron"
pnpm install
```

Or in PowerShell:

```powershell
$env:ELECTRON_CACHE = "E:\DevCache\electron"
pnpm install
```

Use `pnpm store path` to inspect the existing pnpm store before changing its location. Reusing an existing store avoids unnecessary downloads. Adjust the example paths to suit your computer.

### 4. Using Local Music

1. Click **选择音乐文件夹** (Select music folder).
2. Select a folder containing audio files, or use the generated WAV samples in `demo-music/`.
3. Click a track to play it. Use the bottom controls to pause, skip, seek, adjust volume or toggle single-track repeat.
4. Use the search field to narrow the visible list, or click **重新扫描** (Rescan) after changing files.

The interface currently uses Chinese labels. Supported extensions include MP3, WAV, FLAC, OGG/OGA, Opus, M4A, AAC and WebM. Actual playback depends on the internal codec and Chromium's decoding support. DRM-protected audio and WMA are not supported.

**Current playback behavior:** Search filters the displayed list without changing the playback queue. Manual previous/next wraps around the queue; pressing previous after more than three seconds returns to the current track's beginning. Automatic sequential playback stops at the final track unless single-track repeat is enabled. Selecting a new folder or rescanning resets the queue; canceling folder selection preserves the existing library.

Metadata parsing and playback are separate operations: a file with missing artist information may still play normally. A scan warning does not necessarily mean a file is unplayable. Music folders, edited metadata, tags and playlists are not yet persisted between sessions.

### 5. Architecture

```text
src/
  main.ts                 Electron lifecycle, IPC and resource protocols
  preload.cts             Restricted renderer API through contextBridge
  shared/
    music.ts              Track types, search and formatting
    playback-queue.ts     Queue and navigation logic
  server/services/
    scanner.ts            File discovery and metadata extraction
    media.ts              Read-only audio streaming and HTTP Range support
  renderer/
    index.ts              DOM rendering and event binding
    player.ts             Audio playback controller
    theme.ts              Local-time theme selection and updates
public/
  index.html              Interface structure
  style.css               Layout, palettes and color animations
test/
  core.test.ts            Core behavior tests
  theme.test.ts           Theme selection and update tests
  tsconfig.json           Test-only TypeScript configuration
implementation-plans/    Development plans
demo-music/               Generated test audio
```

The application uses native HTML, CSS and TypeScript rather than a separate frontend framework. Electron provides desktop integration; `music-metadata` reads audio metadata, and Chromium's `HTMLAudioElement` handles decoding and playback. IPC connects the renderer with the main process without introducing a separate HTTP server.

Business logic is separated from interface and system operations. Typed interfaces, encapsulated playback state, dependency injection and behavior-based tests support maintainability. File paths are managed in the main process, and the renderer accesses tracks through IDs. The scanner skips symbolic links and limits concurrent metadata reads. Media streaming supports byte ranges for seeking.

### 6. Development and testing

| Command | Purpose |
| --- | --- |
| `pnpm build` | Compile application TypeScript |
| `pnpm test` | Run the Vitest suite |
| `pnpm test:watch` | Run tests in watch mode |
| `pnpm exec tsc -p test/tsconfig.json` | Type-check tests without emitting JavaScript |
| `pnpm lint` | Check code using Biome |
| `pnpm format:fix` | Apply formatting |
| `pnpm start` | Build and launch the desktop application |

Core tests cover queue behavior, search, file discovery, metadata fallback and media streaming. Theme tests cover time boundaries, initialization, timed updates and window focus updates using fake timers and test doubles.

Unit tests do not replace desktop integration testing. When changing the player or UI, also verify real local audio playback, seeking, repeat behavior, folder switching, all four theme palettes and color contrast on Windows.

### 7. Privacy and security

Local Music reads audio files without modifying, moving, deleting or uploading them. The application uses context isolation, sandboxing, disabled renderer Node integration, restricted IPC and local resource allowlists, and a Content Security Policy that restricts network resources. These measures are not a complete security audit; use trusted local media files.

Keep personal music, lyrics, local databases and secrets outside the repository or exclude them through `.gitignore`. Only original, generated or appropriately licensed sample assets should be committed. Commit `pnpm-lock.yaml` for reproducible dependency installation; do not commit `node_modules/` or `dist/`.

### 8. Roadmap

| Version | Planned development |
| --- | --- |
| V0.1 | Local playback, library search and circadian themes |
| V0.2 | Fixed tag catalog, up to five tags per track, tag-selection dialog, batch tagging, AND/OR filtering, dynamic playlists, persistent metadata and tags, click and active-track effects |
| V0.3 | Draggable, always-on-top mini player with shared playback state |
| V0.4 | LRC parsing, synchronized translucent desktop lyrics and optional mouse-through behavior |
| Future | Audio fingerprint matching, optional local AI-assisted tagging and other modular extensions |

For V0.2, persistent song identity will be separated from filesystem paths. The intended approach is a local repository with content hashes for identical files and explicit links between alternate encodings. Audio fingerprints may later assist with matching equivalent recordings. The current path-based track IDs do not yet provide this persistence.

### 9. Technologies

[TypeScript](https://www.typescriptlang.org/) · [Electron](https://github.com/electron/electron) · [music-metadata](https://github.com/Borewit/music-metadata) · [HTMLAudioElement](https://developer.mozilla.org/en-US/docs/Web/API/HTMLAudioElement) · [Vitest](https://vitest.dev/) · [Biome](https://biomejs.dev/) · [pnpm](https://pnpm.io/)

---

## 简体中文

**Local Music 是一款以本地音乐库为核心的 Windows 桌面播放器。**

项目使用 TypeScript 和 Electron 开发，旨在提供简洁、私密的听歌体验，将本地音频管理、实时搜索、播放控制和随时间变化的界面融为一体，并逐步扩展音乐分类和桌面播放功能。

### 1. 主要功能

- **本地音乐库：** 选择文件夹，递归扫描支持的音频文件，并在文件变化后重新扫描。
- **元数据读取：** 获取歌曲名称、歌手、专辑及时长；信息缺失或解析失败时使用可用的文件信息作为回退。
- **实时搜索：** 支持歌名、歌手、专辑及相对路径搜索，不区分英文大小写；空格分隔的多个关键词必须全部匹配。
- **音乐播放：** 播放、暂停、进度跳转、音量调节、上一首、下一首及单曲循环。
- **昼夜动态主题：** 根据电脑本地时间自动选择主题，并以缓慢的呼吸式渐变调整界面色彩。
- **本地优先：** 无账号、云服务、联网歌曲搜索或遥测，不修改原始音频文件。

### 2. 昼夜动态主题

| 本地时间 | 主题 | 配色 |
| --- | --- | --- |
| 06:00–12:00 | 清晨薄荷 | 黑底青绿色 |
| 12:00–17:00 | 慵懒午后 | 白底柔和蓝色 |
| 17:00–21:00 | 日落余晖 | 黑底落日橙色 |
| 21:00–06:00 | 午夜流光 | 黑底金色与紫色交替渐变 |

时间区间包含起始时间，不包含结束时间。程序读取本地系统时钟，每隔 15 秒检查主题，并在窗口重新获得焦点时立即更新。CSS 控制主题色的双向渐变，单向 14 秒，完整呼吸周期为 28 秒。相关界面颜色随主题色变化，同一主题内文字颜色保持稳定。动画遵循系统的减少动态效果设置。

### 3. 安装与启动

#### 环境要求

- Windows 11（当前目标平台）
- Node.js 22.12 或更高版本，推荐 Node.js 24
- 推荐 pnpm 10
- 推荐使用 VS Code 进行开发

当前版本不需要单独安装 Electron、Python、数据库服务器或 C++ 编译器。

#### 安装依赖并启动

克隆或下载本仓库，在 VS Code 中打开项目根目录及集成终端，确认开发环境：

```bash
node -v
pnpm -v
```

依次执行：

```bash
pnpm install
pnpm build
pnpm test
pnpm start
```

首次安装需要联网，依赖安装完成后可以离线播放。`pnpm start` 也会自动执行编译。

如果 pnpm 提示 Electron 的安装脚本被阻止，执行 `pnpm approve-builds`，仅批准必要且可信的依赖（如列表中的 `electron` 和 `esbuild`），然后执行 `pnpm rebuild electron`。项目配置已声明允许这些依赖执行构建脚本。

#### 可选：将下载缓存放到非系统盘

如果 C 盘空间有限，可以在安装依赖前设置 Electron 缓存位置。Git Bash 示例：

```bash
export ELECTRON_CACHE="E:/DevCache/electron"
pnpm install
```

PowerShell 示例：

```powershell
$env:ELECTRON_CACHE = "E:\DevCache\electron"
pnpm install
```

使用 `pnpm store path` 查看已有 pnpm 共享依赖仓库的位置，避免重复创建仓库和下载依赖。示例路径可按个人磁盘配置调整。

### 4. 使用说明

1. 点击「选择音乐文件夹」。
2. 选择存放音频文件的目录，也可以选择 `demo-music/` 中自生成的 WAV 测试音频。
3. 点击歌曲开始播放，通过底部播放器控制暂停、切歌、进度、音量和单曲循环。
4. 使用搜索框筛选歌曲；增删文件后可点击「重新扫描」。

当前界面使用中文。支持的文件扩展名包括 MP3、WAV、FLAC、OGG/OGA、Opus、M4A、AAC 和 WebM。实际播放能力取决于文件内部编码和 Chromium 的解码支持，不支持 DRM 加密音频及 WMA。

**当前播放规则：** 搜索只筛选显示内容，不改变播放队列。手动上一首、下一首支持首尾循环；当前歌曲播放超过 3 秒时，点击上一首先返回歌曲开头。自动顺序播放在队列末尾停止，开启单曲循环则重复当前歌曲。重新扫描或切换文件夹会重置队列，取消文件夹选择则保留原音乐库。

元数据解析与音频播放相互独立，缺少歌手信息的歌曲仍可能正常播放，扫描警告也不一定代表文件无法播放。当前版本尚未实现音乐目录、手动编辑的元数据、标签及歌单的跨会话持久化。

### 5. 项目架构

```text
src/
  main.ts                 Electron 生命周期、IPC、资源协议
  preload.cts             通过 contextBridge 提供受限接口
  shared/
    music.ts              歌曲类型、搜索与格式化
    playback-queue.ts     播放队列及切歌逻辑
  server/services/
    scanner.ts            文件扫描与元数据提取
    media.ts              只读音频流与 HTTP Range 支持
  renderer/
    index.ts              DOM 渲染及事件绑定
    player.ts             音频播放控制器
    theme.ts              本地时间判断与主题更新
public/
  index.html              页面结构
  style.css               布局、配色及颜色动画
test/
  core.test.ts            核心功能测试
  theme.test.ts           主题选择及自动更新测试
  tsconfig.json           测试专用 TypeScript 配置
implementation-plans/    开发计划
demo-music/               自生成测试音频
```

前端采用原生 HTML、CSS 和 TypeScript，不额外引入 UI 框架。Electron 提供桌面集成能力，`music-metadata` 负责读取音频元数据，Chromium 的 `HTMLAudioElement` 负责音频解码与播放。主进程和渲染进程通过 IPC 通信，不需要独立 HTTP 服务器。

核心业务逻辑与界面、系统操作分离，通过类型接口、播放状态封装、依赖注入和行为测试提高可维护性。文件路径由主进程管理，渲染进程通过 ID 访问歌曲。扫描器跳过符号链接并限制元数据读取并发数。音频流支持字节范围请求，实现进度跳转。

### 6. 开发与测试

| 命令 | 用途 |
| --- | --- |
| `pnpm build` | 编译应用 TypeScript 源码 |
| `pnpm test` | 运行 Vitest 测试 |
| `pnpm test:watch` | 持续监听并执行测试 |
| `pnpm exec tsc -p test/tsconfig.json` | 检查测试类型，不生成 JavaScript |
| `pnpm lint` | 使用 Biome 检查代码 |
| `pnpm format:fix` | 自动格式化代码 |
| `pnpm start` | 编译并启动桌面应用 |

核心测试覆盖播放队列、搜索、文件扫描、元数据回退和音频流等行为。主题测试通过虚拟计时器和测试替身验证时间边界、初始化、定时切换及窗口焦点更新。

单元测试不能替代桌面端集成测试。修改播放器或界面后，还应在 Windows 上检查真实音频播放、进度跳转、循环模式、文件夹切换、四套主题及文字对比度。

### 7. 隐私与安全

Local Music 不修改、移动、删除或上传原始音频。项目启用上下文隔离、沙箱、禁用渲染进程的 Node 集成，限制 IPC、本地资源协议访问，并通过内容安全策略限制网络资源。这些措施不等于完整安全审计，建议使用可信的本地音频文件。

个人音乐、歌词、本地数据库及密钥应存放在仓库之外，或通过 `.gitignore` 排除。仓库只应包含原创、自生成或具有适当授权的测试素材。建议提交 `pnpm-lock.yaml` 保证依赖安装的可复现性，不提交 `node_modules/` 和 `dist/`。

### 8. 开发路线

| 版本 | 开发内容 |
| --- | --- |
| V0.1 | 本地播放、音乐库搜索、昼夜动态主题 |
| V0.2 | 固定标签库、每首歌最多五个标签、弹窗选标签、批量标记、AND/OR 筛选、动态歌单、歌曲信息与标签持久化、点击及播放行特效 |
| V0.3 | 可拖动、始终置顶、共享播放状态的迷你播放器 |
| V0.4 | LRC 解析、同步半透明桌面歌词、可选鼠标穿透 |
| 未来扩展 | 音频指纹匹配、可选本地 AI 标签建议及其他模块化功能 |

V0.2 将歌曲身份与文件路径分离，计划使用本地数据仓库和内容哈希识别完全相同的文件，并支持手动关联不同编码版本。后续可通过音频指纹辅助识别相同录音。当前基于路径的歌曲 ID 尚不具备上述持久化能力。

### 9. 技术与依赖

[TypeScript](https://www.typescriptlang.org/) · [Electron](https://github.com/electron/electron) · [music-metadata](https://github.com/Borewit/music-metadata) · [HTMLAudioElement](https://developer.mozilla.org/en-US/docs/Web/API/HTMLAudioElement) · [Vitest](https://vitest.dev/) · [Biome](https://biomejs.dev/) · [pnpm](https://pnpm.io/)
