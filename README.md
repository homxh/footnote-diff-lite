# Footnote Diff Lite

[Open the live demo](https://homxh.github.io/footnote-diff-lite/)

A small change in a 10-Q footnote can be hard to spot in a paragraph full of familiar numbers. Footnote Diff Lite compares two periods of the same note, highlights wording changes, and puts figures next to their current source sentences so you can check each comparison.

## Compare two periods

1. Open the demo or download the repository and open `index.html` directly in a browser.
2. Paste plain text into **Prior period** and **Current period**, then select **Compare**. To try it without a filing, select **Load sample**. This replaces both inputs and runs the comparison automatically.
3. Read **Wording diff** for deletions in red strikethrough and additions in green. In **Numeric changes**, check the amounts and the current sentence for each match. A one-sided row indicates an unmatched figure.
4. Select **Export Markdown** to copy the numeric table to the clipboard. Allow clipboard access if prompted. Editing either input clears the results, so compare again before exporting.

The sample in `sample.js` is synthetic. The company is fictional and all figures are invented.

## Read the numbers

**Delta** is current minus prior. **Change** is the delta divided by the absolute prior value, expressed as a percentage. A dash means the calculation is unavailable, including relative change from a zero base.

For example, the sample borrowing rate falls from 5.25% to 4.90%. The delta shown as −0.35% means a decline of 0.35 percentage points. The relative change is −6.7%.

## How it works

- `diff.js` splits the text into words and whitespace. A longest common subsequence identifies what stayed in order and which tokens were added or deleted.
- It extracts dollar amounts, percentages and selected counts, expands thousand, million and billion, and recognizes accounting negatives in parentheses. It filters common dates and standalone years from 1900 through 2099.
- It pairs figures in order by type, unit and nearby words. If each side has just one compatible figure, they can match without shared wording.
- `app.js` escapes text for HTML display and formats the numeric table for clipboard export.

The app uses plain HTML, CSS and JavaScript. It requires no build, server, dependencies or API keys. After loading its static files, the app makes no external requests. Comparisons run in your browser with no uploads or analytics.

## Limits

- Each input is capped at **100,000 characters**. The token and metric comparisons each have a separate limit of 1,000,000 matrix cells, calculated as `(prior count + 1) × (current count + 1)`. Whitespace counts as tokens. If a comparison exceeds a limit, compare shorter matching sections.
- Input is plain text only. The app does not read PDFs or retrieve filings from EDGAR.
- Reordered paragraphs, repeated labels and unusual number formats can lead to missing or incorrect matches. Check the original filings before relying on the results.

## Run tests

From the repository root, use Node.js 22 to match GitHub Actions.

```sh
node --test
```

The tests use Node's built-in runner. No install step is needed. [GitHub Actions](.github/workflows/test.yml) runs the same command on pushes and pull requests.

See [EVIDENCE.md](EVIDENCE.md) for the build history and test results.
