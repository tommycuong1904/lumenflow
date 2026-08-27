"use client";

import { useState } from "react";
import { CheckCircle2, CircleAlert, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CreateInvoiceInput, InvoiceRecipient } from "@/lib/stellar/contract";
import { trackProductEvent } from "@/lib/analytics";
import { hasTestnetUsdcTrustline } from "@/lib/stellar/horizon";
import { isValidPublicKey } from "@/lib/stellar/validation";

type InvoiceBuilderProps = {
  creatorAddress: string | null;
  tokenConfigured: boolean;
  busy: boolean;
  onCreate: (input: CreateInvoiceInput) => Promise<void>;
};

const emptyRecipient = (): InvoiceRecipient => ({ address: "", basisPoints: 0 });
type TrustlineState = "checking" | "ready" | "missing" | "unknown";

export function InvoiceBuilder({ creatorAddress, tokenConfigured, busy, onCreate }: InvoiceBuilderProps) {
  const [payer, setPayer] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [recipients, setRecipients] = useState<InvoiceRecipient[]>([emptyRecipient(), emptyRecipient()]);
  const [error, setError] = useState<string | null>(null);
  const [splitTouched, setSplitTouched] = useState(false);
  const [trustlineState, setTrustlineState] = useState<Record<number, TrustlineState>>({});
  const totalBasisPoints = recipients.reduce((sum, recipient) => sum + Number(recipient.basisPoints || 0), 0);
  const payerMatchesWallet = Boolean(creatorAddress && payer.trim() === creatorAddress);
  const splitInvalid = splitTouched && totalBasisPoints > 0 && totalBasisPoints !== 10_000;

  function updateRecipient(index: number, patch: Partial<InvoiceRecipient>) {
    if (patch.address !== undefined) setTrustlineState((current) => { const next = { ...current }; delete next[index]; return next; });
    setRecipients((current) => current.map((recipient, recipientIndex) => recipientIndex === index ? { ...recipient, ...patch } : recipient));
  }

  async function checkRecipientTrustline(index: number, address: string) {
    const normalizedAddress = address.trim();
    if (!isValidPublicKey(normalizedAddress)) return;
    setTrustlineState((current) => ({ ...current, [index]: "checking" }));
    try {
      const ready = await hasTestnetUsdcTrustline(normalizedAddress);
      setTrustlineState((current) => ({ ...current, [index]: ready ? "ready" : "missing" }));
    } catch {
      setTrustlineState((current) => ({ ...current, [index]: "unknown" }));
    }
  }

  async function submit() {
    setError(null);
    if (!creatorAddress) return setError("Connect the agency wallet before creating an invoice.");
    if (!tokenConfigured) return setError("The Testnet payment token is not configured.");
    if (!payer.trim() || !totalAmount.trim()) return setError("Enter the client address and invoice amount.");
    if (recipients.some((recipient) => !recipient.address.trim() || recipient.basisPoints <= 0)) return setError("Enter a valid address and share for every recipient.");
    if (totalBasisPoints !== 10_000) return setError("Recipient shares must total exactly 100%.");

    trackProductEvent("invoice_create_started");
    await onCreate({ payer: payer.trim(), totalAmount: totalAmount.trim(), recipients, memo: memo.trim() });
  }

  return (
    <Card className="rounded-3xl border border-border/80 bg-card/90 shadow-[var(--surface-shadow-card)] backdrop-blur-sm">
      <CardHeader className="px-6 pt-6 pb-0 sm:px-7">
        <CardTitle className="text-2xl font-semibold">Create an invoice</CardTitle>
        <CardDescription className="leading-6">Create a Testnet invoice and define how the client payment will be split after completion.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 px-6 pt-6 pb-6 sm:px-7">
        <div className="grid gap-2">
          <Label htmlFor="invoice-payer">Client / payer address</Label>
          <Input id="invoice-payer" value={payer} onChange={(event) => setPayer(event.target.value)} placeholder="G..." className="h-12 rounded-2xl" />
          <p className="text-xs leading-5 text-muted-foreground">This wallet will fund and release the invoice. It can be different from your creator wallet.</p>
          {payer.trim() && creatorAddress && payerMatchesWallet ? <p className="text-xs leading-5 text-amber-300">The payer is the same as the creator wallet. Use a separate client wallet when the client is expected to fund this invoice.</p> : null}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="invoice-total">Total amount (Testnet USDC)</Label>
          <Input id="invoice-total" value={totalAmount} onChange={(event) => setTotalAmount(event.target.value)} placeholder="100" inputMode="decimal" className="h-12 rounded-2xl" />
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Recipients</Label>
            {totalBasisPoints === 10_000 ? <span className="flex items-center gap-1 text-xs text-emerald-400"><CheckCircle2 className="h-3.5 w-3.5" />100.00% allocated</span> : splitInvalid ? <span className="flex items-center gap-1 text-xs text-red-400"><CircleAlert className="h-3.5 w-3.5" />Must total 100% · currently {(totalBasisPoints / 100).toFixed(2)}%</span> : null}
          </div>
          <p className="text-xs leading-5 text-muted-foreground">Each percentage is converted into a recipient amount when the payer releases the invoice. Shares must total exactly 100%.</p>
          {recipients.map((recipient, index) => (
            <div className="grid gap-3 sm:grid-cols-[1fr_130px]" key={index}>
              <div className="space-y-1.5"><Input value={recipient.address} onChange={(event) => updateRecipient(index, { address: event.target.value })} onBlur={(event) => void checkRecipientTrustline(index, event.target.value)} placeholder={`Recipient ${index + 1} address`} className="h-11 rounded-2xl" />{trustlineState[index] === "checking" ? <p className="flex items-center gap-1 text-[11px] text-muted-foreground"><Loader2 className="h-3 w-3 animate-spin" />Checking Testnet USDC trustline...</p> : trustlineState[index] === "ready" ? <p className="flex items-center gap-1 text-[11px] text-emerald-400"><CheckCircle2 className="h-3 w-3" />USDC trustline ready</p> : trustlineState[index] === "missing" ? <p className="flex flex-wrap items-center gap-1 text-[11px] text-amber-300"><CircleAlert className="h-3 w-3" />Trustline required · <a href={`/setup/usdc?address=${encodeURIComponent(recipient.address.trim())}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 underline underline-offset-2">Open recipient setup <ExternalLink className="h-3 w-3" /></a></p> : trustlineState[index] === "unknown" ? <p className="text-[11px] text-muted-foreground">Could not check now. The release step will verify again.</p> : null}</div>
              <Input type="number" min="0" max="100" step="0.01" value={recipient.basisPoints ? String(recipient.basisPoints / 100) : ""} onChange={(event) => { setSplitTouched(true); updateRecipient(index, { basisPoints: Math.round(Number(event.target.value || 0) * 100) }); }} placeholder="Share %" inputMode="decimal" className="h-11 rounded-2xl" />
            </div>
          ))}
          {recipients.length < 3 ? <Button type="button" variant="outline" onClick={() => setRecipients((current) => [...current, emptyRecipient()])} className="rounded-full">Add recipient</Button> : null}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="invoice-memo">Description</Label>
          <Input id="invoice-memo" value={memo} onChange={(event) => setMemo(event.target.value)} placeholder="Website milestone" className="h-12 rounded-2xl" />
        </div>
        {error ? <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">{error}</p> : null}
        <div className="flex justify-end pt-1">
          <Button type="button" onClick={() => void submit()} disabled={busy} className="w-auto rounded-full px-5" size="lg">{busy ? "Creating invoice..." : "Create invoice"}</Button>
        </div>
      </CardContent>
    </Card>
  );
}
