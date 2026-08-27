"use client";

import { CheckCircle2, CircleAlert, Loader2, RefreshCw, WalletCards } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useLumenFlowWallet } from "@/components/LumenFlowShell";
import { NETWORK_PASSPHRASE, TESTNET_NETWORK_NAME } from "@/lib/stellar/constants";
import { formatBalance } from "@/lib/utils/format";

type InvoiceReadinessChecklistProps = {
  tokenConfigured: boolean;
};

type Check = {
  label: string;
  detail: string;
  ready: boolean;
};

export function InvoiceReadinessChecklist({ tokenConfigured }: InvoiceReadinessChecklistProps) {
  const { wallet, balance, refreshBalance } = useLumenFlowWallet();
  const testnetWalletReady = wallet.connected && (
    wallet.networkPassphrase === NETWORK_PASSPHRASE ||
    wallet.network?.toUpperCase() === TESTNET_NETWORK_NAME
  );
  const xlmReady = testnetWalletReady && balance.funded && Number(balance.xlm ?? "0") > 0;
  const usdcReady = testnetWalletReady && balance.usdcAvailable && Number(balance.usdc ?? "0") > 0;

  const checks: Check[] = [
    {
      label: "Testnet wallet",
      detail: testnetWalletReady ? "Connected to Stellar Testnet." : "Connect a Stellar Testnet wallet from the header.",
      ready: testnetWalletReady,
    },
    {
      label: "Testnet XLM",
      detail: xlmReady ? `${formatBalance(balance.xlm)} XLM available for network fees.` : "Fund the wallet with Testnet XLM before creating an invoice.",
      ready: xlmReady,
    },
    {
      label: "Invoice token",
      detail: tokenConfigured ? "Testnet USDC token is configured." : "The Testnet USDC invoice token is unavailable.",
      ready: tokenConfigured,
    },
    {
      label: "USDC funding",
      detail: usdcReady ? `${formatBalance(balance.usdc)} USDC available to fund an invoice.` : "Funding later requires a Testnet USDC trustline and balance.",
      ready: usdcReady,
    },
  ];

  const completeChecks = checks.filter((check) => check.ready).length;

  return (
    <div className="mb-4 rounded-3xl border border-border/80 bg-secondary/20 p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-background/65 text-primary">
            <WalletCards className="h-4 w-4" />
          </span>
          <div>
            <p className="font-medium text-foreground">Testnet readiness</p>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">Create an invoice with a connected Testnet wallet and XLM. Funding later also needs Testnet USDC.</p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start">
          <Badge variant="outline" className="border-border bg-background/65 px-2.5 py-1 text-xs text-muted-foreground">
            {balance.loading ? "Checking..." : `${completeChecks} of ${checks.length} ready`}
          </Badge>
          <Button type="button" variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => void refreshBalance()} disabled={!wallet.publicKey || balance.loading} aria-label="Refresh Testnet readiness" title="Refresh Testnet readiness">
            {balance.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {checks.map((check) => (
          <div key={check.label} className="flex gap-2.5 rounded-2xl border border-border/70 bg-background/45 px-3 py-3">
            {check.ready ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" /> : <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />}
            <div>
              <p className="text-sm font-medium text-foreground">{check.label}</p>
              <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{check.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
