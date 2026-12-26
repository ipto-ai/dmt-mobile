# Your data rights: a short consent walkthrough

**Proposed work ([M14](https://github.com/ipto-ai/dmt-mobile/issues/34)).** This walkthrough explains the decisions a seller makes on the [mobile seller journey](PERSONAL-DATA.md). The phone can explain and propose. The [desktop](https://github.com/ipto-ai/dmt/blob/main/docs/personal-data.md) records consent, approves release and stays authoritative. The current companion cannot sell, publish or deliver data.

All names, amounts and dates below are fabricated.

## Four separate choices

Saying yes to one choice never says yes to another. Each one starts as **No** and is asked on its own screen.

| Choice | What a Yes allows | What a Yes does not allow |
| --- | --- | --- |
| 1 · **Collect** | Copy the items you selected into a private collection on your own desktop. | Listing, selling, sharing or training. |
| 2 · **Publish** | Show a listing with the approved public fields, for example "4 weekly spending summaries, January". | Showing the data itself or any private field. |
| 3 · **Buyer access** | Deliver one reviewed copy to one named buyer, for one purpose, for a fixed duration and price. | Access for any other buyer, purpose, version or time. |
| 4 · **Training** | Let that buyer use the delivered copy to train or tune a model. | Onward sharing or resale, which need their own decisions. |

Each Yes on choices 2–4 is tied to one exact proposal: **buyer, purpose, content, duration and price**. Changing any of these makes the old approval stale. The phone shows the change, and both the phone and the desktop must review it again before anything is released.

## Example: collection allowed, sale refused

Sam (fictional) keeps a spending diary. A researcher, *Buyer R-17*, asks for one month of weekly totals by category to study food budgets.

**Collected privately** (choice 1: Yes):

| Week | Groceries | Transport | Eating out |
| --- | --- | --- | --- |
| 2026-W01 | 61.40 EUR | 18.00 EUR | 12.50 EUR |
| 2026-W02 | 58.15 EUR | 18.00 EUR | 0.00 EUR |
| 2026-W03 | 66.90 EUR | 22.40 EUR | 24.00 EUR |
| 2026-W04 | 54.75 EUR | 18.00 EUR | 9.80 EUR |

Receipt images, card details, store names and exact shopping times are never collected or shared.

**Before** — the decisions Sam reviews on the phone:

| Choice | Decision |
| --- | --- |
| Collect | **Yes** — four weekly summaries |
| Publish | No |
| Buyer access for R-17, food budget study, 30 days, 15.00 EUR | No |
| Training | No |

Sam is happy to keep the diary but does not want to sell it. Sam leaves **Publish** and **Buyer access** at No and taps **Decline request**.

**After** — what each side sees:

- **Phone:** "Request declined. Your four summaries stay private on your desktop. Nothing was listed or shared."
- **Desktop:** the request is recorded as *refused by seller*. No listing, grant or delivery exists.
- **Buyer R-17:** sees only that the request was declined. No totals, categories or item count are disclosed.

### Refusal and failure paths

| Situation | Expected result |
| --- | --- |
| Sam taps **Collect: Yes** but never answers the sale questions. | Treated as refused. Silence never becomes consent. |
| R-17 sends a second request for 3 months instead of 1. | Shown as a **new** request. The earlier decline or approval does not carry over. |
| R-17 raises the price to 20.00 EUR after Sam approved 15.00 EUR. | The approval is stale. Nothing is released until Sam and the desktop review the new terms. |
| Sam approves on the phone but the desktop rejects. | No release. The phone shows **Rejected on desktop**, never "Sold". |
| Sam approves on the desktop but the phone proposal was edited in between. | Rejected as a version mismatch. Sam must review the latest version. |
| Someone opens the upload QR link on another phone. | They can send an item but cannot see the collection or any sale controls. |

## Stopping future use and requesting deletion

Suppose Sam later sold the summaries to R-17 and then changes their mind.

1. **Stop future use.** Open the grant for R-17 and choose **Stop access**. The desktop blocks any further download. If the phone is offline, the status stays **Pending** until the desktop acknowledges it.
2. **Request deletion.** Choose **Ask buyer to delete**. The phone shows *Requested*, then *Acknowledged* or *Refused* with the buyer's reason, for example a legal retention period.
3. **Remove local copies.** Deleting the collection on your devices is separate. It does not delete a copy the buyer already received.

Stopping access cannot erase copies that were already delivered. The phone must never show "Deleted" for buyer copies until the buyer confirms it.

## Check this walkthrough

- Each of the four choices can be answered without changing the others.
- The example keeps **Collect: Yes** with every sale choice at **No**, and nothing leaves the desktop.
- Every change to buyer, purpose, content, duration or price requires another review.
- The fixtures contain no real names, accounts, receipts or locations.

The companion template includes a short version under **Your data rights**. It adds no form, field or script, so the [desktop template contract](tests/contract.test.mjs) is unchanged.
