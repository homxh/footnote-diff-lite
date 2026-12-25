# AGENTS.md

Project constraints for AI coding agents working in this repo:

- Zero build: vanilla HTML/CSS/JS only. No frameworks, no bundlers, no dependencies.
- No external requests, no API keys, no analytics. All data stays in the browser.
- `diff.js` holds pure functions with no DOM access; keep it testable in Node.
- Escape all user text before inserting into HTML.
- Tests must pass: `node --test`.
- Sample data must stay synthetic (fictional company, invented numbers).
