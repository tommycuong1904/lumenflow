"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Copy, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useLumenFlowWallet } from "@/components/LumenFlowShell";
import type { InvoiceRecord } from "@/lib/stellar/contract";
import { createFundInvoiceTransactionXdr, createReleaseInvoiceTransactionXdr, getInvoiceRecord, submitSignedContractTransaction, waitForSorobanTransaction } from "@/lib/stellar/contract-rpc";
import { signWalletTransaction } from "@/lib/stellar/wallet";
import { trackProductEvent } from "@/lib/analytics";
import { truncateAddress } from "@/lib/utils/format";

export function InvoicePaymentPage({ invoiceId }: { invoiceId: string }) {
  const { wallet, connectWallet } = useLumenFlowWallet();
  const [invoice, setInvoice] = useState<InvoiceRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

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

  async function copyPaymentLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 1400);
    } catch {
      setMessage("Could not copy the payment link. Please copy the URL from your browser.");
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
      const result = await waitForSorobanTransaction(submission.hash);
      if (result.status !== "SUCCESS") throw new Error(`Invoice transaction failed with status ${result.status}.`);
      trackProductEvent(action === "fund" ? "payment_funded" : "invoice_released");
      setMessage(action === "fund" ? "Payment funded successfully." : "Payment released and split successfully.");
      await loadInvoice();
    } catch (error) {
      trackProductEvent("transaction_failed");
      setMessage(error instanceof Error ? error.message : "Invoice transaction failed.");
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
              {!wallet.connected ? <Button onClick={() => void connectWallet()} disabled={wallet.loading} className="w-full rounded-full">{wallet.loading ? "Connecting..." : "Connect wallet to continue"}</Button> : null}
              {wallet.connected && wallet.publicKey !== invoice.payer ? <p className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm leading-6 text-amber-200">Connected wallet {truncateAddress(wallet.publicKey ?? "")} cannot act on this invoice. Connect the designated payer wallet to continue.</p> : null}
              {wallet.connected && invoice.status === "created" ? <Button onClick={() => void submitAction("fund")} disabled={busy || wallet.publicKey !== invoice.payer} className="w-full rounded-full">{busy ? "Processing..." : `Fund ${invoice.totalAmount} USDC`}</Button> : null}
              {wallet.connected && invoice.status === "funded" ? <Button onClick={() => void submitAction("release")} disabled={busy || wallet.publicKey !== invoice.payer} className="w-full rounded-full">{busy ? "Processing..." : "Confirm completion and release"}</Button> : null}
              {invoice.status === "released" ? <p className="rounded-2xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">This invoice has been released and split.</p> : null}
            </>
          ) : null}
          {message ? <p role="alert" className="rounded-2xl border border-border/70 px-4 py-3 text-sm text-muted-foreground">{message}</p> : null}
        </CardContent>
      </Card>
    </main>
  );
}
