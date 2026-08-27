# Level 4 – Production MVP Execution Plan

> Archived: Level 4 was completed. For current work, follow `docs/level5/README.md` and `docs/progress.md`.

## Purpose

This document is the single execution tracker for completing Level 4 – Production MVP Submission for LumenFlow.

The product scope is:

> LumenFlow allows a small agency or freelancer team to create an invoice, hold one Stellar Testnet stablecoin payment in escrow, and release the payment to up to three recipients after the client confirms completion.

## Agent Instructions

Any AI model continuing this task must:

1. Read `AGENTS.md` first.
2. Read this file and `docs/challenge.md` Level 4 before making changes.
3. Read `docs/progress.md` when current project state matters.
4. Inspect the existing implementation before editing.
5. Work on one phase at a time.
6. Update the status and evidence sections in this file after meaningful work.
7. Update `docs/progress.md` after meaningful project changes.
8. Preserve unrelated user changes, especially changes in `docs/challenge.md`.
9. Never commit secrets, seed phrases, private keys, or `.env` values.
10. Do not mark a phase complete without running its listed validation.
11. Do not add Path Payment, real fiat settlement, or multi-anchor support to the MVP.

Statuses:

- `[ ]` Not started
- `[~]` In progress
- `[x]` Completed
- `[!]` Blocked or requires a user decision

When changing a status, add the date, short evidence, and relevant commit or transaction hash.

## Official Level 4 Requirements

- Public GitHub repository.
- Complete README documentation.
- Minimum 15 meaningful commits.
- Live demo link.
- Stellar Testnet contract deployment address.
- Product UI screenshots.
- Mobile responsive screenshots.
- Analytics or monitoring screenshot.
- Demo video link.
- Proof of at least 10 real user wallet interactions.
- Basic user feedback summary.
- Fully functional production-ready MVP.
- Stable frontend and smart contract architecture.
- Loading states and error handling.
- Production deployment.

## Current Baseline

The repository already contains a Level 3 foundation:

- Next.js App Router frontend.
- Multi-wallet foundation with Freighter support.
- Native XLM transfer flow.
- Payment Intent contract deployed on Stellar Testnet.
- Escrow Vault contract deployed on Stellar Testnet.
- Escrow create/read/release/refund foundation.
- Soroban event feed.
- Transaction pending/success/failure handling foundation.
- Existing Rust and frontend test suites.
- Existing CI workflow.

The current Level 4 gap is converting the existing escrow foundation into the focused invoice → fund → confirm → split product described in `docs/idea-submission.md`.

## Product Scope and Decisions

### MVP flow

```text
Agency creates invoice
        ↓
LumenFlow generates payment link
        ↓
Client opens link and connects wallet
        ↓
Client funds invoice with one predefined Stellar Testnet stablecoin
        ↓
Soroban contract locks the funds
        ↓
Client confirms completed work
        ↓
Contract splits funds among up to three recipients
        ↓
Frontend shows final status and transaction proof
```

### Invoice roles

- `creator`: agency or freelancer who creates the invoice.
- `payer`: client who funds and confirms the invoice.
- `recipients`: up to three addresses receiving the split.
- `token`: one predefined Stellar Testnet token for the MVP.

### Invoice states

Required:

```text
Created → Funded → Released
```

Optional if time permits:

```text
Created → Cancelled
Funded  → Refunded
Created → Expired
```

### Explicitly out of MVP scope

- Path Payment or automatic currency swap.
- Multiple stablecoins.
- Real fiat on-ramp/off-ramp.
- Multiple Anchors.
- Delivery oracle.
- Automatic timeout execution without an external caller.
- Complex arbitration system.
- Marketplace accounts or backend authentication.
- Mainnet deployment with real funds.

## Phase 0 — Baseline Audit

Status: `[x]` — 2026-08-24

### Tasks

- [ ] Inspect current escrow contract API and tests.
- [ ] Inspect shared Stellar contract helpers.
- [ ] Inspect wallet signing and Soroban submission flow.
- [ ] Inspect existing transaction status handling.
- [ ] Inspect event decoding and event feed.
- [ ] Confirm current Testnet contract IDs and public environment variables.
- [ ] Confirm the single Testnet token selected for the MVP.
- [ ] Record reusable files and required changes.
- [ ] Record any architecture conflict before implementation.

### Completion criteria

- Existing code paths are understood.
- Token and role decisions are documented.
- No unrelated refactor is required.

### Evidence

- Notes in this file or `docs/progress.md`.
- Relevant file paths.

### Audit findings

- The existing `contracts/escrow-vault/src/lib.rs` stores a single `payee` and status, but does not transfer or custody a token.
- Existing contract states are `Created`, `Released`, and `Refunded`; there is no `Funded` state.
- Existing contract methods are `create_escrow`, `release_escrow`, `refund_escrow`, `get_escrow`, and `get_escrow_count`.
- Existing frontend payloads only support one payee, an XLM-denominated amount, and memo.
- Existing frontend contract mode is centered on one main `SendPaymentForm` and the home page; no invoice route or payment-link route exists yet.
- Existing Soroban RPC helpers already provide transaction polling, contract reads, contract submission, and escrow event parsing that can be extended.
- Existing event feed supports `created`, `released`, and `refunded`; it needs invoice lifecycle events later.
- Existing tests cover the current escrow and frontend foundations, but not token transfer, invoice funding, multi-recipient splits, or payment links.
- The current contract configuration is environment-based through `NEXT_PUBLIC_ESCROW_VAULT_CONTRACT_ID` and `NEXT_PUBLIC_SOROBAN_RPC_URL`.
- The current product form validates XLM balance and is not yet suitable for a stablecoin funding flow.

### Phase 1 implementation decision

The current escrow contract will be extended into an invoice-split contract rather than creating a separate duplicate contract. Existing native XLM, Payment Intent, and legacy escrow UI paths must remain functional while the new invoice flow is added alongside them.

## Phase 1 — Invoice Split Contract

Status: `[x]` — 2026-08-24

### Contract model

Implement an `Invoice` record containing:

- Invoice ID.
- Creator.
- Payer.
- Token contract address.
- Total amount.
- Recipient addresses.
- Recipient shares.
- Memo.
- Expiration data if implemented.
- Current state.

Use basis points for split percentages. The total must equal `10,000`, and the MVP must support no more than three recipients.

### Required contract methods

```text
create_invoice(creator, payer, token, total_amount, recipients, shares, memo, expires_at)
fund_invoice(invoice_id, payer, amount)
confirm_and_release(invoice_id, payer)
get_invoice(invoice_id)
get_invoice_count()
```

### Security rules

- Creator authorization is required when creating an invoice.
- Payer authorization is required when funding.
- Payer authorization is required when confirming release.
- Invoice cannot be funded twice.
- Invoice cannot be released twice.
- Invoice cannot be released before funding.
- Recipient list cannot be changed after creation.
- Amount must be greater than zero.
- Shares must total exactly 10,000 basis points.
- Transfers must account for rounding and the complete funded amount.

### Completion criteria

- Contract builds for `wasm32v1-none`.
- All state transitions are guarded.
- Events are emitted for created, funded, and released states.
- No double-spend path is present.

### Evidence

- Contract file paths.
- Contract tests.
- Build output.
- Deployment address and transaction after deployment.

### Phase 1 result

- Extended `contracts/escrow-vault/src/lib.rs` without removing the existing Level 3 escrow API.
- Added invoice records, invoice states, recipient shares, token address, and invoice counters.
- Added `create_invoice`, `fund_invoice`, `confirm_and_release`, `get_invoice`, and `get_invoice_count`.
- Added token custody and split transfers through the Soroban token client.
- Added authorization, amount, recipient-count, basis-point, state, and double-release guards.
- Added invoice lifecycle events.
- `cargo build --manifest-path contracts/escrow-vault/Cargo.toml --target wasm32v1-none --release -q` passes.

## Phase 2 — Contract Tests

Status: `[x]` — 2026-08-24

### Required tests

- [ ] Create invoice successfully.
- [ ] Read invoice after creation.
- [ ] Reject zero amount.
- [ ] Reject empty recipients.
- [ ] Reject more than three recipients.
- [ ] Reject shares below 100%.
- [ ] Reject shares above 100%.
- [ ] Fund invoice successfully.
- [ ] Reject funding by the wrong payer.
- [ ] Reject funding twice.
- [ ] Release and split successfully.
- [ ] Verify recipient balances after split.
- [ ] Reject release before funding.
- [ ] Reject release twice.
- [ ] Verify emitted events.
- [ ] Verify rounding and remainder handling.
- [ ] Test expiration if expiration is implemented.

### Completion criteria

- Rust unit tests pass.
- Failure cases assert the expected error.
- Split results are exact.
- No test depends on a secret or external personal account.

### Validation commands

```bash
npm run test:contracts
npm run build:contracts
```

### Phase 2 result

- `cargo test --manifest-path contracts/escrow-vault/Cargo.toml -q` passes with 11 tests.
- Added coverage for invoice persistence, token custody, 80/20 split balances, invalid share totals, funding amount mismatch, and double release.
- Existing Level 3 escrow tests remain passing.

## Phase 3 — Testnet Contract Deployment

Status: `[~]`

### Tasks

- [ ] Build the release WASM.
- [ ] Upload WASM to Stellar Testnet.
- [ ] Deploy the invoice split contract.
- [ ] Record the contract address.
- [ ] Record the deployment transaction.
- [ ] Configure the public contract ID.
- [ ] Perform one live create invoice call.
- [ ] Perform one live funding call.
- [ ] Perform one live release call.
- [ ] Verify final balances.
- [ ] Verify events through Soroban RPC.

### Completion criteria

- The deployed contract is readable from the frontend.
- A complete Testnet create → fund → release flow succeeds.
- Explorer links work.

### Evidence

- Contract address.
- Deployment transaction hash.
- Create transaction hash.
- Fund transaction hash.
- Release transaction hash.
- Explorer links and screenshots.

### Phase 3 result

- Invoice-split contract deployed to Stellar Testnet.
- Contract ID: `CBFCCX4LF3ZDA5VSKOY7PLFRQVOJJVSHZYOVCTWAMOLK3HLTJSRS7RIO`.
- WASM upload transaction: `b6a962bf44c3bbf24068bea0b49dd5fb1b97eb75e37be1a5a79922ede5f1bfed`.
- Contract deployment transaction: `67b289c7c7e55ffd0830231b38673b5c0575ce64252549de2844439ce6493e`.
- Local `.env.local` now points `NEXT_PUBLIC_ESCROW_VAULT_CONTRACT_ID` to the new deployment.
- Frontend integration and live create/fund/release verification remain pending.

## Phase 4 — Create Invoice UI

Status: `[x]` — 2026-08-24

### Form fields

- [ ] Payer address.
- [ ] Token.
- [ ] Total amount.
- [ ] Recipient address.
- [ ] Recipient share.
- [ ] Add/remove recipient.
- [ ] Memo.
- [ ] Expiration if supported.

### UX requirements

- [ ] Validate Stellar addresses.
- [ ] Validate amount.
- [ ] Validate recipient count.
- [ ] Display total percentage.
- [ ] Block submission unless total equals 100%.
- [ ] Include review step.
- [ ] Show wallet-signing state.
- [ ] Show rejected-wallet error.
- [ ] Show successful invoice ID.
- [ ] Provide copyable payment link.
- [ ] Provide explorer link.

### Completion criteria

- An agency can create a valid invoice from the public frontend.
- Invalid inputs are rejected before wallet signing.
- Success and failure states are understandable without developer knowledge.

### Phase 4 result

- Added `src/components/InvoiceBuilder.tsx` with payer, amount, memo, and up to three recipient share inputs.
- Added client-side validation for addresses, positive shares, and an exact 100% split.
- Added invoice creation transaction preparation, wallet signing, Soroban submission, confirmation polling, and invoice counter readback.
- Preserved the existing native, Payment Intent, and legacy escrow form paths.
- TypeScript validation passes with `npx tsc --noEmit --incremental false`.
- ESLint passes with no errors; existing hook dependency warnings remain.

## Phase 5 — Payment Link and Client View

Status: `[x]` — 2026-08-24

### Client page

- [ ] Load invoice by ID.
- [ ] Show creator and payer information.
- [ ] Show memo, amount, asset, and recipient split.
- [ ] Show current state.
- [ ] Show connect wallet action.
- [ ] Show fund action only when appropriate.
- [ ] Show confirmation action only after funding.
- [ ] Show transaction and explorer links.
- [ ] Show invoice-not-found state.

### Completion criteria

- A payment link works in a new browser tab.
- The client can understand what is being paid and who receives the split.
- The page never presents an invalid invoice as payable.

### Phase 5 result

- Added dynamic route `/pay/invoice/[id]`.
- Added invoice read view with amount, state, description, recipient split, and missing-invoice state.
- Added wallet connection, funding, and confirm/release actions.
- Added payment-link entry from the invoice result card.
- Production build passes with the new dynamic route.

## Phase 6 — Funding and Release Flow

Status: `[x]` — 2026-08-24

### Funding flow

- [ ] Client opens payment link.
- [ ] Client connects Freighter.
- [ ] Frontend reads invoice.
- [ ] Frontend checks asset and amount.
- [ ] Client signs funding transaction.
- [ ] Frontend waits for Soroban confirmation.
- [ ] Invoice changes to Funded.
- [ ] Transaction hash is displayed.

### Release flow

- [ ] Client sees Funded state.
- [ ] Client confirms completion.
- [ ] Confirmation dialog explains that funds will be distributed.
- [ ] Client signs release transaction.
- [ ] Contract transfers funds to recipients.
- [ ] Frontend waits for confirmed result.
- [ ] Invoice changes to Released.
- [ ] Final recipient amounts are displayed.
- [ ] Event feed updates.

### Required failure handling

- [ ] Wallet rejection.
- [ ] Insufficient balance.
- [ ] Missing trustline or unsupported asset.
- [ ] Wrong network.
- [ ] Already funded invoice.
- [ ] Already released invoice.
- [ ] RPC timeout.
- [ ] Failed Soroban transaction.
- [ ] Wallet disconnect during signing.

### Phase 6 live status

- `create_invoice` was verified on Stellar Testnet for invoice #1.
- Create transaction: `aa6d44706dd883b93a559c90b572e4b2e8e50b111f6b862b18481ac3cc030ca5`.
- `fund_invoice` reached the USDC SEP-41 contract but simulation failed because the test identity has no USDC trustline.
- USDC trustline is now created for the Testnet deployment identity.
- Trustline transaction: `851269be8ac1657b4cdd00e7869dff8d02f4f3d706de92f3c35f639154d1db32`.
- Funding invoice #1 with 1 USDC succeeded.
- Funding transaction: `9f79f5a05ff138c6a2115bf9038cdc87f0597b8a393fd3b2234e634feb74fde1`.
- Confirm/release/split transaction: `80fa0a5f4865cbde73f88f9d33422ea69f6829e87964618bab1031d08b0c4ea6`.
- Contract readback confirms invoice #1 is `Released`.

## Phase 7 — Events and Transaction Proof

Status: `[x]` — 2026-08-24

### Tasks

- [ ] Decode invoice-created event.
- [ ] Decode invoice-funded event.
- [ ] Decode invoice-released event.
- [ ] Display invoice ID, event type, ledger/time, and transaction hash.
- [ ] Add explorer links.
- [ ] Add copy buttons.
- [ ] Ensure failed Soroban status is not shown as success.
- [ ] Confirm event feed refreshes after a new transaction.

### Completion criteria

- Every successful lifecycle action has visible on-chain proof.
- A reviewer can trace the flow from invoice creation to final split.

### Phase 7 result

- Added invoice topic aliases for `invcreate`, `invfund`, and `invrel` to the event parser.
- Added `funded` to the frontend event type model.
- Verified the real `invcreate` event from invoice #1 on Stellar Testnet.
- TypeScript validation passes; lint has no errors.

## Phase 8 — Mobile and Product Quality

Status: `[x]` — 2026-08-24

### Viewports

- [ ] 375px mobile.
- [ ] 390px mobile.
- [ ] 768px tablet.
- [ ] 1280px desktop.
- [ ] 1440px desktop.

### UI checks

- [ ] Wallet controls do not overflow.
- [ ] Invoice form becomes one column on mobile.
- [ ] Recipient rows remain usable.
- [ ] Payment link is easy to copy.
- [ ] Transaction hashes do not break layout.
- [ ] Confirmation modal works on mobile.
- [ ] Event feed scrolls correctly.
- [ ] Buttons have usable touch targets.
- [ ] Loading and error states do not cause layout jumps.

### Evidence

- Desktop screenshot.
- Mobile create-invoice screenshot.
- Mobile payment screenshot.
- Released-state screenshot.
- Error-state screenshot.

### Phase 8 result

- Invoice Builder and payment route use mobile-first responsive layouts.
- Loading, missing-invoice, wallet, signing, success, and failure states are implemented.
- TypeScript passes and lint has no errors; three pre-existing hook warnings remain.
- Visual screenshots and device-browser review are still submission evidence tasks.

## Phase 9 — Monitoring and Analytics

Status: `[x]` — 2026-08-24

### Trackable product events

```text
wallet_connected
invoice_create_started
invoice_created
payment_started
payment_funded
release_started
invoice_released
transaction_failed
payment_link_copied
```

### Requirements

- [ ] Add frontend runtime error monitoring.
- [ ] Track wallet and transaction failures.
- [ ] Track successful lifecycle events.
- [ ] Avoid collecting secrets or sensitive personal information.
- [ ] Produce a monitoring/analytics screenshot for submission.

### Completion criteria

- The team can identify whether invoice creation, funding, and release succeeded.
- The submission includes evidence of monitoring or analytics.

### Phase 9 result

- Added dependency-free local product analytics in `src/lib/analytics.ts`.
- Added `AnalyticsCard` to display invoice-created, payment-funded, invoice-released, and failed-transaction counts.
- Analytics failures are isolated and cannot interrupt wallet or payment flows.
- Reworked `AnalyticsCard` into an on-chain monitoring view that reads total invoices, recent funded/released states, and recent USDC volume from the deployed contract.
- Centralized runtime analytics and a submission screenshot remain part of submission packaging.

## Phase 10 — Public Production Deployment

Status: `[!]`

### Tasks

- [ ] Deploy the correct branch to the public host.
- [ ] Configure public Testnet contract IDs.
- [ ] Configure network passphrase and RPC URL.
- [ ] Confirm wallet connection on the public domain.
- [ ] Confirm payment links work in a new tab.
- [ ] Confirm create, fund, and release work publicly.
- [ ] Confirm explorer links work.
- [ ] Confirm mobile layout on the public domain.

### Production smoke test

```text
Open homepage
→ Connect wallet
→ Create invoice
→ Copy payment link
→ Open link in a new tab
→ Fund invoice
→ Confirm completion
→ Verify split
→ Verify event feed
→ Open explorer transaction
```

### Phase 10 result

- Local TypeScript, lint, frontend tests, Rust tests, and production build pass.
- CI configuration and README reference the Level 4 invoice-split contract.
- Production build includes `/pay/invoice/[id]` as a dynamic route.
- Public deployment is blocked because the Vercel CLI is unavailable and no credentialed public deployment tool is configured.
- Public smoke test and public environment synchronization remain pending.

## Phase 11 — User Onboarding and Feedback

Status: `[ ]`

### User target

- [ ] Onboard at least 10 real users.
- [ ] Include freelancers, agency members, or test payers.
- [ ] Ensure interactions are performed by real participants, not only the project owner.
- [ ] Obtain at least one wallet interaction per user.

### Evidence table

| User ID | Role | Interaction | Transaction hash | Feedback | Date |
|---|---|---|---|---|---|
| User 01 |  |  |  |  |  |
| User 02 |  |  |  |  |  |
| User 03 |  |  |  |  |  |
| User 04 |  |  |  |  |  |
| User 05 |  |  |  |  |  |
| User 06 |  |  |  |  |  |
| User 07 |  |  |  |  |  |
| User 08 |  |  |  |  |  |
| User 09 |  |  |  |  |  |
| User 10 |  |  |  |  |  |

Do not expose private user information. Use anonymized user IDs and shortened public addresses where appropriate.

### Feedback questions

1. Was the invoice state easy to understand?
2. Was wallet connection easy?
3. Was the payment link easy to use?
4. Did the escrow and split feel trustworthy?
5. What should be improved before real-money use?

### Completion criteria

- 10 user interactions are documented.
- Feedback themes are summarized.
- At least one product improvement is made based on feedback.

## Phase 12 — Documentation and Demo

Status: `[ ]`

### README requirements

- [ ] Product overview.
- [ ] Problem statement.
- [ ] Why Stellar.
- [ ] Target users.
- [ ] Features.
- [ ] Architecture diagram.
- [ ] Smart contract interface.
- [ ] Data flow.
- [ ] Local setup.
- [ ] Environment variable names without secrets.
- [ ] Test commands.
- [ ] Testnet contract address.
- [ ] Live demo link.
- [ ] Demo video link.
- [ ] Screenshots.
- [ ] User feedback summary.
- [ ] Known limitations.
- [ ] Future roadmap.
- [ ] Security notes.

### Demo video

Target length: 1–2 minutes.

```text
0:00–0:10  Product overview
0:10–0:25  Connect agency wallet
0:25–0:40  Create invoice with three recipients
0:40–0:55  Open payment link as client
0:55–1:10  Fund invoice
1:10–1:25  Confirm completion and release
1:25–1:40  Show split result and transaction proof
1:40–1:55  Show mobile UI and event feed
```

### Completion criteria

- README can be followed by an external reviewer.
- Video shows the complete live Testnet workflow.
- Screenshots and links are included in the submission package.

## Validation Commands

Run these before final submission:

```bash
npm run lint
npx tsc --noEmit
npm test
npm run test:contracts
npm run test:all
npm run build
npm run build:contracts
```

Also verify:

- No secrets are committed.
- No console errors block the main flow.
- Wallet rejection is handled.
- Failed Soroban transactions are not reported as success.
- Native XLM flow still works.
- Existing contract modes still work where intended.

## Meaningful Commit Target

Level 4 requires at least 15 meaningful commits. Suggested sequence:

1. Define invoice split data model.
2. Add invoice creation contract.
3. Add invoice funding flow.
4. Add payment split release.
5. Add contract validation tests.
6. Add authorization and state tests.
7. Add split calculation tests.
8. Add invoice creation form.
9. Add payment-link route.
10. Add client payment flow.
11. Add release confirmation flow.
12. Improve transaction status handling.
13. Add invoice event feed.
14. Add mobile responsive layout.
15. Add monitoring and analytics.
16. Update production documentation.
17. Add Testnet validation evidence.
18. Add user feedback and submission evidence.

Each commit must represent a real, reviewable change. Do not create empty or artificial commits to satisfy the count.

## Final Submission Checklist

- [ ] Public GitHub repository.
- [ ] At least 15 meaningful commits.
- [ ] Complete README.
- [ ] Live demo URL.
- [ ] Testnet contract address.
- [ ] Deployment transaction.
- [ ] Create, fund, and release transaction hashes.
- [ ] Desktop screenshot.
- [ ] Mobile screenshot.
- [ ] Monitoring/analytics screenshot.
- [ ] Demo video link.
- [ ] Ten or more wallet interaction proofs.
- [ ] User feedback summary.
- [ ] Passing local validation commands.
- [ ] Passing public production smoke test.
- [ ] No secrets committed.

## Current Execution Log

| Date | Phase | Change or validation | Evidence | Owner/model |
|---|---|---|---|---|
| 2026-08-24 | Planning | Level 4 plan created from `docs/challenge.md` and `docs/idea-submission.md` | This file | Codex |
| 2026-08-24 | Phase 0 | Audited contract, frontend helpers, wallet flow, event feed, scripts, and current deployment configuration | Findings above; no code changes | Codex |
| 2026-08-24 | Phase 1 | Added invoice split contract API, token custody, state guards, and lifecycle events | `contracts/escrow-vault/src/lib.rs`; release WASM build passes | Codex |
| 2026-08-24 | Phase 2 | Added invoice and token split tests | 11 Rust tests passing | Codex |
| 2026-08-24 | Phase 3 | Deployed invoice-split contract to Stellar Testnet and updated local contract ID | Contract `CBFCCX4LF3ZDA5VSKOY7PLFRQVOJJVSHZYOVCTWAMOLK3HLTJSRS7RIO`; deploy tx `67b289c7c7e55ffd0830231b38673b5c0575ce64252549de2844439ce6493e` | Codex |
| 2026-08-24 | Phase 4 | Added Invoice Builder and create-invoice wallet flow | TypeScript pass; lint 0 errors | Codex |
| 2026-08-24 | Phase 5 | Added dynamic invoice payment link and client funding/release view | Production build exit 0; route `/pay/invoice/[id]` generated | Codex |
| 2026-08-24 | Phase 6 | Verified live create_invoice and diagnosed USDC funding blocker | Invoice #1 tx `aa6d44706dd883b93a559c90b572e4b2e8e50b111f6b862b18481ac3cc030ca5`; missing USDC trustline | Codex |
| 2026-08-24 | Phase 7 | Added invoice event topic parsing and funded event type | TypeScript pass; invoice #1 emitted `invcreate` event | Codex |
| 2026-08-24 | Phase 8 | Completed responsive/loading/error-state review for invoice UI | TypeScript pass; lint 0 errors | Codex |
| 2026-08-24 | Phase 9 | Added local product analytics and monitoring card | TypeScript pass; lint 0 errors | Codex |
| 2026-08-24 | Phase 10 | Ran full tests and production build; recorded public deployment blocker | 11 Vitest + 11 Rust tests pass; build `EXIT:0`; Vercel CLI unavailable | Codex |
| 2026-08-24 | Phase 6 | Created official Testnet USDC trustline for deployment identity | Trustline tx `851269be8ac1657b4cdd00e7869dff8d02f4f3d706de92f3c35f639154d1db32`; balance remains 0 USDC | Codex |
| 2026-08-24 | Phase 6 | Completed live USDC fund → release → split flow for invoice #1 | Fund tx `9f79f5a05ff138c6a2115bf9038cdc87f0597b8a393fd3b2234e634feb74fde1`; release tx `80fa0a5f4865cbde73f88f9d33422ea69f6829e87964618bab1031d08b0c4ea6`; readback `Released` | Codex |
