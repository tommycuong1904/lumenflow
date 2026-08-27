"use client";

import { CheckCircle2, CircleAlert, ExternalLink, Loader2, RefreshCw } from "lucide-react";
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

  if (completeChecks === checks.length && !balance.loading) return null;

  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 px-1 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1.5 text-amber-300">
        <CircleAlert className="h-3.5 w-3.5" />
        Testnet setup incomplete ({completeChecks}/{checks.length})
      </span>
      <span aria-hidden="true">·</span>
      <span className="inline-flex items-center gap-1.5">
        {checks.map((check) => (
          <span key={check.label} tabIndex={0} title={check.detail} aria-label={`${check.label}: ${check.detail}`} className="cursor-help rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary">
            {check.ready ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : <CircleAlert className="h-3.5 w-3.5 text-amber-400" />}
          </span>
        ))}
      </span>
      <Button type="button" variant="ghost" size="icon" className="h-6 w-6 rounded-full" onClick={() => void refreshBalance()} disabled={!wallet.publicKey || balance.loading} aria-label="Refresh Testnet readiness" title="Refresh Testnet readiness">
        {balance.loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
      </Button>
      <a href="https://faucet.circle.com/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline" title="Add a Testnet USDC trustline, then request tokens from the Circle Testnet faucet.">
        Setup help <ExternalLink className="h-3 w-3" />
      </a>
    </div>
  );
}
