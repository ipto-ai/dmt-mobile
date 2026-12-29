<div align="center">
  <img src="mark.svg" width="76" alt="">
  <h1>dmt-mobile</h1>
  <p><strong>Check files, write notes and verify DMT offers on your phone, even offline.</strong></p>
  <p>Powered by <a href="https://www.ipto.ai">IPTO</a> · Alpha · <a href="LICENSE">MIT</a></p>
  <p><a href="#send-your-first-item">Get started</a> · <a href="https://github.com/ipto-ai/dmt">Desktop</a> · <a href="CHANGELOG.md">Changelog</a> · <a href="https://github.com/ipto-ai/dmt-mobile/releases">Releases</a> · <a href="CONTRIBUTING.md">Contribute</a></p>
</div>

[Release plan](RELEASES.md) · Related resources: [AI Data Provenance](https://github.com/ipto-ai/awesome-ai-data-provenance#readme)

[Shared IPTO roadmap](https://github.com/ipto-ai/.github/blob/main/ROADMAP.md#one-delivery-across-11-projects) · [Try the offline receipt check on a phone](https://github.com/ipto-ai/dmt-mobile/issues/65)

<img align="right" src="standalone.png" alt="DMT Mobile offline with the synthetic CSV quality score of 89" width="225">

## Use your phone on its own

[Download v0.2.0-alpha.2](https://github.com/ipto-ai/dmt-mobile/releases/tag/v0.2.0-alpha.2) for self-hosting. Check the archive against `SHA256SUMS` and serve the extracted files over HTTPS. The hosted app follows tested commits on `main`.

1. Open [DMT Mobile](https://ipto-ai.github.io/dmt-mobile/) over HTTPS. No account or desktop is required. In iPhone Safari choose **Share → Add to Home Screen**. In Android Chrome use **Install app** or **Add to Home screen**.
2. Open the installed app online once. Wait for **Offline ready** and try the sample CSV in airplane mode. Expect **89/100** with one duplicate and one missing cell.
3. Choose a file up to 64 MiB or write a note and tap **Check note**. Use **Save a copy** to keep a note or sample file. UTF-8 CSVs up to 8 MiB receive a structural score and a list of values worth checking. The made-up stones file scores 100/100 with two stones that are 0 mm deep.
4. **Verify delivery** compares the current item with a DMT v1 offer JSON from [desktop](https://github.com/ipto-ai/dmt) or [Rust CLI](https://github.com/ipto-ai/dmt-cli). A matching fingerprint does not prove ownership or permission.
5. **Draft an offer** creates a local JSON download for review. It includes your contact, terms and file fingerprint. No sale, upload or access grant happens here.

Only the application and synthetic sample are cached for offline use. Selected data stays in memory. Save your work before closing, reloading or selecting another item. Downloaded files remain on the device after **Clear**. Browser storage eviction can require another online launch. The web host receives standard requests for static files.

If you have permission to train on a labeled dataset, keep the original file and its offer together. In [RL-studio](https://github.com/ipto-ai/RL-studio), choose **Import data → Verify a DMT delivery** and select both files. Remove identifiers before creating the offer.

<br clear="right">

## Optional IPTO Network contribution

Local preview works now. Connected supplier API rollout is pending. The website steps below describe the intended flow once enabled.

Open **IPTO Network · optional** in the standalone app. **Open supplier site without metadata** opens `https://network.ipto.ai/contribute` in your browser. Sign in there or use your supplier invite. If you need access, ask your organization for an invite. The app never receives your credentials or saves an account connection.

1. Check a file or note. You can review the preview offline. A scored CSV shows `tabular` and its row count. Other items show `image`, `video`, `speech` (audio), `text` or `other` and a count of one.
2. If you’re authorized to share those two values, check the permission box and tap **Continue with these values** while online. The browser opens the supplier page with a fragment such as `#modality=tabular&volume=42`. The website can read it and browser history may retain it. Files, names, notes, fingerprints, contacts and local offer fields stay out of the link.
3. Review the details and your organization on the website before saving a draft. Opening the page doesn’t publish a listing or grant access. Close the preview or change the item to reset permission. **Clear** cannot remove browser history or sign you out of the website.

Checking files and pairing with a desktop remain independent of the supplier site. To test the handoff locally with Chrome after building, run `npm run test:network`. The test intercepts browser navigation and needs no live account.

## Field exercise from The Data Merchants

An invoice reminder has a new reference number. What would convince you the supplier has already been paid? [Chapter 9 of *The Data Merchants*](https://github.com/ipto-ai/the-data-merchants#try-chapter-9-with-the-tools) follows an accountant's example from the contributor to the lab.

1. In [DMT Mobile](https://ipto-ai.github.io/dmt-mobile/), write a fictional note: “Same shipment, original payment cleared Friday, no new charges.” Choose **Check note**, then **Save a copy**. Leave real invoices and customer details out.
2. Keep the note separate from the [finance exercise](https://github.com/ipto-ai/RL-studio/blob/v0.1.0-alpha.2/examples/finance.csv). A reviewer can use the explanation to check the answer without giving it to the policy.
3. To check delivery on the phone, select the original CSV and use **Verify delivery** with its matching [desktop offer](https://github.com/ipto-ai/dmt#prepare-the-delivery-from-the-data-merchants). A changed file needs a fresh review. In paired mode the desktop owner approves each transfer.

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

Our [mobile seller roadmap](PERSONAL-DATA.md) starts with a simple example: license weekly spending totals while keeping receipts private. Planned work includes selective collection, redaction, buyer-specific terms, fee previews, desktop approval, sandbox payments and withdrawal. Standalone drafts do not implement these workflows.

## Build with us

The standalone [app](app/) bundles the published DMT profiling library with no CDN dependencies. With Node 24, run `npm ci`, `npm test` and `npm run build`. Serve only `dist/` on HTTPS or localhost. For example, run `python -m http.server 8000 --bind 127.0.0.1 --directory dist` and open `http://localhost:8000/`. Opening files via `file://` will not enable offline use.

For cross-app tests, check out `dmt`, `dmt-cli` and `dmt-mobile` as siblings. In `dmt` run `npm ci` and `npm run build:web`. In `dmt-cli` run `cargo build --locked`. Then in `dmt-mobile`, with Chrome installed, run `npm run test:integration`. Set `DMT_DESKTOP` or `DMT_CLI` for alternate checkout paths. The [integration workflow](.github/workflows/integration.yml) records the tested revisions.

The companion is a small [HTML template](index.html). Preview it locally for layout work. Transfers need the desktop server. Its Rust handler inserts one optional offer at `<!--OFFER-->` and accepts `file` or `message` as multipart form data at the session URL.

```sh
node --test tests/contract.test.mjs
```

To test a change end to end, copy `index.html` into the desktop checkout as `src-tauri/mobile.html`. From that checkout, with Chrome and the desktop dependencies installed, run:

```sh
cargo test --manifest-path src-tauri/Cargo.toml phone_browser_transfer -- --ignored
```

See the [roadmap](ROADMAP.md), [good first issues](https://github.com/ipto-ai/dmt-mobile/issues?q=is%3Aopen+label%3A%22good+first+issue%22), [contribution guide](CONTRIBUTING.md) and [maintainers](MAINTAINERS.md). The MIT license covers the code. Contributors retain their own data rights.
