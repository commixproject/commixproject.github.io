## 4.2 (Talos)
Tagline: The machine awakens. Rebuilt to see what others cannot.

### What's new

- **Code injection, rebuilt from the ground up:** `--eval` now supports PHP, Python, Ruby, JavaScript, PowerShell, Perl and Lua across all exploitation techniques, enabling reliable code execution verification even when the target produces no direct output.

- **Advanced detection and extraction:** A new boolean-based technique evaluates responses directly from page content, while out-of-band (OOB) exploitation with `--oob` retrieves command output over HTTP(S) or DNS when traditional response channels are unavailable. Blind extraction is faster through binary search and parallel execution with `--threads`, and more reliable, with unresolved characters explicitly reported instead of silently discarded.

- **Improved filter evasion:** Enhanced tampering capabilities for handling strict input validation, filtering and restrictive security mechanisms.

- **Expanded attack surface discovery:** Support for OpenAPI specifications, parameter and endpoint mining, HAR imports, and second-order pages makes identifying and exploring potential injection points easier.

- **More actionable and reusable results:** Every finding now includes a reproducible `curl` command, with `--proof` support and JSON, CSV and HAR reporting formats.

- **REST API:** Programmatic access enables integration with external tools and automated workflows.

> **Breaking changes:** Python 3.7 or later is now required. Several command-line options have been renamed, modified or removed.
