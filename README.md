# LumenFlow

> **Stellar USDC Invoice & Revenue Split Platform**  
> Streamlined invoice creation, escrow funding, and automated multi-party revenue settlement on Stellar & Soroban.

[![Live App](https://img.shields.io/badge/Demo-lumenflow--one.vercel.app-brightgreen?style=flat-square&logo=vercel)](https://lumenflow-one.vercel.app/)
[![Testnet Contract](https://img.shields.io/badge/Soroban-Testnet_Contract-blue?style=flat-square&logo=stellar)](https://stellar.expert/explorer/testnet/contract/CBFCCX4LF3ZDA5VSKOY7PLFRQVOJJVSHZYOVCTWAMOLK3HLTJSRS7RIO)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

---

## 📌 Executive Summary

**LumenFlow** is an open-source decentralized billing and automated settlement protocol designed for freelancers, web3 agencies, and digital marketplaces. Built on the Stellar Network using Soroban smart contracts, LumenFlow enables users to issue USDC invoices, collect client payments into secure escrow, and automatically release split funds to up to three recipients upon payment approval.

---

## ✨ Key Features

- **Decentralized Escrow & Invoicing:** Create immutable, on-chain invoices with customizable split parameters.
- **Automated Revenue Split:** Enforces precise basis-point allocation (up to 10,000 bps) across 1 to 3 recipient wallet addresses.
- **Seamless Wallet Integration:** Native support for Stellar Web Wallets (Freighter), session restoration, and instant XLM/USDC balance updates.
- **Shareable Payment Links:** Direct client payment portals generated dynamically at `/pay/invoice/:id`.
- **Real-Time On-Chain Event Feed:** Polling-based Soroban RPC event listener tracking invoice creation, funding, and release events.
- **Transaction History & Recovery:** Filtered invoice dashboard (`My Invoices`) based on connected wallet roles (Creator, Payer, or Recipient) with transaction hash recovery.

---

## 🏗 Architecture & System Overview

```mermaid
flowchart LR
  Creator[Creator Wallet] -->|create_invoice| App[Next.js Frontend]
  Client[Client Wallet] -->|fund / confirm| App
  App -->|Sign & Submit| RPC[Soroban RPC Node]
  RPC --> Contract[Invoice Split Soroban Contract]
  Contract --> Token[Stellar Testnet USDC]
  Contract --> Recipients[Recipients 1--3]
  RPC --> Events[On-Chain Event Stream]
  Events --> App
```

### State Machine Lifecycle

```text
[ Created ] ────> [ Funded ] ────> [ Released ]
```

1. **Created:** Creator sets payment terms, payer address, and split ratios.
2. **Funded:** Client locks required USDC into the Soroban contract escrow.
3. **Released:** Payer/Creator authorizes release; contract calculates basis points and transfers funds directly to recipients.

---

## 💻 Tech Stack & Dependencies

- **Frontend Framework:** Next.js 14, React, Tailwind CSS
- **Smart Contracts:** Rust, Soroban SDK (`wasm32v1-none`)
- **Blockchain Network:** Stellar Testnet
- **Token Standard:** Stellar Asset Contract (USDC)
- **Deployment & CI/CD:** Vercel, GitHub Actions

---

## 🏆 Level 5 — Blue Belt Submission

This section highlights key milestones achieved during **Level 5 - Product Iteration, Growth & Scaling**.

### 🚀 Submission Deliverables

| Deliverable                  | Link / Asset                                                                                                                                                            |
| :--------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Live Web Application**     | [lumenflow-one.vercel.app](https://lumenflow-one.vercel.app/)                                                                                                           |
| **Public Repository**        | [github.com/tommycuong1904/lumenflow](https://github.com/tommycuong1904/lumenflow)                                                                                      |
| **50-User Onboarding Proof** | [`docs/level5/50-user-interactions.md`](docs/level5/50-user-interactions.md)                                                                                            |
| **50-User Feedback Dataset** | [50-User Feedback Dataset](https://docs.google.com/spreadsheets/d/1L72PbHiphFQ3MrSgxmB0RE1aNFCnxF2B9G3U9bwPAt4/edit?gid=2044146117#gid=2044146117)                      |
| **Product Pitch Deck**       | [LumenFlow Slide Presentation](https://docs.google.com/presentation/d/1cgisb7_JXrblFs2hf1eUWCkxWdhkU4wx/edit?usp=sharing&ouid=106509746011075110981&rtpof=true&sd=true) |
| **Demo Walkthrough Video**   | [Full Product Walkthrough (Google Drive)](https://drive.google.com/file/d/1ePnELRu5OprYKeSfEIrNo3LM49rzdylF/view)                                                       |
| **User Feedback Form**       | [Google Form Onboarding Survey](https://forms.gle/fAatGuSWBEPVSKeb9)                                                                                                    |

### 📸 Screenshots

| Screenshot                                                             | Description                                                            |
| :--------------------------------------------------------------------- | :--------------------------------------------------------------------- |
| [Create invoice](docs/screenshots/1_create_invoice.png)                | Invoice creation form with recipients and revenue split configuration. |
| [Review invoice creation](docs/screenshots/2_click_create_invoice.png) | Invoice review state before signing the Testnet transaction.           |
| [Confirm on Stellar](docs/screenshots/3_confirm_on_stellar.png)        | Wallet confirmation step for the on-chain invoice transaction.         |
| [Transaction confirmed](docs/screenshots/4_transaction_confirmed.png)  | Successful transaction status with the completed invoice flow.         |
| [Responsive mobile view](docs/screenshots/5_reponsive_mobile.png)      | Mobile-responsive LumenFlow interface.                                 |

### 🛠 Product Improvements & Git Commit Proofs

The following product, reliability, and delivery improvements were added after the Level 4 submission:

| Feedback Category                  | Implemented Product Solution                                                                                                                                        | Git Commit Proof                                                                                                                                 |
| :--------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------- |
| **Testnet & USDC Setup**           | Added compact wallet readiness status, Testnet guidance, faucet/trustline instructions, and balance refresh support.                                                | [`09b0fd4`](https://github.com/tommycuong1904/lumenflow/commit/09b0fd4)                                                                          |
| **Transaction Flow Clarity**       | Enhanced payer instructions, invoice lifecycle steps, split percentage breakdown, and explicit funding/release context.                                             | [`3b8f350`](https://github.com/tommycuong1904/lumenflow/commit/3b8f350)                                                                          |
| **Transaction Recovery & Safety**  | Implemented submitted transaction hash recovery, Stellar Expert links, duplicate-signing guidance, and nullable hash guards.                                        | [`09b0fd4`](https://github.com/tommycuong1904/lumenflow/commit/09b0fd4), [`d68a93e`](https://github.com/tommycuong1904/lumenflow/commit/d68a93e) |
| **Navigation & Feedback UX**       | Streamlined top navigation and placed a persistent, compact Feedback action in the main header.                                                                     | [`ad2b198`](https://github.com/tommycuong1904/lumenflow/commit/ad2b198)                                                                          |
| **Invoice Filtering**              | Updated `My Invoices` page to filter records where the connected address acts as Creator, Payer, or Recipient.                                                      | [`132d6b5`](https://github.com/tommycuong1904/lumenflow/commit/132d6b5)                                                                          |
| **Escrow Activity Log**            | Isolated wallet-specific escrow activity while maintaining a clean read-only state when disconnected.                                                               | [`b91d702`](https://github.com/tommycuong1904/lumenflow/commit/b91d702)                                                                          |
| **Participant Identity**           | Hydrated event data to display formatted, copyable wallet addresses for all invoice counter-parties.                                                                | [`5848afd`](https://github.com/tommycuong1904/lumenflow/commit/5848afd)                                                                          |
| **Wallet Resilience**              | Improved wallet session restoration and error handling without reopening the wallet picker after refresh.                                                           | [`803bc30`](https://github.com/tommycuong1904/lumenflow/commit/803bc30)                                                                          |
| **Delivery Pipeline**              | Added CI-gated frontend deployment through Vercel Deploy Hook and a protected manual Soroban contract deployment workflow.                                          | [`47a18da`](https://github.com/tommycuong1904/lumenflow/commit/47a18da)                                                                          |
| **Responsive Product UI**          | Added mobile screenshots, improved anchor navigation, and refined post-transaction status behavior.                                                                 | [`fa5bdc2`](https://github.com/tommycuong1904/lumenflow/commit/fa5bdc2), [`ec872c8`](https://github.com/tommycuong1904/lumenflow/commit/ec872c8) |
| **Recipient Trustline Onboarding** | Added recipient trustline checks during invoice creation, a dedicated `/setup/usdc` page, self-service signed trustline setup, and compact 12px condition warnings. | [`b5f626f`](https://github.com/tommycuong1904/lumenflow/commit/b5f626f)                                                                          |

---

## 🔗 On-Chain Verified Transactions

All smart contract interactions have been deployed and verified on Stellar Testnet:

- **Contract Address:** `CBFCCX4LF3ZDA5VSKOY7PLFRQVOJJVSHZYOVCTWAMOLK3HLTJSRS7RIO`
- **USDC Token Address:** `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`

| Transaction Type    | Hash & Stellar Expert Link                                                                                                         |
| :------------------ | :--------------------------------------------------------------------------------------------------------------------------------- |
| **Deployment TX**   | [`67b289c7…e6493e`](https://stellar.expert/explorer/testnet/tx/67b289c7c7e55ffd0830231b38673b5c0575ce64252549de2844439ce6493e)     |
| **Create Invoice**  | [`aa6d4470…cc030ca5`](https://stellar.expert/explorer/testnet/tx/aa6d44706dd883b93a559c90b572e4b2e8e50b111f6b862b18481ac3cc030ca5) |
| **Fund Invoice**    | [`9f79f5a0…eb74fde1`](https://stellar.expert/explorer/testnet/tx/9f79f5a05ff138c6a2115bf9038cdc87f0597b8a393fd3b2234e634feb74fde1) |
| **Release & Split** | [`80fa0a5f…8b0c4ea6`](https://stellar.expert/explorer/testnet/tx/80fa0a5f4865cbde73f88f9d33422ea69f6829e87964618bab1031d08b0c4ea6) |

---

## 📈 Future Roadmap

- **Phase 1 (Multi-Asset & Path Payments):** Support XLM, EURC, and automated path payments.
- **Phase 2 (Milestone-based Escrow):** Trousers-style milestone releases with dispute resolution hooks.
- **Phase 3 (Mainnet & Fiat Off-Ramp):** Mainnet deployment with direct MoneyGram / Anchor fiat off-ramp integration.

---

## ⚙️ Local Development Setup

### Prerequisites

- **Node.js:** v20.x or higher
- **Rust Toolchain:** `stable` with `wasm32v1-none` target
- **Browser Extension:** Stellar Freighter Wallet (set to Testnet)

### Installation

1. **Clone the repository:**

   ```bash
   git clone https://github.com/tommycuong1904/lumenflow.git
   cd lumenflow
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Configure environment variables:**

   ```bash
   cp .env.example .env.local
   ```

4. **Run local development server:**

   ```bash
   npm run dev
   ```

5. **Build & Test:**
   ```bash
   npm run lint
   npm run test:all
   npm run build
   ```

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
