# Synthetic invoice QA runbook

`scripts/run-synthetic-invoice-qa.mjs` is a local-only, ignored helper that creates machine-generated Testnet wallets and calls `create_invoice` with varied requested amounts and valid two- or three-recipient split distributions. It is regression/scale QA only, not real-user onboarding or feedback evidence. It is intentionally not shipped with the public repository.

Preview 45 cases without network calls:

```bash
node scripts/run-synthetic-invoice-qa.mjs --dry-run --seed 20260826 --output /tmp/lumenflow-synthetic-qa-preview.md
```

Run one Testnet smoke case before a full run:

```bash
node scripts/run-synthetic-invoice-qa.mjs --count 1 --seed 20260826
```

Run up to 45 Testnet QA cases:

```bash
node scripts/run-synthetic-invoice-qa.mjs --count 45 --seed 20260826
```

The generated evidence is explicitly labelled synthetic and must never be linked as Level 5 proof of 50 users. It records both scenario-creation and actual submission timestamps. The technical delays are rate limiting only, not an attempt to simulate real-user behavior. Secret keys remain in memory and are never written to disk.
