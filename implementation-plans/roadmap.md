# Local Music development plan

## V0.1 — Local playback and circadian themes
- Local folder scanning, metadata, search and playback controls.
- Four themes, continuous accent animation and time-dependent daytime backgrounds.
- V0.1.3 experimental theme clock.

## V0.2.0 — Smart Music Library
- Separate path-based playback IDs from streamed SHA-256 content identity.
- Fixed tag catalog (maximum five per song), individual and batch edits.
- AND/OR filtering and saved query rules, evaluated against the current scanned folder.
- Versioned local JSON storage, metadata overrides and explicit content association.
- Preserve playback state while editing metadata; add click feedback and active-track effects.
- Prevent duplicate title double-click loading; verify Windows Electron integration before publishing.

Future smart-library refinements: hash caching, association undo, optional audio fingerprints, improved color contrast and smooth cross-theme transitions.

## V0.3 — Mini player
- Frameless, draggable, always-on-top window and shared playback state.
- Keep one audio playback host.

## V0.4 — Desktop lyrics
- Parse local LRC and synchronize timestamps.
- Adjustable opacity and position, click-through, fallback when lyrics are unavailable.

Future: optional local AI tag suggestions via a separate service; no network or AI dependency in core playback.
