# What your phone can supply

**Draft for [M01](https://github.com/ipto-ai/dmt-mobile/issues/21).** This guide shows how to get receipts, notes, photos, recorded audio and CSVs from iOS and Android into the companion. The browser can only read what you pick or paste, one item at a time. It cannot open another app, read its history or watch for new files. To send something from another app, export it there first, then select the exported copy here.

## Reference versions

| Platform | Browser | Picker wording (reference example) | Verified on a device |
| --- | --- | --- | --- |
| iOS 18 | Safari 18 | Sheet with **Photo Library**, **Take Photo or Video** and **Choose File** (Files app). | Not yet |
| Android 15 | Chrome 131 or later | Chooser with camera, recorder and file apps. Android 13+ may show the system photo picker. | Not yet |

The template's file input has no `accept`, `capture` or `multiple` attribute, so each platform shows its full default picker and a single item is selected. The picker wording here and in the table below is a reference example for the stock pickers on the versions above, not a result verified on a device. It differs between OS builds and browsers. If you check a path on a device, record the OS, browser and build in your PR and update the last column.

## Source by source

Menu and button names in this table are reference examples. None has been verified on a device yet.

| Source | iOS (Safari) | Android (Chrome) | Notes |
| --- | --- | --- | --- |
| Receipt, paper | **Take Photo or Video** or **Photo Library** in the file form. | Camera or photo picker in the file form. | Photograph only the receipt. Cards, faces and addresses in the frame are sent too. |
| Receipt, email or PDF | In Mail, **Save to Files**. Then **Choose File**. | Save the attachment to Downloads, then pick it in Files. | A banking or shopping app must export the receipt itself. The companion cannot read it from that app. |
| Note | In Notes, select the text, **Copy**, then paste it into the message field. | In Keep or another notes app, copy the text, then paste it. | Messages are UTF-8 text up to 32,000 characters; the desktop limit is 128 KiB. The original stays in your notes app. |
| Photo or video | **Photo Library** may convert HEIC to JPEG and can change metadata. To send the original, share it to Files with **Save to Files** first, then use **Choose File**. | The photo picker usually sends the stored file. Editing apps may save a new copy with a new fingerprint. | Up to 64 MiB. Check the fingerprint on desktop if the original matters. |
| Recorded audio | In Voice Memos, **Share → Save to Files** (`.m4a`), then **Choose File**. | In the recorder app, **Share** or **Save** to Downloads, then pick the file. | Record in the recorder app. The companion does not use the microphone. |
| CSV | In Numbers, **Export → CSV → Save to Files**. In other apps, use their export option. | In Sheets, **Download → CSV**, or save another app's export to Downloads. | Export only the rows you mean to send. The desktop can inspect supported CSVs. |

## Permissions

The companion requests no browser permissions. It uses no camera, microphone, location, contacts or notifications API.

- **iOS:** Choosing **Take Photo or Video** opens the system camera. The first time, iOS may ask whether Safari can use the camera. **Photo Library** uses the system picker and only passes the item you choose.
- **Android:** Choosing a camera or recorder in the chooser may trigger Android's permission prompt for Chrome.
- **Denied permission:** Nothing is selected and nothing is sent. The other picker options still work. Choose **Choose File** or a file app instead.

## Cancellation and failure paths

Every path below leaves your collection private. The desktop only holds an item after a complete submission, and it saves nothing until you approve it there.

| What happens | What you see | Result |
| --- | --- | --- |
| You close the picker without choosing | The file field stays empty. Tapping send shows the browser's "select a file" prompt. | Nothing is sent. |
| You leave the message empty | The browser asks you to fill in the field. | Nothing is sent. |
| You leave the page or lose the network during upload | The browser stops or shows a connection error. | The desktop rejects the incomplete form and keeps nothing. Your original stays on the phone. |
| The file exceeds 64 MiB, or the note exceeds 128 KiB or is not UTF-8 | "Choose one nonempty file up to 64 MiB or enter a message." | Rejected (400). Nothing is queued. |
| An earlier item is awaiting approval | "Desktop approval pending." | Rejected (409). Approve or reject the earlier item, then resend. |
| The session ended | "Session ended." | Rejected (410). Start a new session on the desktop. |
| You reject the item on desktop | Nothing changes on the phone. | Nothing is saved. |

## Unsupported paths

The browser cannot do these. Do not work around them by sharing account logins or forwarding ports.

- Read data from another app, such as banking, shopping, Health, Messages, contacts or call logs. Export a copy from that app instead.
- Select folders or several items at once. Send items one at a time.
- Capture in the background, monitor new files or resume after the page closes.
- Send a file larger than 64 MiB. Trim the clip or move the original separately.
- Open cloud files that are not downloaded while the phone is offline. Download them in Files or Drive first.

## Example: the fictional spending diary

A researcher wants four weekly spending summaries. Receipts and account data stay private. The summary is fabricated: [`tests/fixtures/spending-diary-weekly.csv`](tests/fixtures/spending-diary-weekly.csv).

```csv
week,category,currency,total
2026-W01,groceries,EUR,61.40
2026-W01,transport,EUR,18.00
```

**Before:** The contributor opens the QR link and looks for a way to let the companion read their banking app. There is none, so they consider sending a full statement export or a screenshot of every receipt.

**After:**

1. In a spreadsheet app, enter four weeks of category totals. Leave out merchants, card numbers and timestamps.
2. Export as CSV and save it to Files (iOS) or Downloads (Android).
3. Open the companion, choose **Choose File** or Files, and select `spending-diary-weekly.csv`.
4. Tap **Send file to desktop**. On the desktop, inspect the CSV and choose **Approve & save**.

**Failure path:** On step 3, close the picker without choosing. The field stays empty, and tapping send shows the browser's prompt. Nothing reaches the desktop. If the network drops during step 4, the desktop keeps nothing. Resend once the connection is back.

`node --test tests/contract.test.mjs` checks that the template still asks for one explicitly selected file and that the fixture has only week, category, currency and total columns.
