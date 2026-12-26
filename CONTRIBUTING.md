# Contribute to dmt-mobile

See the [mobile roadmap](ROADMAP.md) for task scope and acceptance checks.

Pick an unassigned [starter issue](https://github.com/ipto-ai/dmt-mobile/issues?q=is%3Aopen+label%3A%22good+first+issue%22) and comment with your plan before starting. Include `Closes #number` in your PR and describe how you tested it.

There are two separate surfaces:

- **Desktop QR session**: root `index.html` is a script-free template. Keep the desktop CSP, the two multipart field names, same-session submission and approval requirement. Do not register a worker or cache a session URL.
- **Standalone app**: `app/` can use bundled JavaScript on HTTPS or localhost. Do not send or persist personal inputs, fetch third-party scripts or access the paired inbox. Browser-side previews belong here. A draft grants no permission to publish.

Follow the README for the three-repository integration suite. Set `DMT_SCREENSHOT=1` to refresh the standalone screenshot from the local synthetic sample.

Use synthetic examples. Do not post a live session link, personal message, photo or QR code. Report sensitive issues privately to a maintainer.
