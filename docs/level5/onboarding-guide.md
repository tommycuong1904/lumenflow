# LumenFlow Testnet onboarding guide

Use this guide when inviting a participant to test LumenFlow. It is intentionally written for a non-technical user and should take about 10–15 minutes.

## Before you start

- Use a desktop browser with the Freighter wallet extension installed.
- Switch Freighter to **Stellar Testnet**.
- Testnet tokens have no monetary value. Do not use a real wallet or real funds.
- Keep the browser tab open while Freighter asks you to approve a transaction.

## 1. Fund the Testnet wallet

1. Open Freighter and copy the public wallet address.
2. Fund the address with Testnet XLM through Stellar Friendbot: `https://friendbot.stellar.org/`.
3. Return to LumenFlow and connect the wallet from the header.
4. Open the wallet panel and press refresh. A positive XLM balance means the wallet is ready.

## 2. Prepare Testnet USDC

1. Create a trustline for Testnet USDC in the wallet or through the project’s supported Testnet setup flow.
2. Request Testnet USDC from the approved faucet.
3. Return to LumenFlow and refresh the wallet panel until the USDC balance appears.

If the balance remains unavailable, capture a screenshot and include it in the feedback form instead of retrying many times.

## 3. Complete an invoice flow

Choose the role assigned in the invitation.

### Creator

1. Open **Create invoice**.
2. Enter a payer address, a small USDC amount, and one to three recipient addresses.
3. Confirm that the recipient percentages total 100%.
4. Create the invoice and copy the payment link.
5. Send the payment link to the assigned payer.

### Payer

1. Open the payment link received from the creator.
2. Confirm that the payer wallet shown is your wallet and that the invoice amount is correct.
3. Select **Fund invoice** and approve the Freighter transaction.
4. Save the resulting transaction hash or Stellar Expert link.

### Creator after funding

1. Return to the invoice detail page.
2. Confirm the invoice is funded.
3. Select the release action and approve it in Freighter.
4. Confirm that the invoice is marked released and recipients received their designated split.

## 4. Submit feedback

Submit the Google Form link provided in the invitation. Include:

- your public wallet address;
- the transaction hash(es) you completed;
- your rating and written feedback;
- screenshots only when an error or unclear step occurred.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Wallet does not connect | Freighter is installed, unlocked, and on Testnet. Refresh the page once. |
| XLM balance is zero | Fund the public address through Friendbot, then refresh the wallet panel. |
| USDC cannot fund an invoice | Ensure the wallet has a Testnet USDC trustline and a positive faucet balance. |
| Transaction fails | Copy the complete error and transaction hash if one is shown; do not share a seed phrase. |
| Wrong wallet is selected | Disconnect from the wallet panel, switch accounts in Freighter, then reconnect. |

Never share a secret key, recovery phrase, or private wallet export with LumenFlow or the feedback form.
