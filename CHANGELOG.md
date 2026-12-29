# dmt-mobile changelog

[Release plan](RELEASES.md) · [Published releases](https://github.com/ipto-ai/dmt-mobile/releases)

## Unreleased

## [v0.2.0-alpha.2](https://github.com/ipto-ai/dmt-mobile/releases/tag/v0.2.0-alpha.2) — 2026-12-29

- Preview modality and volume offline. Opening the supplier site with those two values requires explicit consent. Connected supplier API rollout is pending.

- List what is worth checking under the score, such as zeros that may be missing readings, stand-in values and possible personal details. Includes a made-up file that scores 100 and is still wrong.
- Show a title, description and image when someone shares the app's link.
- Updated the walkthrough linking phone delivery to independent verification and training. The hosted app follows tested main commits and can differ from a release archive.

Thanks to [Abhishek Krishna](https://github.com/abhicris) for [CSV findings and link previews](https://github.com/ipto-ai/dmt-mobile/pull/66) and [Dipankar Sarkar](https://github.com/dipankar) for the supplier handoff and documentation.

## [v0.2.0-alpha.1](https://github.com/ipto-ai/dmt-mobile/releases/tag/v0.2.0-alpha.1) — 2026-12-26

- Install a standalone, offline-capable web app with local file profiling, notes, DMT v1 offer drafts and delivery verification.
- Exercise mobile, desktop, CLI and MCP together before deployment. Keep the paired upload template script-free.
- Improve paired-page labels, keyboard focus, privacy guidance and small-screen layout.

- Add [SOURCES.md](SOURCES.md), a draft guide to what iOS and Android browsers can supply, with a fabricated four-week CSV for trying the picker.

## [v0.1.0-alpha.1](https://github.com/ipto-ai/dmt-mobile/releases/tag/v0.1.0-alpha.1) — 2026-12-26

First browser companion for [dmt 2.0.0-alpha.1](https://github.com/ipto-ai/dmt).

- Join a temporary desktop session by scanning its QR code.
- Send a file up to 64 MiB or paste a message. The desktop chooses whether and where to save it.
- View one optional offer selected by the desktop owner.

The desktop serves this template. There is no separate app-store binary. Use a trusted LAN or Tailscale; LAN HTTP is unencrypted.
