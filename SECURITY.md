# Security

## Design
- Pages from Google are treated as untrusted data. The extractor is a hand-written parser: **no `eval`, no `new Function`**, nesting depth is capped, and `__proto__` keys cannot pollute prototypes.
- Zero runtime dependencies, so there is no transitive supply chain to audit.
- npm releases are published from GitHub Actions with provenance.

## Reporting a vulnerability
Please report privately through GitHub: **Security → Report a vulnerability** on this repository. Do not open a public issue for security problems. We aim to acknowledge within 72 hours.
