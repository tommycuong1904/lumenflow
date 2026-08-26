# LumenFlow Deployment

LumenFlow uses GitHub Actions for CI and controlled CD.

The currently verified Testnet contract IDs and deployment transactions are recorded in [`deployments/testnet.json`](../deployments/testnet.json). This file is an evidence and configuration reference; it is not a place for secrets.

## Deployment workflows

### Frontend

`.github/workflows/deploy-frontend.yml` deploys the Next.js application to Vercel after the `LumenFlow CI/CD Pipeline` completes successfully for `main`. It can also be started manually from the GitHub Actions tab.

The `vercel-production` GitHub Environment must contain:

- `VERCEL_DEPLOY_HOOK`

The public Stellar and Level 5 environment variables remain configured in Vercel. The workflow performs a production build, triggers the protected Vercel Deploy Hook for `main`, and checks the production URL with a HEAD request. Deploy Hooks are Vercel-generated secret URLs, so they must be stored only as GitHub Environment secrets.

### Soroban contracts

`.github/workflows/deploy-contracts.yml` is intentionally manual and protected by the `stellar-testnet` GitHub Environment. It builds and tests both Rust contracts, then deploys the selected contract to Stellar Testnet.

The `stellar-testnet` Environment must contain:

- `STELLAR_SECRET_KEY`

The secret must belong to a funded Testnet deployer account. It must never be committed to the repository or printed in workflow output.

The workflow supports `both`, `payment-intent`, or `escrow-vault`. Each run writes the resulting contract ID and source commit to the GitHub Actions summary. A new contract ID must be reviewed and synchronized with Vercel before the frontend is used against it.

After an approved contract deployment, update `deployments/testnet.json` and `docs/progress.md` in a separate reviewed commit. Do not replace the active ID in the manifest until the new contract has passed read-only and end-to-end Testnet verification.

## Safe deployment sequence

1. Open a pull request and wait for the CI workflow to pass.
2. Merge to `main` to trigger the Vercel frontend deployment hook.
3. Deploy contracts manually only when a new contract version is required.
4. Record the new contract IDs and deployment transactions in `docs/progress.md`.
5. Update the Vercel public contract environment variables if the IDs changed.
6. Verify the live invoice, payment, event, and monitoring flows on Testnet.

Existing deployed contracts are not replaced automatically by a normal frontend push.

## Rollback

- Frontend: use the previous successful Vercel deployment from the Vercel dashboard.
- Contracts: do not overwrite an existing Soroban contract. Keep the previous contract ID available and point the frontend back to it if a new deployment fails verification.
- Always preserve the deployment transaction hash and source commit together.
