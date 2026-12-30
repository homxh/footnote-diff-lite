# Footnote Diff Lite

Paste two periods of the same 10-Q footnote and instantly see wording changes plus a numeric change table with source sentences. Built during GeeksforGeeks × OpenAI Build with Codex (2026-12-25).

## Run locally

Open `index.html` in a browser. No build step, no server, no API keys. Click **Load sample** for a synthetic example, or paste real footnote text.

## Test

```bash
node --test
```

## Deploy

GitHub Pages: Settings → Pages → Deploy from branch `main`, root folder.

## How it works

- `diff.js` — pure functions: LCS word diff, number extraction (money / percent / parentheses negatives), pairing by order with delta and percent change.
- `app.js` — UI wiring, HTML-escaped rendering, Markdown export to clipboard.
- `sample.js` — synthetic sample pair (fictional company).

## Limitations

- Numbers pair by order of appearance; reordered footnotes can mispair.
- Each input is limited to 100,000 characters, and comparisons with more than 1,000,000 token matrix cells must be shortened.
- Plain-text paste only; no PDF or EDGAR fetching.
- No data leaves the browser.
