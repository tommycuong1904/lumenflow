"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Copy, ExternalLink, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { InvoiceRecord } from "@/lib/stellar/contract";
import { getInvoiceCount, getInvoiceRecord } from "@/lib/stellar/contract-rpc";
import { getInvoiceConfig } from "@/lib/stellar/contract";
import { useLumenFlowWallet } from "@/components/LumenFlowShell";

const PAGE_SIZE = 5;

export function InvoiceActivity({ refreshTrigger = 0 }: { refreshTrigger?: number }) {
  const { wallet } = useLumenFlowWallet();
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const configured = getInvoiceConfig().ready;

  const loadInvoices = useCallback(async () => {
    if (!wallet.publicKey) {
      setInvoices([]);
      setLoading(false);
      return;
    }
    if (!configured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const count = await getInvoiceCount();
      const ids = Array.from({ length: Math.min(count ?? 0, 20) }, (_, index) => String((count ?? 0) - index)).filter((id) => Number(id) > 0);
      const results = await Promise.all(ids.map((id) => getInvoiceRecord(id)));
      const connectedAddress = wallet.publicKey;
      setInvoices(results.filter((invoice): invoice is InvoiceRecord => invoice !== null && (
        invoice.creator === connectedAddress ||
        invoice.payer === connectedAddress ||
        invoice.recipients.some((recipient) => recipient.address === connectedAddress)
      )));
      setError(null);
    } catch {
      setError("Could not load invoice activity from Stellar Testnet.");
    } finally {
      setLoading(false);
    }
  }, [configured, wallet.publicKey]);

  useEffect(() => { void loadInvoices(); }, [loadInvoices, refreshTrigger]);

  async function copyLink(invoiceId: string) {
    await navigator.clipboard.writeText(`${window.location.origin}/pay/invoice/${invoiceId}`);
    setCopiedId(invoiceId);
    window.setTimeout(() => setCopiedId(null), 1400);
  }

  const pageCount = Math.max(1, Math.ceil(invoices.length / PAGE_SIZE));
  const activePage = Math.min(page, pageCount);
  const visible = invoices.slice((activePage - 1) * PAGE_SIZE, activePage * PAGE_SIZE);

  return (
    <Card id="invoice-activity-section" className="order-3 mt-8 scroll-mt-20 rounded-3xl border border-border/80 bg-card/90 shadow-[var(--surface-shadow-card)] backdrop-blur-sm">
      <CardHeader className="flex flex-row items-start justify-between gap-4 px-6 pt-6 sm:px-7">
        <div><CardTitle className="text-2xl">My invoices</CardTitle><CardDescription className="mt-1 leading-6">Track invoice status and share payment links from the deployed contract.</CardDescription></div>
        <Button type="button" variant="outline" size="icon" onClick={() => void loadInvoices()} disabled={loading} aria-label="Refresh invoices" title="Refresh invoices" className="h-9 w-9 shrink-0 rounded-xl"><RefreshCw className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} /></Button>
      </CardHeader>
      <CardContent className="space-y-3 px-6 pb-6 sm:px-7">
        {!configured ? <p className="rounded-2xl border border-border/70 bg-secondary/25 px-4 py-4 text-sm text-muted-foreground">Invoice contract is not configured.</p> : null}
        {loading ? <p className="rounded-2xl border border-border/70 bg-secondary/25 px-4 py-4 text-sm text-muted-foreground">Loading invoice activity...</p> : null}
        {error ? <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-4 text-sm text-destructive">{error}</p> : null}
        {!loading && !error && !wallet.publicKey ? (
          <div className="rounded-2xl border border-dashed border-border/70 px-4 py-5 text-center">
            <div className="flex items-center justify-center gap-2"><Badge variant="outline">Demo invoice</Badge><span className="text-sm font-medium text-foreground">Invoice #demo</span></div>
            <p className="mt-2 text-sm text-muted-foreground">100 USDC · 2 recipients · Connect your wallet to view your invoices.</p>
          </div>
        ) : null}
        {!loading && !error && wallet.publicKey && configured && invoices.length === 0 ? <p className="rounded-2xl border border-dashed border-border/70 px-4 py-6 text-center text-sm text-muted-foreground">No invoices associated with this wallet yet.</p> : null}
        {!loading && !error ? visible.map((invoice) => (
          <div key={invoice.id} className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-secondary/20 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-1"><div className="flex flex-wrap items-center gap-2"><span className="font-medium text-foreground">Invoice #{invoice.id}</span><Badge variant="outline" className="capitalize">{invoice.status}</Badge></div><p className="text-sm text-muted-foreground">{invoice.totalAmount} USDC · {invoice.recipients.length} recipient{invoice.recipients.length === 1 ? "" : "s"}</p><p className="truncate text-xs text-muted-foreground">{invoice.memo || "No description"}</p></div>
            <div className="flex shrink-0 items-center gap-2"><Button type="button" variant="outline" size="sm" onClick={() => void copyLink(invoice.id)} className="rounded-full">{copiedId === invoice.id ? <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-400" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />} {copiedId === invoice.id ? "Copied" : "Copy link"}</Button><a href={`/pay/invoice/${invoice.id}`} target="_blank" rel="noreferrer" className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-secondary hover:text-foreground" aria-label={`Open invoice ${invoice.id}`}><ExternalLink className="h-3.5 w-3.5" /></a></div>
          </div>
        )) : null}
        {pageCount > 1 ? <div className="flex items-center justify-between border-t border-border/60 pt-4 text-xs text-muted-foreground"><span>Page {activePage} of {pageCount}</span><div className="flex gap-2"><Button type="button" variant="outline" size="sm" disabled={activePage === 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="h-8 rounded-full">Previous</Button><Button type="button" variant="outline" size="sm" disabled={activePage === pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))} className="h-8 rounded-full">Next</Button></div></div> : null}
      </CardContent>
    </Card>
  );
}
