# JM Web Audit

[![Tests](https://github.com/jafarweb/jm-web-audit/actions/workflows/test.yml/badge.svg)](https://github.com/jafarweb/jm-web-audit/actions/workflows/test.yml)

A free, MIT-licensed website auditing toolkit with a command-line interface and a local web dashboard. It uses Python's standard library and reviews the public HTTP and static HTML signals of websites you own or are authorized to inspect.

## Public browser edition

[Launch the free browser tool](https://jm-web-audit.sassyjellyfish32.chatgpt.site/) — paste or upload HTML and run 12 source-only checks without sending the source to a scanning server. The interface is available in English and Arabic; technical findings are in English. Export a JSON report, which may include the page title. This edition does not fetch website URLs or inspect live HTTP/TLS signals. Its weighted score differs from the Python tools.

See [browser edition source and local instructions](web/README.md).

## Automated quality gates

Check a local HTML file without network access (Node.js 20+):

```bash
node web/cli.mjs examples/ci/example.html --min-score 80
node web/cli.mjs examples/ci/example.html --json > audit.json
```

For a live, authorized URL, use the Python CLI:

```bash
python -m jm_web_audit https://example.com --max-links 0 --min-score 80 --json report.json
```

The optional threshold returns exit code 1 when the score is below the requested minimum (or unavailable in the Python CLI). The Python tool also returns 1 for failed checks. Invalid arguments or input errors return 2. The scores of the two engines are different heuristics, not interchangeable. Choose a threshold according to your own project rather than treating 80 as a compliance standard.

See [the GitHub Actions example](examples/ci/README.md) and [versioned releases](https://github.com/jafarweb/jm-web-audit/releases).

## Quick start

Python 3.10 or newer is required. Clone the repository, or download and extract a copy of the source.

```bash
git clone https://github.com/jafarweb/jm-web-audit.git
cd jm-web-audit
```

### Web dashboard

```bash
python -m jm_web_audit.web --open
```

Open [http://127.0.0.1:8765](http://127.0.0.1:8765) if your browser doesn't open automatically. Enter an authorized URL, choose a link sample and timeout, and run the audit. Filter findings and download HTML or JSON reports. Press Ctrl+C in the terminal to shut the local server down. Use `--port 8766` if the default port is occupied.

The dashboard is intentionally **local-only**. It is not an internet-facing scanning service; do not expose it through a proxy or tunnel. It binds to loopback, requires a per-session form token, checks the host and request origin, allows one scan at a time, and retains at most eight reports in memory. Reports disappear when the server stops. It is designed for a trusted local user and does not isolate untrusted network destinations.

### Command-line interface

```bash
python -m jm_web_audit https://example.com --html report.html --json report.json
```

Or install the package from the source directory:

```bash
python -m pip install .
jm-web-audit https://example.com --html report.html
jm-web-audit-web --open
```

Open the generated HTML file in a browser. It is self-contained and has no external scripts or network dependencies.

## Checks

- **Transport:** HTTP response status, HTTPS scheme, independent TLS certificate expiration when available, response duration and sampled bytes.
- **Headers:** CSP, HSTS, nosniff, referrer policy, framing protection, plus informational caching and permissions policy.
- **Discoverability:** title, description, canonical declarations, indexing directives and common Open Graph metadata.
- **Accessibility signals:** viewport, language, primary heading, heading order, image alt-attribute presence and recognized form-control naming signals.
- **Resources:** explicit mixed-content references and bounded same-origin link sampling.

Set `--max-links 0` for a single-page audit without link requests. The CLI allows at most 30 links and the dashboard at most 12. Link checks are sequential, omit query strings and common destructive/logout paths, and do not follow off-origin redirects. The initial request may follow normal HTTP redirects. Do not run this against websites you are not authorized to inspect.

## Interpreting output

The score is an equal-weight heuristic: pass = 1, warning = 0.5, failure = 0, and informational or skipped checks are excluded. Scores from different versions may not be comparable because checks change. An HTTP failure produces a nonzero CLI exit code; warnings alone do not. A 403, 429, server error or network failure during link checking is unverified, not definitively broken. Only 404 and 410 are classified as broken.

This is **not** a penetration test, real-user performance measurement, accessibility compliance audit or security guarantee. It does not execute JavaScript, verify accessibility label contents or references, evaluate CSP effectiveness, inspect CSS responsiveness, authenticate, or test exploits. Form-label detection is a static heuristic: it recognizes explicit `label for` references, ARIA naming attributes and the first labelable control inside a complete `<label>...</label>` without a `for` attribute. Unclosed, malformed, nested or indirect labels and label text content still need manual review. Only sampled static HTML is analyzed. Bodies are capped at 2 MB. Independent TLS lookups can differ from HTTP results when proxies are used. Each request has a socket timeout, not a strict total runtime deadline. Reports may include URLs and header values: never audit confidential URLs or share sensitive reports.

## Development

```bash
python -m unittest discover -s tests -v
node --test web/tests/*.test.mjs
```

Tests use isolated loopback HTTP fixtures and include dashboard actions, form authorization, host and cross-origin checks, downloads, report retention and HTML escaping. GitHub Actions checks Python 3.10–3.14 and runs the browser edition tests with Node.js 22.

- [Arabic documentation](README.ar.md)
- [Contributing](CONTRIBUTING.md)
- [Security and responsible usage](SECURITY.md)
- [Changelog](CHANGELOG.md)
- [Example HTML report](examples/sample-report.html) and [JSON report](examples/sample-report.json) (generated from a local test fixture, not a production website)

MIT license — see [LICENSE](LICENSE). Maintainer: Jafar Mohsen ([jafar.lol](https://jafar.lol)).
