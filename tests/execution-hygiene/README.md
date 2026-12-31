# Execution Hygiene integration (shadow validation)

This opt-in PR introduces a read-only GitHub Actions check for the rights-chat pilot. On PRs to main and pushes to main after adoption, it runs four deterministic local checks against the checked-out product code, classifies their results with the pinned Execution Hygiene Agent v0.1.0 package, and writes a concise review summary plus a JSON evidence receipt. It needs no API key or customer data, makes no live gateway call, and cannot merge, approve, deploy or modify product code.

The adapter checks export acknowledgement, the default-closed production handler, the reset/response race, and incomplete upstream output handling. It uses a minimal DOM and a mocked gateway, not a full browser or production acceptance test. The classifier is not the verifier: the adapter provides the evidence and labels. Evidence adapter errors escalate rather than passing.

A red check means an escalation or explicit approval remains; a green check means these specific controls did not produce critical findings, not that the entire product is ready. Surface items are listed for review. No branch protection rule is changed. The initial run is expected to reproduce the known reset and incomplete-response findings; they are not fixed by this integration.
