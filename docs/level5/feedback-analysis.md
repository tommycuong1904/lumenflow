# Feedback analysis protocol

Analyze the first 10–15 valid responses before inviting the remaining participants. This gives LumenFlow time to ship an evidence-based iteration during the Level 5 period.

## Validate a response

A response is valid when it has:

- a unique Stellar Testnet public address;
- at least one transaction hash or Stellar Expert link that can be checked;
- all three ratings;
- written feedback; and
- no duplicated participant, wallet, or transaction proof.

Flag invalid or duplicate entries in the private sheet. Do not count them toward the 50-user requirement.

## Metrics

Calculate these values from valid responses:

| Metric | Calculation |
| --- | --- |
| Users onboarded | Count of unique verified wallet addresses |
| Active users | Unique wallets with a verified Testnet transaction |
| Invoice completion rate | Users who created, funded, or released an invoice ÷ onboarded users |
| Mean onboarding rating | Average of onboarding ratings |
| Mean clarity rating | Average of invoice-flow ratings |
| Mean return intent | Average of return-intent ratings |
| Top friction theme | Most frequent tagged issue from written feedback |

## Tagging written feedback

Apply one or more of these tags to every written response:

- `wallet-connect`
- `testnet-funding`
- `usdc-trustline`
- `invoice-creation`
- `payment-link`
- `funding`
- `release-split`
- `transaction-status`
- `mobile-layout`
- `performance`
- `unclear-copy`
- `other`

## Prioritization

Score each candidate improvement from 1–5 for reach, severity, and implementation confidence.

`priority score = reach + severity + confidence`

Ship the highest-scoring improvement that is feasible within the Level 5 timeline. Record the original feedback theme, decision date, implementation, validation, and commit link in `improvement-log.md` and README.

## Public reporting

Publish only aggregate metrics, anonymized participant IDs, shortened addresses, transaction links, and feedback excerpts with consent. Keep raw names and emails in the private response sheet.
