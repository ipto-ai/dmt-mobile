<div align="center">
  <img src="mark.svg" width="76" alt="">
  <h1>dmt-mobile</h1>
  <p><strong>Bring data from your phone into the IPTO data network, starting with your own desktop.</strong></p>
  <p>Created by <a href="https://www.ipto.ai">IPTO</a> · Browser companion · Alpha · <a href="LICENSE">MIT</a></p>
  <p><a href="#send-your-first-item">Get started</a> · <a href="https://github.com/ipto-ai/dmt">Desktop</a> · <a href="CHANGELOG.md">Changelog</a> · <a href="https://github.com/ipto-ai/dmt-mobile/releases">Releases</a> · <a href="CONTRIBUTING.md">Contribute</a></p>
</div>

<img align="right" src="screenshot.png" alt="dmt-mobile phone screen with a file picker and a separate message form" width="230">

## From the field to your library

Imagine you are documenting a coastline. Your phone holds a photo of the tide line, a voice memo and a note about the weather. Your desktop holds the measurements. With dmt-mobile, you can bring those observations together before deciding what belongs in a dataset.

**You choose each contribution.** Scan a QR code and send a file or a message from your browser. The desktop asks you to approve each item and choose where to save it. No app-store install, cloud drive or account is required.

The [IPTO data network](https://www.ipto.ai) connects data contributors with people, applications and AI agents that need permission to use data. **Sending an item to dmt keeps it between your devices.** You decide separately whether to offer it under a license.

### What you can send

| From your phone | On the desktop |
| --- | --- |
| Photo, clip or voice memo | Inspect size, fingerprint and supported media details. |
| Field note or pasted message | Save as a text file and see line and character counts. |
| CSV, document or exported file | Compare fingerprints and inspect supported CSVs for missing or duplicate data. |

<br clear="right">

## Send your first item

**Before you start:** Open [dmt on your desktop](https://github.com/ipto-ai/dmt#first-run). Connect both devices to the same trusted local network or Tailscale network. The desktop serves the phone interface directly.

1. **Desktop:** Open **Mobile → Find network addresses**. Select the desktop IPv4 address. Choose the Tailscale address for encrypted transport.
2. **Desktop:** Leave **Upload only** selected and choose **Start session**. Optionally choose one offer to show its terms on the phone.
3. **Phone:** Scan the QR code. Pick a file up to **64 MiB**, or paste a message. Tap the corresponding send button.
4. **Desktop:** Select **Approve & save** and choose a destination, or **Reject**. A successful phone submission means the item is waiting for approval. Keep your original until you verify the save.
5. **Repeat or finish:** Return to the form to send another item. Choose **Stop session** to close the connection and review your library.

> [!IMPORTANT]
> Sessions last **five minutes**. Anyone with the link and network access can submit an item and read the selected offer. Keep the QR code private. LAN HTTP is unencrypted. Never forward the port. Check consent before sending messages, identifiable photos or recordings.

## When something goes wrong

| Symptom | What to check |
| --- | --- |
| The QR link won't open | Confirm the session is active and the selected address is reachable from the phone. Guest Wi-Fi may isolate devices. |
| Desktop approval pending | Approve or reject the previous item. The inbox holds one submission at a time. |
| The desktop has no saved copy | Check whether the session expired or the save dialog was cancelled. Start a new session and resend if needed. |
| A video is too large | Choose a shorter clip or move the original independently. Editing a file changes its fingerprint. |

## Roadmap: selling personal data from your phone

Our [mobile seller roadmap](PERSONAL-DATA.md) starts with a simple example: license weekly spending totals while keeping receipts private. Planned work includes selective collection, redaction, buyer-specific terms, fee previews, desktop approval, sandbox payments and withdrawal. These are future capabilities. The current companion handles selected uploads and offer viewing only.

## Build with us

The companion is a small [HTML template](index.html). Preview it locally for layout work. Transfers need the desktop server. Its Rust handler inserts one optional offer at `<!--OFFER-->` and accepts `file` or `message` as multipart form data at the session URL.

```sh
node --test tests/contract.test.mjs
```

To test a change end to end, copy `index.html` into the desktop checkout as `src-tauri/mobile.html`. From that checkout, with Chrome and the desktop dependencies installed, run:

```sh
cargo test --manifest-path src-tauri/Cargo.toml phone_browser_transfer -- --ignored
```

See the [roadmap](ROADMAP.md), [good first issues](https://github.com/ipto-ai/dmt-mobile/issues?q=is%3Aopen+label%3A%22good+first+issue%22), [contribution guide](CONTRIBUTING.md) and [maintainers](MAINTAINERS.md). The MIT license covers the code. Contributors retain their own data rights.
