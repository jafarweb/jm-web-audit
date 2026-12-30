# JM Web Audit — browser edition

Local HTML source inspection, no server-side scanner. Open the public Site to paste or upload HTML and export a JSON report. All source analysis happens in the browser. The JSON report can include the page title; review it before sharing.

## Offline CLI

From the repository root, with Node.js 20+:

```bash
node web/cli.mjs examples/ci/example.html --min-score 80
node web/cli.mjs examples/ci/example.html --json > report.json
```

This uses exactly the same checks and scoring as the browser edition. Input is one regular UTF-8 file, at most 4 MB and 1 million characters. Exit 0 means the audit completed and any specified threshold passed; exit 1 indicates a score below the threshold; exit 2 indicates invalid arguments or an input error. With `--json`, stdout contains only the JSON report; errors and threshold failures go to stderr. No network access is used.

## Run locally

Run `python -m http.server 8000 --bind 127.0.0.1 --directory dist`, then open http://127.0.0.1:8000. No npm install is needed. Run tests using Node.js 20 or newer: `node --test tests/*.test.mjs`.

This is a lightweight heuristic parser, not a full HTML5 parser. It does not execute markup, load external assets, request URLs, assess network performance, verify server headers, or certify compliance. Form-label detection recognizes explicit `for` references, ARIA naming attributes and the first labelable control inside a complete `<label>...</label>` without a `for` attribute; malformed, unclosed, nested or indirect labels still need manual review. The Arabic interface also translates the 12 technical findings, including counts, without changing the audit score or JSON export. Page titles and technical syntax remain as supplied; unexpected dynamic messages fall back to English. Translations are presentation-only and are not a compliance certification.

MIT license. Source and issue tracker: https://github.com/jafarweb/jm-web-audit.
