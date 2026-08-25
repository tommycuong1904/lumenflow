import { Button } from "@/components/ui/button";
import type { SendFormState, TxState } from "@/lib/stellar/types";

type PaymentReviewModalProps = {
  form: SendFormState;
  tx: TxState;
  open: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
};

export function PaymentReviewModal({ form, tx, open, onCancel, onConfirm }: PaymentReviewModalProps) {
  if (!open) return null;
  const busy = tx.status === "validating" || tx.status === "signing" || tx.status === "submitting";
  const mode = form.mode === "escrow" ? "Escrow" : form.mode === "contract" ? "Contract" : "Native transfer";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="payment-review-title">
      <div className="w-full max-w-lg rounded-3xl border border-border bg-card p-5 shadow-2xl sm:p-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-primary">Before you continue</p>
          <h2 id="payment-review-title" className="mt-2 text-2xl font-semibold text-foreground">Review payment</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Check these details before opening your wallet for signature.</p>
        </div>
        <div className="mt-5 space-y-3">
          <div className="rounded-2xl border border-border/70 bg-background/50 px-4 py-3"><p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Recipient</p><p className="mt-1 break-all font-mono text-sm text-foreground">{form.recipient.trim()}</p></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-border/70 bg-background/50 px-4 py-3"><p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Amount</p><p className="mt-1 text-sm font-medium text-foreground">{form.amount.trim()} XLM</p></div>
            <div className="rounded-2xl border border-border/70 bg-background/50 px-4 py-3"><p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Mode</p><p className="mt-1 text-sm font-medium text-foreground">{mode}</p></div>
          </div>
          <div className="rounded-2xl border border-border/70 bg-background/50 px-4 py-3"><p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Memo</p><p className="mt-1 break-words text-sm text-foreground">{form.memo.trim() || "No memo"}</p></div>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onCancel} disabled={busy} className="w-full rounded-full sm:w-auto">Back to edit</Button>
          <Button type="button" onClick={() => void onConfirm()} disabled={busy} className="w-full rounded-full sm:w-auto">{busy ? "Processing..." : "Confirm & sign"}</Button>
        </div>
      </div>
    </div>
  );
}
