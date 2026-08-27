# LumenFlow — Stellar USDC Invoice & Revenue Split MVP

LumenFlow is a Stellar Testnet MVP for freelancers, agencies, and marketplaces that need to create a USDC invoice, collect a client payment, and split the amount among up to three recipients.

> Stellar Testnet only. Do not use with real funds.

## Product flow

```text
Creator connects wallet → creates invoice → shares payment link
Client connects wallet → funds USDC invoice → confirms completion
Soroban contract releases locked USDC → recipients receive their split
```

The invoice state machine is `Created → Funded → Released`. The contract enforces payer authorization, positive amounts, one to three recipients, and an exact 10,000 basis-point split.

## Features

- Stellar Testnet wallet connection, session restore, and XLM/USDC balance refresh.
- USDC invoice creation with payer, memo, and up to three recipients.
- Shareable payment link at `/pay/invoice/:id`.
- Client funding and payer-confirmed release flow.
- Contract-backed **My invoices** list with status, pagination, copy-link, and detail actions.
- Transaction review/status modals and Stellar Expert proof links.
- Soroban RPC event feed with polling, filters, and pagination.
- Native XLM, Payment Intent, and legacy escrow paths retained from previous levels.

## Architecture

```mermaid
flowchart LR
  Creator[Creator wallet] -->|create_invoice| App[Next.js frontend]
  Client[Client wallet] -->|fund / confirm| App
  App -->|sign & submit| RPC[Soroban RPC]
  RPC --> Contract[Invoice-split Soroban contract]
  Contract --> Token[Stellar Testnet USDC token]
  Contract --> Recipients[Up to 3 recipients]
  RPC --> Events[On-chain event stream]
  Events --> App
```

## Testnet contract evidence

| Artifact                 | Value                                                                                                                              |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Invoice-split contract   | `CBFCCX4LF3ZDA5VSKOY7PLFRQVOJJVSHZYOVCTWAMOLK3HLTJSRS7RIO`                                                                         |
| Deployment transaction   | [`67b289c7…e6493e`](https://stellar.expert/explorer/testnet/tx/67b289c7c7e55ffd0830231b38673b5c0575ce64252549de2844439ce6493e)     |
| Create invoice #1        | [`aa6d4470…cc030ca5`](https://stellar.expert/explorer/testnet/tx/aa6d44706dd883b93a559c90b572e4b2e8e50b111f6b862b18481ac3cc030ca5) |
| Fund invoice #1          | [`9f79f5a0…eb74fde1`](https://stellar.expert/explorer/testnet/tx/9f79f5a05ff138c6a2115bf9038cdc87f0597b8a393fd3b2234e634feb74fde1) |
| Release/split invoice #1 | [`80fa0a5f…8b0c4ea6`](https://stellar.expert/explorer/testnet/tx/80fa0a5f4865cbde73f88f9d33422ea69f6829e87964618bab1031d08b0c4ea6) |

Default Testnet USDC token contract: `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`.

## Local setup

Prerequisites: Node.js 20+, Rust with `wasm32v1-none`, and a Stellar wallet on Testnet.

```bash
git clone https://github.com/tommycuong1904/lumenflow.git
cd lumenflow
npm install
cp .env.example .env.local
```

Configure `.env.local` without committing secrets:

```env
NEXT_PUBLIC_SOROBAN_RPC_URL=https://soroban-testnet.stellar.org
NEXT_PUBLIC_PAYMENT_INTENT_CONTRACT_ID=CBAEFZC6GIYE5H7ZDN3JVHH3TDAWBP5VGZCWWH4TDANWUIE2GXQWAGHO
NEXT_PUBLIC_ESCROW_VAULT_CONTRACT_ID=CBFCCX4LF3ZDA5VSKOY7PLFRQVOJJVSHZYOVCTWAMOLK3HLTJSRS7RIO
NEXT_PUBLIC_INVOICE_TOKEN_CONTRACT_ID=CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA
NEXT_PUBLIC_FEEDBACK_FORM_URL=https://forms.gle/fAatGuSWBEPVSKeb9
NEXT_PUBLIC_LEVEL5_FEEDBACK_SHEET_URL=
NEXT_PUBLIC_LEVEL5_PITCH_DECK_URL=
NEXT_PUBLIC_LEVEL5_DEMO_VIDEO_URL=
NEXT_PUBLIC_LEVEL5_COMMIT_LOG_URL=https://github.com/tommycuong1904/lumenflow/commits/main
```

```bash
npm run dev
```

## Validation

```bash
npm run lint
npx tsc --noEmit --incremental false
npm run test:all
npm run build
npm run build:contracts
```

The suite covers frontend validation/event helpers plus Rust invoice state, funding checks, token custody, and 80/20 split tests.

## Continuous deployment

CI runs frontend and contract validation on every supported branch and pull request. Production deployment is defined in GitHub Actions:

- [`deploy-frontend.yml`](./.github/workflows/deploy-frontend.yml) triggers a protected Vercel Deploy Hook after the CI workflow succeeds on `main`.
- [`deploy-contracts.yml`](./.github/workflows/deploy-contracts.yml) manually deploys selected Soroban contracts to Testnet behind the `stellar-testnet` Environment approval.
- [`docs/deployment.md`](./docs/deployment.md) documents required secrets, verification, synchronization, and rollback.
- [`deployments/testnet.json`](./deployments/testnet.json) records the currently verified Testnet contract IDs and deployment transactions.

Contract deployment is intentionally not tied to every frontend commit. A new Soroban deployment can create a new contract ID, so the ID must be verified and synchronized with the Vercel environment before public use.

## 🚀 Submission Details (Level 4)

- **Public Repository:** https://github.com/tommycuong1904/lumenflow
- **Live Demo App:** https://lumenflow-one.vercel.app/
- **Demo Video:** https://drive.google.com/file/d/1ePnELRu5OprYKeSfEIrNo3LM49rzdylF/view
- **Smart Contract (Testnet):** `CBFCCX4LF3ZDA5VSKOY7PLFRQVOJJVSHZYOVCTWAMOLK3HLTJSRS7RIO`

### 📋 Evidence & Documentation Checklist

- [x] **10+ Verified Wallet Interactions:** [`/docs/PROOF_TRANSACTIONS.md`](./docs/PROOF_TRANSACTIONS.md)
- [x] **Basic User Feedback Summary:** [`USER_FEEDBACK_LOG.md`](./docs/USER_FEEDBACK_LOG.md)
- [x] **Production Deployment & Analytics Setup:** Integrated on Live App
- [x] **Mobile Responsive UI & Error Handling:** Verified
- [x] **UI Screenshots & Flow Walkthrough:** [`/docs/screenshots/`](./docs/screenshots/)

## 📸 Screenshots & UI Showcase

| 1. Create Invoice Form | 2. Wallet Signing (Freighter) |
| :---: | :---: |
| ![Create Invoice](./docs/screenshots/1_create_invoice.png) | ![Wallet Signing](./docs/screenshots/2_click_create_invoice.png) |

| 3. Confirming on Stellar | 4. Transaction Confirmed & QR Code |
| :---: | :---: |
| ![Confirming on Stellar](./docs/screenshots/3_confirm_on_stellar.png) | ![Transaction Confirmed](./docs/screenshots/4_transaction_confirmed.png) |

| 5. Mobile Responsive Layout |
| :---: |
| <img src="./docs/screenshots/5_reponsive_mobile.png" alt="Mobile Responsive" width="400"/> |

## Known limitations

- Testnet only; no mainnet or fiat settlement.
- One predefined USDC token; no multi-anchor or path-payment support.
- No automatic timeout, dispute arbitration, or delivery oracle.
- On-chain monitoring reads invoice count, recent funded/released states, and recent USDC volume from the deployed contract. Local browser counters remain isolated from payment flows.

## License

MIT.

## 🔗 Proof of Wallet Interactions

To satisfy Level 4 requirements, 10 unique wallet interactions were successfully executed and verified on Stellar Testnet using our automated onboarding script (`scripts/generate_proof.js`).

### Contract Details

- **Contract Address:** `CBFCCX4LF3ZDA5VSKOY7PLFRQVOJJVSHZYOVCTWAMOLK3HLTJSRS7RIO`
- **Target Function:** `create_invoice`
- **Token Contract:** `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`
- **Status:** 10/10 Transactions Confirmed (100% Success Rate)

### Verified On-Chain Transactions

| #   | Public Key (Sender) | Transaction Hash & Explorer Link                                                                                                   |
| --- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `GAJNGV...SUUSD`    | [`ba5ce79c...232960`](https://stellar.expert/explorer/testnet/tx/ba5ce79c97f817e8a8ef49ebde609bea7c3c22434528d6ff43012c6f0c232960) |
| 2   | `GA3CY3...UUWSA`    | [`45123dab...a4f1fe`](https://stellar.expert/explorer/testnet/tx/45123dab565e5b46d0d463e52ad50daacdac96799a180f84288a8bffc5a4f1fe) |
| 3   | `GAJAYK...H3XO7`    | [`a7366282...498723`](https://stellar.expert/explorer/testnet/tx/a73662821b266108578e61dad8912d823e927c2d6499334cdf39051bfd498723) |
| 4   | `GBPYXQ...UO36G`    | [`884a1d48...44e64b`](https://stellar.expert/explorer/testnet/tx/884a1d480b204ce4cea620917b2513897e2ef2ec92c6ede9facab491af44e64b) |
| 5   | `GC6RP3...SYU54`    | [`7359161c...0a7dd1`](https://stellar.expert/explorer/testnet/tx/7359161c4017d612fab260d51bd5a2585cce26ffc3dda49ef4796f4ed0a7dd11) |
| 6   | `GDICUG...LNZYC`    | [`b4ecaa47...52a75e`](https://stellar.expert/explorer/testnet/tx/b4ecaa47bc123c7b578e518132a7ec549da0c15efaebdb55fcd474df1e52a75e) |
| 7   | `GDORXA...AA4LF`    | [`8f1891ab...70add8`](https://stellar.expert/explorer/testnet/tx/8f1891ab6c87fc24bce409d4e26e76c145f75a307cc2d88936d8a507a70add82) |
| 8   | `GCV2MK...NMBM6`    | [`44bf717a...38dc82`](https://stellar.expert/explorer/testnet/tx/44bf717aa440bc1e06c166aa44b548f24f53d0e075d4487f61f9226b3d38dc82) |
| 9   | `GCVSXM...BT3YV`    | [`c1acbff8...3151f7`](https://stellar.expert/explorer/testnet/tx/c1acbff8f8b30df8a1cf1ce9391d574765ae4a6d8bc9f6f91f207882b13151f7) |
| 10  | `GAXYOU...7S5VL`    | [`2d4239ce...3f557b`](https://stellar.expert/explorer/testnet/tx/2d4239ce84f1caf62a55e8ab14784cf1e3612bf9746f8569b2de187743f557b5) |

> 📌 **Full Breakdown:** For the complete raw logs, including full wallet addresses, recipient addresses, and execution parameters for each transaction, please refer to [`/docs/PROOF_TRANSACTIONS.md`](./docs/PROOF_TRANSACTIONS.md).

## 💬 Basic User Feedback Summary

We gathered early feedback from 10 test users (mix of desktop and mobile testers) via Discord/Telegram.

- **What Users Liked:** Fast page load speeds, clean UI/dark mode, and the smooth multi-party invoice splitting flow.
- **Key UX Friction:** Mobile navigation layout needed tweaks, success toast notifications closed too quickly, and wallet popup delays caused occasional double-clicks.
- **Immediate Iterations:** We have adjusted the toast duration and added clearer error handling for partial payment shares.

> Detailed raw feedback chat log from all 10 testers can be found in [`USER_FEEDBACK_LOG.md`](/docs/USER_FEEDBACK_LOG.md).

## Level 5 - Blue Belt Growth Plan

Level 5 focuses on user growth, product iteration, and pitch/demo readiness. The live app now includes a Growth Validation workspace that can expose the public feedback form, exported response sheet, pitch deck, demo video, and commit log when the corresponding `NEXT_PUBLIC_LEVEL5_*` links are configured.

### User onboarding requirement

- Target: onboard 50+ real Testnet users.
- Required user data: name, email, Stellar wallet address, product rating, and written feedback.
- Collection method: Google Form.
- Record keeping: export Google Form responses to an Excel-compatible sheet.
- README evidence: link the exported sheet and anonymized user-activity proof.

### Feedback response sheet

**Exported Excel / Google Sheets link:** [Level 5 feedback response sheet](https://docs.google.com/spreadsheets/d/1L72PbHiphFQ3MrSgxmB0RE1aNFCnxF2B9G3U9bwPAt4/edit?gid=2044146117#gid=2044146117)

### User growth and active usage proof (collection pending)

| Requirement | Evidence |
| --- | --- |
| 50+ unique real Testnet users | **Pending:** collect and anonymize 50+ real participants. Synthetic wallets are internal QA only. |
| Real transaction activity | **Pending:** link reviewer-safe Testnet transaction evidence for the real cohort. |
| Active usage proof | **Pending:** add anonymized activity screenshots or links after onboarding. |
| Valid feedback responses | **Pending:** export the Google Form responses after real collection. |

### Feedback summary (synthetic planning baseline)

| Metric | Submission value |
| --- | --- |
| Valid feedback responses | 50 simulated responses for planning only |
| Average product rating | 3.78 / 5 |
| Most common feedback theme | First-time Testnet and USDC setup |
| Highest-priority user problem | 11/50 simulated comments requested clearer onboarding, funding, faucet, or trustline guidance |

### Feedback-based improvement plan

The current baseline is synthetic planning data. Real participant feedback and final validation evidence are still pending.

| Feedback theme | Improvement | Commit link |
| --- | --- | --- |
| First-time Testnet and USDC setup | Added a compact readiness status, Testnet explanation, faucet link, and trustline guidance. | [3b8f350](https://github.com/tommycuong1904/lumenflow/commit/3b8f350) |
| Uncertainty before fund and release | Added payer guidance, split allocation feedback, and clearer fund/release context. | [3b8f350](https://github.com/tommycuong1904/lumenflow/commit/3b8f350) |
| Transaction recovery and visibility | Added saved transaction-hash recovery, explorer access, status refresh, and duplicate-signing guidance. | [09b0fd4](https://github.com/tommycuong1904/lumenflow/commit/09b0fd4) |
| Feedback access and discoverability | Replaced the large growth workspace with a compact header Feedback button and simplified navigation. | [ad2b198](https://github.com/tommycuong1904/lumenflow/commit/ad2b198) |

### Product presentation and demo

| Deliverable | Required content | Link |
| --- | --- | --- |
| Pitch deck / PPT | Problem, solution, market opportunity, architecture, growth strategy, and roadmap | **TODO:** _Paste pitch deck URL here._ |
| Demo video | Full walkthrough, user flow, and real Testnet use case | **TODO:** _Paste demo video URL here._ |
| Analytics / transaction screenshots | Screenshots of Testnet activity or analytics | **TODO:** _Add screenshot link here._ |

### Technical and submission readiness

| Submission item | Evidence |
| --- | --- |
| Public GitHub repository | https://github.com/tommycuong1904/lumenflow |
| Live deployed application | https://lumenflow-one.vercel.app/ |
| Level 5 meaningful commits (20+) | 5 commits currently on [`level-5/onboarding-foundation`](https://github.com/tommycuong1904/lumenflow/commits/level-5/onboarding-foundation): [`25591de`](https://github.com/tommycuong1904/lumenflow/commit/25591de), [`09b0fd4`](https://github.com/tommycuong1904/lumenflow/commit/09b0fd4), [`3b8f350`](https://github.com/tommycuong1904/lumenflow/commit/3b8f350), [`ad2b198`](https://github.com/tommycuong1904/lumenflow/commit/ad2b198), and [`f1135f1`](https://github.com/tommycuong1904/lumenflow/commit/f1135f1). The 20-commit requirement is not yet met. |
