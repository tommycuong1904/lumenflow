"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, CheckCircle2, Circle, Copy, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useLumenFlowWallet } from "@/components/LumenFlowShell";
import type { InvoiceRecord } from "@/lib/stellar/contract";
import { createFundInvoiceTransactionXdr, createReleaseInvoiceTransactionXdr, getInvoiceRecord, submitSignedContractTransaction, waitForSorobanTransaction } from "@/lib/stellar/contract-rpc";
import { signWalletTransaction } from "@/lib/stellar/wallet";
import { trackProductEvent } from "@/lib/analytics";
import { truncateAddress } from "@/lib/utils/format";
import { createTestnetUsdcTrustlineTransactionXdr, hasTestnetUsdcTrustline, submitTransactionXdr } from "@/lib/stellar/horizon";

const transactionRecoveryKey = (invoiceId: string) => `lumenflow_invoice_transaction_${invoiceId}`;
type RecipientTrustlineCheck = { address: string; ready: boolean };

export function InvoicePaymentPage({ invoiceId }: { invoiceId: string }) {
  const { wallet, connectWallet } = useLumenFlowWallet();
  const [invoice, setInvoice] = useState<InvoiceRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [lastTransactionHash, setLastTransactionHash] = useState<string | null>(null);
  const [trustlineChecks, setTrustlineChecks] = useState<RecipientTrustlineCheck[] | null>(null);
  const [trustlineLoading, setTrustlineLoading] = useState(false);

  const lifecycle = invoice ? [
    { label: "Invoice created", complete: true },
    { label: "USDC funded", complete: invoice.status === "funded" || invoice.status === "released" },
    { label: "Revenue released", complete: invoice.status === "released" },
  ] : [];

  const loadInvoice = useCallback(async () => {
    setLoading(true);
    try {
      setInvoice(await getInvoiceRecord(invoiceId));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load this invoice.");
    } finally {
      setLoading(false);
    }
  }, [invoiceId]);

  useEffect(() => { void loadInvoice(); }, [loadInvoice]);

  useEffect(() => {
    setLastTransactionHash(window.localStorage.getItem(transactionRecoveryKey(invoiceId)));
  }, [invoiceId]);

  useEffect(() => {
    let cancelled = false;
    if (!invoice || invoice.status !== "funded") {
      setTrustlineChecks(null);
      return () => { cancelled = true; };
    }

    setTrustlineLoading(true);
    void Promise.all(invoice.recipients.map(async ({ address }) => ({ address, ready: await hasTestnetUsdcTrustline(address) })))
      .then((checks) => { if (!cancelled) setTrustlineChecks(checks); })
      .catch(() => { if (!cancelled) setTrustlineChecks(invoice.recipients.map(({ address }) => ({ address, ready: false }))); })
      .finally(() => { if (!cancelled) setTrustlineLoading(false); });

    return () => { cancelled = true; };
  }, [invoice]);

  async function copyPaymentLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 1400);
    } catch {
      setMessage("Could not copy the payment link. Please copy the URL from your browser.");
    }
  }

  async function addTrustline() {
    if (!wallet.publicKey) return;
    setBusy(true);
    setMessage(null);
    try {
      const xdr = await createTestnetUsdcTrustlineTransactionXdr(wallet.publicKey);
      const signed = await signWalletTransaction(xdr, wallet.publicKey);
      if ("error" in signed) throw new Error(signed.error ?? "Wallet signing failed.");
      await submitTransactionXdr(signed.signedTxXdr);
      setMessage("USDC trustline submitted. Refresh the invoice after the transaction is confirmed.");
      setTrustlineChecks(null);
      await loadInvoice();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not add the Testnet USDC trustline.");
    } finally {
      setBusy(false);
    }
  }

  async function submitAction(action: "fund" | "release") {
    if (!wallet.publicKey || !invoice) return;
    if (wallet.publicKey !== invoice.payer) {
      setMessage(`Connect the designated payer wallet (${truncateAddress(invoice.payer)}) to ${action === "fund" ? "fund" : "release"} this invoice.`);
      return;
    }
    setBusy(true);
    setMessage(null);
    trackProductEvent(action === "fund" ? "payment_started" : "release_started");
    try {
      const xdr = action === "fund"
        ? await createFundInvoiceTransactionXdr(wallet.publicKey, invoice.id, invoice.totalAmount)
        : await createReleaseInvoiceTransactionXdr(wallet.publicKey, invoice.id);
      const signed = await signWalletTransaction(xdr, wallet.publicKey);
      if ("error" in signed) throw new Error(signed.error ?? "Wallet signing failed.");
      const submission = await submitSignedContractTransaction(signed.signedTxXdr);
      setLastTransactionHash(submission.hash);
      window.localStorage.setItem(transactionRecoveryKey(invoiceId), submission.hash);
      const result = await waitForSorobanTransaction(submission.hash);
      if (result.status !== "SUCCESS") throw new Error(`Invoice transaction failed with status ${result.status}.`);
      trackProductEvent(action === "fund" ? "payment_funded" : "invoice_released");
      setMessage(action === "fund" ? "Payment funded successfully." : "Payment released and split successfully.");
      await loadInvoice();
    } catch (error) {
      trackProductEvent("transaction_failed");
      const detail = error instanceof Error ? error.message : "Invoice transaction failed.";
      setMessage(`${detail} Refresh the invoice and check the saved transaction before trying again.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-8 lg:py-20">
      <Card className="rounded-3xl border border-border/80 bg-card/90 shadow-[var(--surface-shadow-card)]">
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle>Invoice #{invoiceId}</CardTitle>
              <CardDescription>Review the payment details and complete the USDC split flow on Stellar Testnet.</CardDescription>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Button type="button" variant="ghost" size="icon" onClick={() => void loadInvoice()} disabled={loading || busy} aria-label="Refresh invoice" title="Refresh invoice" className="h-9 w-9 rounded-xl">
                <RefreshCw className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
              </Button>
              <Button type="button" variant="ghost" size="icon" onClick={() => void copyPaymentLink()} aria-label="Copy payment link" title={linkCopied ? "Copied" : "Copy payment link"} className="h-9 w-9 rounded-xl">
                {linkCopied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {loading ? <p className="text-sm text-muted-foreground">Loading invoice...</p> : null}
          {!loading && !invoice ? <p className="text-sm text-destructive">Invoice not found.</p> : null}
          {invoice ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-border/70 p-4"><p className="text-xs text-muted-foreground">Amount</p><p className="mt-1 font-medium">{invoice.totalAmount} USDC</p></div>
                <div className="rounded-2xl border border-border/70 p-4"><p className="text-xs text-muted-foreground">Status</p><p className="mt-1 font-medium capitalize">{invoice.status}</p></div>
              </div>
              <div className="rounded-2xl border border-border/70 p-4"><p className="text-xs text-muted-foreground">Description</p><p className="mt-1 text-sm">{invoice.memo || "No description"}</p></div>
              <div className="rounded-2xl border border-border/70 bg-secondary/20 p-4"><p className="text-xs text-muted-foreground">Designated payer</p><p className="mt-1 break-all font-mono text-sm text-foreground">{invoice.payer}</p><p className="mt-2 text-xs leading-5 text-muted-foreground">Only this wallet can fund the invoice and confirm its release.</p></div>
              <div className="space-y-2 rounded-2xl border border-border/70 p-4"><p className="text-xs text-muted-foreground">Payment split</p>{invoice.recipients.map((recipient) => <div className="flex justify-between gap-3 text-sm" key={recipient.address}><span className="break-all font-mono text-xs sm:text-sm">{recipient.address}</span><span className="shrink-0">{(recipient.basisPoints / 100).toFixed(2)}% · {(Number(invoice.totalAmount) * recipient.basisPoints / 10000).toFixed(2)} USDC</span></div>)}</div>
              <div className="rounded-2xl border border-border/70 bg-secondary/10 p-4">
                <p className="text-xs text-muted-foreground">Invoice lifecycle</p>
                <ol className="mt-3 grid gap-3 sm:grid-cols-3">
                  {lifecycle.map((step, index) => (
                    <li key={step.label} className="flex items-center gap-2 text-sm">
                      {step.complete ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" /> : <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />}
                      <span className={step.complete ? "text-foreground" : "text-muted-foreground"}>{index + 1}. {step.label}</span>
                    </li>
                  ))}
                </ol>
              </div>
              {!wallet.connected ? <Button onClick={() => void connectWallet()} disabled={wallet.loading} className="w-full rounded-full">{wallet.loading ? "Connecting..." : "Connect wallet to continue"}</Button> : null}
              {wallet.connected && wallet.publicKey !== invoice.payer ? <p className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm leading-6 text-amber-200">Connected wallet {truncateAddress(wallet.publicKey ?? "")} cannot act on this invoice. Connect the designated payer wallet to continue.</p> : null}
              {wallet.connected && invoice.status === "created" ? <div className="space-y-3 rounded-2xl border border-primary/25 bg-primary/5 p-4"><div><p className="text-sm font-medium text-foreground">Step 2: fund this invoice</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Your wallet will sign one Testnet USDC transfer into the invoice contract. The funds stay escrowed until you confirm release.</p></div><Button onClick={() => void submitAction("fund")} disabled={busy || wallet.publicKey !== invoice.payer} className="w-full rounded-full">{busy ? "Submitting funding..." : `Fund ${invoice.totalAmount} USDC`}</Button></div> : null}
              {wallet.connected && invoice.status === "funded" ? <div className="space-y-3 rounded-2xl border border-primary/25 bg-primary/5 p-4"><div><p className="text-sm font-medium text-foreground">Step 3: confirm and release</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Confirm only after delivery is complete. One signed transaction releases the escrowed USDC to every recipient at the shown ratios.</p></div><Button onClick={() => void submitAction("release")} disabled={busy || wallet.publicKey !== invoice.payer || trustlineLoading || !trustlineChecks || trustlineChecks.some((check) => !check.ready)} className="w-full rounded-full">{busy ? "Submitting release..." : trustlineLoading ? "Checking recipients..." : "Confirm completion and release"}</Button></div> : null}
              {invoice.status === "funded" ? <div className="space-y-3 rounded-2xl border border-border/70 bg-secondary/10 p-4"><div><p className="text-sm font-medium text-foreground">Recipient USDC readiness</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Every recipient must have a Testnet USDC trustline before the contract can distribute the payment. A recipient does not need an existing USDC balance.</p></div>{trustlineLoading ? <p className="text-xs text-muted-foreground">Checking recipient trustlines...</p> : trustlineChecks?.some((check) => !check.ready) ? <><div className="space-y-2">{trustlineChecks.filter((check) => !check.ready).map((check) => <div key={check.address} className="flex flex-col gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 sm:flex-row sm:items-center sm:justify-between"><span className="break-all font-mono text-xs text-amber-100">{check.address}</span>{wallet.publicKey === check.address ? <Button type="button" size="sm" variant="outline" onClick={() => void addTrustline()} disabled={busy} className="shrink-0 rounded-full">{busy ? "Preparing..." : "Add USDC trustline"}</Button> : null}</div>)}</div><p className="text-xs leading-5 text-amber-200">Connect each missing recipient wallet and use Add USDC trustline, or add the asset manually in its supported wallet. Then refresh this page.</p></> : trustlineChecks ? <p className="text-xs text-emerald-300">All recipients have the required Testnet USDC trustline. Release is ready.</p> : null}</div> : null}
              {invoice.status === "released" ? <p className="rounded-2xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">This invoice has been released and split.</p> : null}
              <div className="rounded-2xl border border-border/70 bg-secondary/10 p-4">
                <p className="text-sm font-medium text-foreground">Transaction recovery</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">After approving a wallet signature, do not sign the same action again if the status is slow to update. Refresh this invoice first and check the saved Testnet transaction.</p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  {lastTransactionHash ? <a href={`https://stellar.expert/explorer/testnet/tx/${lastTransactionHash}`} target="_blank" rel="noreferrer" className="break-all text-xs font-medium text-primary underline-offset-4 hover:underline">View last submitted transaction</a> : <span className="text-xs text-muted-foreground">No transaction has been submitted from this browser yet.</span>}
                  <Button type="button" variant="outline" size="sm" onClick={() => void loadInvoice()} disabled={loading || busy} className="rounded-full">Check invoice status</Button>
                </div>
              </div>
            </>
          ) : null}
          {message ? <p role="alert" className="rounded-2xl border border-border/70 px-4 py-3 text-sm text-muted-foreground">{message}</p> : null}
        </CardContent>
      </Card>
    </main>
  );
}
