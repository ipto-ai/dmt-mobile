# Release plan

[Changelog](CHANGELOG.md) · [Published releases](https://github.com/ipto-ai/dmt-mobile/releases) · [All IPTO projects](https://github.com/ipto-ai/.github/blob/main/RELEASES.md)

## [v0.2.0-alpha.2](https://github.com/ipto-ai/dmt-mobile/releases/tag/v0.2.0-alpha.2) — 2026-12-29 · Prerelease

The web archives include CSV findings and a local contribution preview. Connected supplier API rollout is pending.

### Outstanding phone checks for [v0.2.0-alpha.2](https://github.com/ipto-ai/dmt-mobile/milestone/1)

Record clean installation, offline verification and keyboard behavior on iPhone Safari and Android Chrome. Keep device evidence free of personal data.

- [#58: Check offline installation and delivery verification on iPhone Safari](https://github.com/ipto-ai/dmt-mobile/issues/58)
- [#59: Check offline installation and delivery verification on Android Chrome](https://github.com/ipto-ai/dmt-mobile/issues/59)
- [#8: Keep the form usable with the virtual keyboard open](https://github.com/ipto-ai/dmt-mobile/issues/8)

## [v0.2.0-alpha.3](https://github.com/ipto-ai/dmt-mobile/milestone/2) — Make offline updates reliable

Verify the manifest subpath, compare cached assets and exercise an upgrade with an older tab open.

- [#61: Catch broken subpath installs with a PWABuilder manifest fixture](https://github.com/ipto-ai/dmt-mobile/issues/61)
- [#62: Compare Workbox precache output with the standalone worker allowlist](https://github.com/ipto-ai/dmt-mobile/issues/62)
- [#63: Exercise two-release offline upgrades in Playwright](https://github.com/ipto-ai/dmt-mobile/issues/63)

## Before publishing

Run repository tests and the affected interoperability checks. Test the distributed artifact on supported platforms, record known limitations, and verify the release downloads and checksums. Reconcile contributor credit, move only shipped changes from Unreleased into a dated entry, link the tag and move unfinished issues before closing the milestone.
