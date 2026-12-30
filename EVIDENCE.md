# Build history and test evidence

Muse (Anthropic) built the initial scaffold before the Codex iterations. The model credits for the scaffold and Stages 1–5 come from the project owner's account. The test counts below were checked by running `node --test` against the listed revisions during Stages 6–8.

| Stage | Contributor | Work | Tests passing |
| --- | --- | --- | --- |
| Initial scaffold | Muse (Anthropic) | Static app and initial tests at `b6bf413` | 3 of 3 |
| 1 · Understand | GPT-5.6 Luna Light | Read-only review of the scaffold | No code changes |
| 2–3 · Plan and Build | GPT-6 Sol Medium | [PR #1](https://github.com/homxh/footnote-diff-lite/pull/1) added context-aware metric pairing and cleared stale exports | 7 of 7 at `c8a6d81` |
| 4–5 · Test and Review | GPT-6.1 Terra Medium | [PR #2](https://github.com/homxh/footnote-diff-lite/pull/2) hardened comparisons and expanded regression coverage | 13 of 13 at merge `8da358e` |
| 6–8 · Fix, Document and Automate | Codex (GPT-6) | Fixed trailing comma handling, extended the date test, rewrote the README and added a Node.js 22 workflow | 13 of 13 after the fix |

## Regression check

The existing suite passed on the merged baseline. In the sentence `In 2026, revenue was $1,200, up 5%.`, the parser returned an extra metric for `2026,` and included the trailing comma in `$1,200,`.

The added assertion in `test/diff.test.js` failed before the fix and passed afterward. The parser now keeps commas between digits and returns just `$1,200` and `5%`. Extending the existing test kept the suite at 13 tests.

The local runs used Node.js v24.22.3. The [workflow](.github/workflows/test.yml) runs `node --test` on Node.js 22 for pushes and pull requests.
