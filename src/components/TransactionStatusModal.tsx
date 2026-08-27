"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { QrCode } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { TxState } from "@/lib/stellar/types";
import { cn } from "@/lib/utils";

type Props = { tx: TxState; open: boolean; onOpenChange: (open: boolean) => void; onCheckStatus?: (hash: string) => Promise<void> };
const labels: Record<TxState["status"], string> = { idle: "Ready", validating: "Preparing transaction", signing: "Awaiting wallet signature", submitting: "Confirming on Stellar", pending: "Confirmation pending", success: "Transaction confirmed", error: "Transaction failed" };
const steps: TxState["status"][] = ["validating", "signing", "submitting", "success"];

function explorer(hash: string | null) { return hash ? `https://stellar.expert/explorer/testnet/tx/${hash}` : "#"; }

export function TransactionStatusModal({ tx, open, onOpenChange, onCheckStatus }: Props) {
  const [qrOpen, setQrOpen] = useState(false);
  const busy = ["validating", "signing", "submitting"].includes(tx.status);
  const [notificationVisible, setNotificationVisible] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && !busy) onOpenChange(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onOpenChange, open]);

  useEffect(() => {
    if (tx.status === "idle") {
      setNotificationVisible(false);
      return;
    }

    setNotificationVisible(true);
    if (open || busy || (tx.status !== "success" && tx.status !== "error")) return;

    const timeout = window.setTimeout(() => setNotificationVisible(false), tx.status === "success" ? 6000 : 10000);
    return () => window.clearTimeout(timeout);
  }, [busy, open, tx.status]);

  return <>
    {notificationVisible && tx.status !== "idle" && !open ? <button type="button" onClick={() => onOpenChange(true)} className={cn("fixed right-4 bottom-4 z-40 flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-full border px-4 py-3 text-left text-sm shadow-2xl backdrop-blur-xl", tx.status === "success" ? "border-emerald-400/30 bg-emerald-950/90 text-emerald-100" : tx.status === "error" ? "border-rose-400/30 bg-rose-950/90 text-rose-100" : "border-primary/30 bg-slate-950/90 text-white")}>
      <span className={tx.status === "success" ? "text-emerald-400" : tx.status === "error" ? "text-rose-400" : "inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-primary"}>{tx.status === "success" ? "✓" : tx.status === "error" ? "!" : ""}</span><span className="truncate">{labels[tx.status]}</span><span className="text-xs opacity-70">View details</span>
    </button> : null}
    {open ? <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/65 p-4 backdrop-blur-sm sm:items-center" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onOpenChange(false); }}>
      <Card className="max-h-[calc(100vh-2rem)] w-full max-w-xl overflow-y-auto rounded-[28px] border-border/80 bg-card shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="transaction-status-title">
        <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border/60 px-6 py-5 sm:px-7"><div className="space-y-2"><Badge variant="outline" className="border-primary/20 bg-primary/8 text-primary">Transaction status</Badge><CardTitle id="transaction-status-title" className="text-2xl">{labels[tx.status]}</CardTitle></div><Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)} disabled={busy} aria-label="Close transaction status" className="rounded-full text-xl text-muted-foreground">×</Button></CardHeader>
        <CardContent className="space-y-5 px-6 py-6 sm:px-7">
          {busy ? <div className="grid gap-3 sm:grid-cols-4">{steps.map((step, index) => { const current = steps.indexOf(tx.status); const complete = index < current; return <div className="flex items-center gap-2 sm:block" key={step}><div className={cn("flex h-8 w-8 items-center justify-center rounded-full border text-xs", complete && "border-emerald-400/40 bg-emerald-400/15 text-emerald-300", step === tx.status && "border-primary bg-primary/15 text-primary", !complete && step !== tx.status && "border-border text-muted-foreground")}>{complete ? "✓" : index + 1}</div><p className="mt-1 text-xs text-muted-foreground">{labels[step]}</p></div>; })}</div> : null}
          <div className={cn("rounded-2xl border px-4 py-4", tx.status === "success" ? "border-emerald-500/25 bg-emerald-500/10" : tx.status === "error" ? "border-rose-500/25 bg-rose-500/10" : tx.status === "pending" ? "border-amber-500/25 bg-amber-500/10" : "border-border/70 bg-secondary/25")}><p className="break-words text-sm leading-6">{tx.message ?? "No transaction submitted yet."}</p></div>
          {tx.status === "pending" && tx.hash && onCheckStatus ? <Button type="button" variant="outline" onClick={() => void onCheckStatus(tx.hash!)} className="w-full rounded-full border-amber-500/30 text-amber-200 hover:bg-amber-500/10">Check status again</Button> : null}
          {tx.hash ? <div className="space-y-4 rounded-2xl border border-border/70 bg-background/40 p-4 sm:p-5"><div className="grid gap-3 sm:grid-cols-2">{tx.amount ? <div><p className="text-[11px] uppercase tracking-wider text-muted-foreground">Amount</p><p className="mt-1 font-medium">{tx.amount} {tx.mode === "escrow" ? "USDC" : "XLM"}</p></div> : null}{tx.mode ? <div><p className="text-[11px] uppercase tracking-wider text-muted-foreground">Flow</p><p className="mt-1 font-medium">{tx.mode === "escrow" ? "Invoice / Escrow" : tx.mode === "contract" ? "Contract payment" : "Native transfer"}</p></div> : null}</div>{tx.onchainRecordId ? <div><p className="text-[11px] uppercase tracking-wider text-muted-foreground">Record ID</p><p className="mt-1 break-all text-sm font-medium">{tx.onchainRecordId}</p>{tx.mode === "escrow" ? <a href={`/pay/invoice/${tx.onchainRecordId}`} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-medium text-primary underline-offset-4 hover:underline">Open payment link</a> : null}</div> : null}<div><p className="text-[11px] uppercase tracking-wider text-muted-foreground">Transaction hash</p><p className="mt-1 break-all text-sm font-medium">{tx.hash}</p></div><div className="flex flex-col gap-3 border-t border-border/50 pt-4 sm:flex-row"><a href={explorer(tx.hash)} target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-full rounded-full sm:w-auto")}>View on Stellar Expert</a><Button type="button" variant="ghost" size="sm" onClick={() => void navigator.clipboard?.writeText(tx.hash ?? "")} className="w-full rounded-full sm:w-auto">Copy hash</Button><Button type="button" variant="ghost" size="sm" onClick={() => setQrOpen(true)} className="w-full rounded-full sm:w-auto"><QrCode className="h-4 w-4"/></Button></div></div> : null}
          {!busy ? <div className="flex justify-end"><Button type="button" onClick={() => onOpenChange(false)} className="w-full rounded-full sm:w-auto">Close</Button></div> : null}
        {qrOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm" role="dialog" aria-modal="true">
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-sm w-full">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-medium text-gray-900 dark:text-gray-100">Scan QR Code</h2>
                <Button type="button" variant="ghost" size="sm" onClick={() => setQrOpen(false)} aria-label="Close QR modal" className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">×</Button>
              </div>
                 {tx.hash ? (
                    <div className="mx-auto w-fit rounded-xl bg-white p-3">
                      <QRCodeSVG value={tx.hash} size={200} level="M" />
                    </div>
                 ) : null}
            </div>
          </div>
        )}
        </CardContent>
      </Card>
    </div> : null}
  </>;
}
