# LumenFlow — Programmable Payment Splits for Freelance Teams on Stellar

## 1. Problem Statement

Freelancers, small agencies, and remote work teams often receive international payments through multiple disconnected channels. After receiving the money, they must manually calculate and transfer each contributor’s share.

This process usually depends on spreadsheets and manual bank transfers, which creates several problems:

- Cross-border payments can be slow and difficult to reconcile.
- Fees and exchange rates may not be transparent.
- Manual revenue splitting can result in calculation and payment errors.
- Clients may be uncomfortable paying before the work is completed.
- Freelancers may worry about not being paid after delivering the work.

For example, a small agency in Vietnam may receive a $1,000 payment from an international client. The agency needs to distribute $800 to a freelancer, retain $150 as a service fee, and allocate $50 to another account. Today, this process is often handled manually and does not provide a transparent escrow workflow for both parties.

LumenFlow addresses this problem by allowing users to create an invoice, hold the payment in escrow, and automatically distribute the funds to multiple recipients after the client confirms that the work has been completed.

## 2. Why Stellar?

Stellar is a strong fit for this use case because:

- Stellar is designed for cross-border payments and fast, low-cost value transfer.
- Stablecoins and other digital assets on Stellar can reduce users’ exposure to XLM price volatility.
- Soroban smart contracts can program escrow rules, release conditions, and payment splits.
- On-chain transactions and escrow states can be independently verified, improving transparency between clients, agencies, and freelancers.
- Stellar’s Anchor ecosystem and standards such as SEP-24 can support fiat-to-Stellar and Stellar-to-fiat conversion in a later phase. Anchors connect blockchain assets with traditional banking and local payment rails. [Stellar Anchor Basics](https://stellar.org/learn/anchor-basics)

For the MVP, LumenFlow will focus on asset-based payments on Stellar Testnet. Real on-ramp and off-ramp integrations will be added after the core product workflow has been validated.

## 3. Target Users

The initial target users are:

- Freelancers who receive payments from international clients.
- Small agencies that need to distribute payments to freelancers or contractors.
- Freelancer teams working together on a single project.
- Small marketplaces that need to distribute revenue to sellers.

The initial validation market will focus on agencies and freelancer teams in Southeast Asia, especially groups that regularly receive international payments and currently manage revenue sharing manually.

The agency, marketplace, or invoice creator would be the primary paying customer. LumenFlow plans to charge a small fee on successfully settled invoices, while any fiat conversion fees would be charged by the relevant Anchor or payment provider.

## 4. Technical Architecture

### Frontend

The frontend will be built with Next.js and TypeScript and will include:

- Stellar wallet connection, with Freighter as the primary wallet.
- Invoice and payment-link creation.
- Recipient lists with predefined percentages or amounts.
- Invoice and escrow status tracking.
- A client confirmation flow.
- Transaction hashes and on-chain event history.

### Soroban Smart Contract

The Rust-based Soroban smart contract will manage:

- Invoice creation.
- Payer, recipient list, amounts, and expiration data.
- Payment custody and invoice state transitions.
- Payment release after client confirmation.
- Distribution of funds to multiple recipients.
- Events for `created`, `funded`, and `released` states.

The MVP will accept one predefined stablecoin on Stellar Testnet. This keeps the initial implementation focused and avoids making currency conversion a dependency of the core escrow flow.

### Data Flow

```text
Agency creates an invoice
        ↓
LumenFlow generates a payment link
        ↓
Client connects a wallet and pays
        ↓
The smart contract locks the funds
        ↓
Client confirms that the work is complete
        ↓
The smart contract distributes funds to recipients
        ↓
The frontend displays the status and transaction proof
```

Fiat conversion will be treated as a separate integration layer in a later phase through an Anchor and SEP-24, rather than as a requirement for the MVP.

## 5. Complexity Evaluation

The main technical challenges include:

- Designing a state machine that prevents an invoice from being released more than once.
- Ensuring that only authorized parties can confirm and release an invoice.
- Distributing funds accurately among multiple recipients, including handling rounding and small remainders.
- Ensuring that the contract only releases funds from a valid invoice state.
- Managing permissions between the payer, client, agency, and recipients.
- Displaying accurate on-chain transaction states in the frontend.
- Handling rejected, expired, or unconfirmed transactions.
- Designing the contract so it can later support timeouts, disputes, and additional payment rails.

Features such as arbitration, delivery oracles, and automatic timeout execution will not be part of the MVP because they require additional verification mechanisms and external actors.

## 6. Roadmap

### MVP — 2 to 3 weeks

- Build a Soroban contract for invoices and escrow.
- Support one stablecoin on Stellar Testnet.
- Distribute one payment among up to three recipients.
- Generate a payment link containing an invoice ID.
- Add a client confirmation flow.
- Display state history and transaction proof.
- Add unit tests for the complete flow:

```text
Create invoice → Fund invoice → Confirm completion → Release split
```

### User Acquisition and Validation — 3 to 4 weeks

- Invite 3–5 freelancers or small agencies to test the product on Testnet.
- Measure invoice creation time, payment completion rate, and payment-splitting errors.
- Interview users about pricing, trust, and payment-link requirements.
- Publish a product demo and documentation in the Stellar community.
- Select one specific initial market before expanding to additional regions.

### Mainnet Vision — 1 to 3 months after the MVP

- Deploy the tested contract to Stellar Mainnet.
- Add timeout-based release and a controlled dispute mechanism.
- Integrate one real Anchor for fiat deposits and withdrawals.
- Support additional stablecoins or payment assets.
- Add agency dashboards and reconciliation tools.
- Define KYC/AML, service-fee, and local regulatory requirements for each target market.

The long-term vision for LumenFlow is to become a programmable payment layer for international agencies and freelancer teams: a platform where one payment can be held securely, verified transparently, and distributed automatically on Stellar.
