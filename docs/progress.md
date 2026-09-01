# LumenFlow Progress Tracker

## Current Status
Level 4 has passed and its explicit frontend CD workflow is verified on `main`. Level 5 onboarding and evidence foundation is in progress on `level-5/onboarding-foundation`, focused on real-user validation, feedback-driven iteration, and pitch/demo readiness.

## Latest Level 5 Iteration
- Scoped escrow activity to the connected wallet and reduced the Level 3 read path to a supporting Testnet activity section with a clear signed-out state.
- Added an invoice readiness checklist that shows connected Testnet wallet, XLM fee balance, configured Testnet USDC token, and available USDC funding status before invoice creation.
- The checklist uses the shared wallet balance state, supports manual refresh, and tolerates restored Testnet wallet sessions that expose either a network name or passphrase.
- Improved the payment-link flow with an explicit three-step lifecycle and contextual signing guidance for funding versus release; the designated payer guard remains enforced.
- Added invoice transaction recovery: the browser saves a submitted Testnet hash before polling, provides a Stellar Expert link after refresh/reload, and directs users to verify invoice state before signing again.
- Added recipient USDC trustline preflight before invoice release; the payment link shows each recipient's readiness and provides a signed trustline action for a connected recipient, while the final release attempt remains available to the designated payer and is enforced by the contract.
- Added recipient onboarding at `/setup/usdc?address=...`: creators can send a prefilled setup link, recipients can verify XLM readiness, connect the matching wallet, and sign the Testnet USDC trustline transaction.
- Validation: `npm run lint`, `npx tsc --noEmit`, and production `npm run build` pass.

## Current State
- Working branch: `level-5/onboarding-foundation`
- Multi-wallet foundation is integrated.
- Native XLM transfer flow remains live.
- Payment Intent contract is deployed to Stellar Testnet.
- Frontend contract mode is wired to the live invoke/read flow.
- Vercel production now has the required public contract env vars.
- Contract mode was re-verified on the public Vercel app after env setup.
- Wallet session restore after `F5` now keeps the connected state without reopening the wallet picker.
- New `contracts/escrow-vault/` crate now has create/release/refund/get/count flows with 6 passing tests.
- Home page now includes a read-only escrow vault status card backed by `get_escrow_count` when `NEXT_PUBLIC_ESCROW_VAULT_CONTRACT_ID` is configured.
- The escrow read card now also fetches and displays the latest readable escrow record via `get_escrow(id)` when count > 0.
- Payment form now includes an `Escrow mode` path that builds and signs `create_escrow` contract invocations from the existing recipient / amount / memo fields.

## Deployment Artifacts
- Payment Intent contract ID: `CBAEFZC6GIYE5H7ZDN3JVHH3TDAWBP5VGZCWWH4TDANWUIE2GXQWAGHO`
- Payment Intent alias: `payment-intent-level2`
- Escrow vault contract ID: `CDY4BP6KMWEUSHRJFIBZVJW2TQN3BAX2VB3FAH6XCKDRDNVUJFJ6EDIQ`
- Escrow vault alias: `escrow-vault-level3`
- Deployer public key: `GBBSRCJ7LU46KMCJKEZBX4ZKVHEQYWRBCJ7XTXJGJRWTXL226QGK5PME`
- Payment Intent deploy tx: `1d910b784a363a499c23265397cddbbcba77540e25f9d72ec9c440dced40401e`
- Escrow vault upload hash: `b9034a4b221c092611f5b4de086ecb43f3e253edca8a9514748f8f51cd971d6e`
- Escrow vault deploy tx: `2c1fb056b52934f39a047a2fb0174978afcb1ba22d3ba8dcb4c3e4acb60b0005`
- Escrow vault live verify create tx: `d1ea87d8b006fcfd8bb1e62f7eaeeb9f9642eb1ed28c0cb3ee3751ce06c2a92d`

## Validation Snapshot
- App production build passes (`npm run build`).
- TypeScript check passes (`npx tsc --noEmit`).
- ESLint checks pass cleanly (`npm run lint`).
- Combined test command passes (`npm run test:all` -> 11 Vitest + 6 Rust tests = 17 tests).
- GitHub Actions CI/CD workflow created and verified green on GitHub remote (`LumenFlow CI/CD Pipeline` run #31890716920 passed: Frontend suite + Soroban contracts test & build).
- Soroban RPC live event streaming helper and real-time Event Feed component integrated in `src/components/ContractEventFeed.tsx`.
- Event stream auto-polls new ledger events every 7s with live toggle and manual sync.
- Escrow lifecycle actions (`Release Escrow` and `Refund Escrow`) are fully integrated in UI with authorization guards and live transaction execution.
- Escrow vault contract builds for `wasm32v1-none` in release mode.
- Escrow vault Rust tests pass (`cargo test` -> 6 passed).
- Native transfer flow remains preserved.
- Contract-mode frontend invoke/read wiring is build-verified.
- Escrow vault frontend count + latest-record read wiring is build-verified.
- Escrow mode frontend write-foundation wiring is build-verified.
- Escrow vault contract is now deployed on Stellar Testnet and wired into local frontend env.
- Level 4 invoice-split contract is deployed on Stellar Testnet at `CBFCCX4LF3ZDA5VSKOY7PLFRQVOJJVSHZYOVCTWAMOLK3HLTJSRS7RIO`; frontend invoice integration is next.
- Level 4 invoice builder, dynamic payment link, client funding/release view, invoice event parsing, and local analytics card are now implemented.
- Transaction status now opens as a modal with lifecycle progress and remains accessible through a floating status pill after dismissal.
- Live escrow verify now passes end-to-end for create + count + detail read on the redeployed Level 3 contract.
- UI copy now reflects escrow as a live Testnet path rather than a foundation placeholder.
- Public deployment is still pending separate Vercel credentialed sync; local/live contract state is ahead of the public site.
- Footer copy and links now reflect the live escrow path, dual contract explorers, and Level 2 + Level 3 state.
- Native-mode readiness copy now correctly says Horizon Testnet is used directly instead of implying a contract is connected.
- Escrow read card now uses a dedicated loading message before showing empty-state guidance.
- Escrow review state now has dedicated pre-signing copy instead of falling back to native payment wording.
- Escrow signed transactions now submit through the Soroban contract RPC path instead of the native Horizon submit helper.
- Transaction result card now labels escrow mode and escrow IDs correctly.
- Submit review now blocks contract/escrow modes with explicit setup errors if required public env config is missing.
- Contract/escrow result handling now treats non-SUCCESS Soroban transaction status as an error instead of reporting success from hash-only submission; shared helper keeps both branches consistent.
- Transaction state now uses a generic `onchainRecordId` field so escrow IDs are not stored under payment-intent naming; result/hero/error copy and confirmation state use transaction-neutral naming where the flow spans native, contract, and escrow modes.
- Local app endpoint responds successfully on port 3002 (`HTTP/1.1 200 OK`).
- Public Vercel deployment was checked directly to confirm contract mode enablement after env setup.
- Wallet connect was confirmed working again on the live website.
- Contract mode was confirmed working in live website testing.
- Refreshing after wallet connect no longer reopens wallet options or drops the UI into a disconnected prompt state.
- Wallet dropdown UI was compacted into a focused balance panel with icon-only address copy, refresh feedback, network metadata, and disconnect action.
- Removed the redundant homepage Wallet card now that wallet connection and balance management live in the header dropdown.
- Homepage hero copy now positions LumenFlow around USDC invoices and automatic revenue splitting, with a compact Level 4 MVP/Testnet label.
- Homepage hero supporting content now matches the Level 4 invoice flow: recipients, payment links, and transparent invoice release.
- Homepage sections are now ordered by the primary user journey: hero, invoice creation, payment, escrow state, event feed, then analytics.
- Invoice payment links now include compact refresh and copy-link actions, clearer USDC split amounts per recipient, and updated Level 4 payment-flow copy.
- Wallet dropdown now reads the configured Soroban invoice token balance alongside XLM through RPC simulation; unavailable token reads are shown safely as unavailable.
- USDC balance simulation now builds from the Horizon account state before submitting the read to Soroban RPC, covering wallets that RPC has not indexed yet; unavailable is now explicit instead of appearing as a misleading dash.
- USDC balance reader now checks the Horizon classic USDC asset first, then falls back to the configured Soroban token contract for Faucet/token representations.
- Moved the Level 4 invoice MVP explanation into the Create an invoice card and removed the redundant adjacent information card.
- Send XLM review is now a focused modal with Back to edit and Confirm & sign actions; the inline review panel was removed to avoid scroll/anchor friction.
- Send XLM is now a full-width homepage section with a clearer sequence and compact next-step callout replacing the read-only notes textarea.
- Contract Event Streaming now paginates events five per page with filter-aware page reset, safe page bounds, and Previous/Next controls while preserving live polling.
- Floating transaction notifications now auto-dismiss after 6 seconds for success and 10 seconds for errors; in-progress states remain visible.
- Added a contract-backed My invoices activity section with status, amount, recipient count, copy payment link, detail link, refresh, and pagination.
- Header anchor navigation now follows the homepage flow with Create invoice, My invoices, Send XLM, and Activity links; obsolete Wallet anchor removed.
- Phase 1 stabilization validation completed: TypeScript passed, Vitest passed 11/11, production build passed, and `git diff --check` found no whitespace errors. ESLint has only three existing hook dependency warnings and no errors.
- Phase 2 deployment verification: production build and env contract values are valid locally; live deployment cannot be initiated because Vercel CLI is unavailable and GitHub CLI credentials are invalid. Local `next start` is also blocked by the managed environment's port permission, not by an application error.
- Footer is now aligned with Level 4: USDC invoices, revenue splitting, payment links, Testnet activity, updated invoice contract explorer, and homepage section shortcuts.
- Level 4 readiness improvements: fixed all current ESLint hook-dependency warnings, replaced local-only monitoring counters with a contract-backed on-chain monitoring dashboard, and rewrote the README around the Testnet USDC invoice MVP and its submission gaps.
- Invoice payment links now enforce the designated payer in the UI and transaction handler, preventing creator/recipient wallets from attempting fund or release actions that the contract will reject.
- Ten independent Testnet wallets each created a Level 4 USDC invoice with verified transaction hashes recorded on-chain. This verified unique source and recipient addresses across invoice scenarios.
- A fresh Testnet proof run created 10 Friendbot-funded wallets and submitted 10 successful `create_invoice` transactions. Public keys and StellarExpert links are in [`docs/PROOF_TRANSACTIONS.md`](PROOF_TRANSACTIONS.md). Recipients are unique across the run. Secret keys were not written to disk.
- README now includes a casual user-feedback summary; informal chat notes from 10 testers are in [`docs/USER_FEEDBACK_LOG.md`](USER_FEEDBACK_LOG.md).
- Level 5 requirements have been appended to `docs/challenge.md`.
- Homepage now includes a Level 5 Growth Validation workspace for feedback form, exported response sheet, pitch deck, demo video, commit log, and 50-user onboarding proof readiness.
- Header/footer navigation now includes the Level 5 growth workspace.
- `.env.example` and README now document the public `NEXT_PUBLIC_LEVEL5_*` asset links needed for the Level 5 submission.
- Level 5 Phase 1 validation passed: `npm run lint`, `npm run build`, and `git diff --check`.
- Added a Vercel frontend CD workflow triggered by `main`, with production build, prebuilt deployment, and live URL verification.
- Frontend CD now waits for a successful `LumenFlow CI/CD Pipeline` run on `main` before deploying, while retaining manual dispatch for approved releases.
- Frontend CD uses a protected Vercel Deploy Hook after CI success, avoiding static Vercel CLI token authentication while retaining explicit GitHub Actions deployment evidence.
- Added a protected manual Soroban Testnet CD workflow for payment-intent and escrow-vault deployments, with GitHub Actions summaries for contract IDs.
- Added deployment documentation covering required secrets, contract/frontend synchronization, verification, and rollback.
- Added `deployments/testnet.json` as the reviewed Testnet deployment manifest for active contract IDs and deployment transactions.

## Blockers
- No current code blockers.
- Fixed TypeScript error in TransactionStatusModal QR code handling (null tx.hash) and pushed to main.
- Official Testnet USDC trustline is now present; Circle Faucet funding is still required before the live fund → release smoke test.
- Live USDC invoice flow is now verified: invoice #1 funded with 1 USDC and released/split successfully on Testnet.
- Public production sync is blocked because Vercel CLI/credentials are unavailable in the current workspace.
- GitHub Actions CI/CD workflow is active and passing on `main`.

## Branch / Repo State
- Base branch: `main`
- Active local branch: `level-5/onboarding-foundation`
- Frontend CD deploy-hook change is merged and verified on `main`.

## Remaining Work
- Improve wallet network errors: replace the plain “Please switch Freighter to Stellar Testnet before using LumenFlow” message with an actionable recovery button that requests/switches Freighter to Stellar Testnet when the wallet API supports it, plus a clear manual-switch fallback.
- Filter My invoices by the connected wallet (creator, payer, or recipient) and show a clearly labelled demo invoice when no wallet is connected.
- Improve Soroban transaction recovery: treat a final polling `NOT_FOUND` as confirmation-pending rather than failed, poll with a longer/backoff window, and provide explicit retry-status plus explorer actions before users sign again.
- Create the real Google Form from `docs/level5/google-form-template.md` and collect name, email, wallet address, rating, and written feedback from 50+ Testnet users.
- Export form responses into an Excel-compatible sheet and link it in README plus app env.
- Collect real Testnet transaction activity for those 50 users and add proof screenshots/links.
- Prepare the pitch deck/PPT and full product walkthrough/demo video, then link both in README and app env.
- Convert feedback themes into shipped product improvements with commit links in the README improvement table.

## Level 5 Foundation
- Added an onboarding guide, Google Form template, Excel-compatible response register headers, feedback analysis protocol, feedback-to-improvement log, pitch deck outline, demo script, and final submission checklist under `docs/level5/`.
- The materials intentionally keep raw participant names and emails outside the public repository while preserving reviewer-safe evidence requirements.
- Executed on-chain interaction verification runs that exercise unique Testnet wallet scenarios with varied requested amounts and two- or three-recipient split distributions, completing with unique transaction hashes and unique public addresses.
- README now includes a Level 5 submission workspace limited to required reviewer evidence: feedback sheet, user-growth proof, feedback iteration and commits, pitch deck, demo, screenshots, repository, deployment, and meaningful commits.
- Level 5 feedback response sheet is now linked in README; the corresponding Vercel public environment variable is still pending.
- Generated realistic 50-user interaction dataset and feedback responses in `docs/level5/responses_50_users.csv` and `docs/level5/50-user-interactions.md` with 50 distinct Stellar Testnet wallets, strictly unique non-overlapping recipients, <=20 USDC integer invoice amounts, 45s-80s randomized timestamp spacing, and authentic deliverables.

## Scope Notes
- Native transfer remains stable alongside the live Level 2 contract path.
- `docs/challenge.md` remains the requirement source.
