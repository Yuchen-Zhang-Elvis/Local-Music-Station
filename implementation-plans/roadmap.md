# Local Music development plan

## V0.1 — Local playback
- Select and scan folders recursively; read metadata; list and search tracks.
- Play/pause, previous/next, seek, loop-one, volume.
- Verify core behavior and Windows Electron integration.

## V0.2 — Tags and dynamic playlists
- Custom tags, batch edits, AND/OR filters, saved query playlists and persistence.
- Define storage boundary and stable track identity before editing the UI.

## V0.3 — Mini player
- Frameless, draggable, always-on-top window and shared playback state.
- Keep one audio playback host.

## V0.4 — Desktop lyrics
- Parse local LRC and synchronize timestamps.
- Adjustable opacity and position, click-through, fallback when lyrics are unavailable.

Future: optional local AI tag suggestions via a separate service; no network or AI dependency in core playback.
