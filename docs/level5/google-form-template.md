# Google Form template — LumenFlow Level 5

Create the form in the project owner’s Google account. Do not collect seed phrases, private keys, or any unnecessary financial information.

## Form settings

- Title: `LumenFlow Stellar Testnet — User Feedback`
- Description: `LumenFlow is a Stellar Testnet prototype. Testnet assets have no value. Your name, email, and public wallet address are collected only for Level 5 validation and support follow-up. Never submit a secret key or recovery phrase.`
- Do not require Google sign-in if external Stellar community users need access.
- Enable one response per participant only if that does not require sign-in.
- Link responses to a private Google Sheet owned by the project owner.

## Required questions

1. **Full name** — Short answer — Required
2. **Email address** — Short answer with email validation — Required
3. **Stellar Testnet public wallet address** — Short answer — Required
   - Help text: `Starts with G. Do not enter a secret key or recovery phrase.`
4. **Your role** — Multiple choice — Required
   - Freelancer
   - Agency or studio
   - Marketplace builder
   - Stellar community tester
   - Other
5. **Which flow did you complete?** — Checkboxes — Required
   - Connected wallet and checked balance
   - Created an invoice
   - Funded an invoice
   - Released an invoice
   - Sent XLM
6. **Testnet transaction hash or Stellar Expert link** — Paragraph — Required
7. **How easy was the onboarding?** — Linear scale 1–5 — Required
   - 1: Very difficult
   - 5: Very easy
8. **How clear was the invoice and split-payment flow?** — Linear scale 1–5 — Required
9. **How likely are you to use LumenFlow for a future Testnet payment workflow?** — Linear scale 1–5 — Required
10. **What worked well?** — Paragraph — Required
11. **What was confusing, slow, or broken?** — Paragraph — Required
12. **What one improvement would have the most impact?** — Paragraph — Required
13. **May we use an anonymized version of your feedback and transaction proof in the public project submission?** — Multiple choice — Required
   - Yes
   - No
14. **May we contact you for follow-up testing?** — Multiple choice — Required
   - Yes
   - No

## Publishing checklist

- [ ] Test the form using a non-owner browser session.
- [ ] Verify email validation and required fields.
- [ ] Verify the wallet-address help text is visible.
- [ ] Verify the destination Google Sheet receives all answers.
- [ ] Copy the public form URL into `NEXT_PUBLIC_LEVEL5_FEEDBACK_FORM_URL` in Vercel and local `.env.local`.
- [ ] Add the same public form URL to the Level 5 table in `README.md`.
- [ ] Keep the raw response sheet private; create a reviewer-safe export before linking it publicly.
