"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, CircleAlert, ExternalLink, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { useLumenFlowWallet } from "@/components/LumenFlowShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createTestnetUsdcTrustlineTransactionXdr, getXlmBalance, hasTestnetUsdcTrustline, submitTransactionXdr } from "@/lib/stellar/horizon";
import { signWalletTransaction } from "@/lib/stellar/wallet";
import { isValidPublicKey } from "@/lib/stellar/validation";
import { truncateAddress } from "@/lib/utils/format";

type UsdcTrustlineSetupProps = { initialAddress: string };

export function UsdcTrustlineSetup({ initialAddress }: UsdcTrustlineSetupProps) {
  const { wallet, connectWallet } = useLumenFlowWallet();
  const [address, setAddress] = useState(initialAddress);
  const [trustlineReady, setTrustlineReady] = useState<boolean | null>(null);
  const [xlmBalance, setXlmBalance] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const target = address.trim();
    if (!isValidPublicKey(target)) {
      setTrustlineReady(null);
      setXlmBalance(null);
      return;
    }
    setChecking(true);
    setMessage(null);
    const [trustline, balance] = await Promise.all([hasTestnetUsdcTrustline(target), getXlmBalance(target)]);
    setTrustlineReady(trustline);
    setXlmBalance(balance.xlm);
    setChecking(false);
  }, [address]);

  useEffect(() => { void refresh(); }, [refresh]);

  async function addTrustline() {
    if (!wallet.publicKey || wallet.publicKey !== address.trim()) return;
    setBusy(true);
    setMessage(null);
    try {
      const xdr = await createTestnetUsdcTrustlineTransactionXdr(wallet.publicKey);
      const signed = await signWalletTransaction(xdr, wallet.publicKey);
      if ("error" in signed) throw new Error(signed.error ?? "Wallet signing failed.");
      const result = await submitTransactionXdr(signed.signedTxXdr);
      setMessage(`Trustline transaction submitted: ${result.hash}. Refresh after confirmation.`);
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not add the Testnet USDC trustline.");
    } finally {
      setBusy(false);
    }
  }

  const validAddress = isValidPublicKey(address.trim());
  const walletMatches = wallet.connected && wallet.publicKey === address.trim();
  const hasXlm = xlmBalance !== null && Number(xlmBalance) > 0;

  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-12 sm:px-8 lg:py-20">
      <Card className="rounded-3xl border border-border/80 bg-card/90 shadow-[var(--surface-shadow-card)]">
        <CardHeader>
          <div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-secondary/40 text-primary"><ShieldCheck className="h-5 w-5" /></span><div><CardTitle>Prepare Testnet USDC</CardTitle><CardDescription className="mt-1 leading-6">Add the USDC trustline required to receive an invoice split on Stellar Testnet.</CardDescription></div></div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2"><label htmlFor="trustline-address" className="text-sm font-medium">Recipient wallet address</label><input id="trustline-address" value={address} onChange={(event) => setAddress(event.target.value)} placeholder="G..." className="flex h-11 w-full rounded-2xl border border-input bg-background px-3 py-2 font-mono text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" /><p className="text-xs leading-5 text-muted-foreground">This address was prefilled from the invoice. Only the owner of this wallet can approve the trustline.</p></div>
          {!validAddress ? <p className="rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">Enter a valid Stellar public address to check readiness.</p> : checking ? <p className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Checking account and trustline...</p> : <div className="grid gap-3 sm:grid-cols-2"><div className="rounded-2xl border border-border/70 p-4">{trustlineReady ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <CircleAlert className="h-4 w-4 text-amber-400" />}<p className="mt-2 text-sm font-medium">USDC trustline</p><p className="mt-1 text-xs text-muted-foreground">{trustlineReady ? "Ready to receive the split." : "Required before invoice release."}</p></div><div className="rounded-2xl border border-border/70 p-4">{hasXlm ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <CircleAlert className="h-4 w-4 text-amber-400" />}<p className="mt-2 text-sm font-medium">Testnet XLM</p><p className="mt-1 text-xs text-muted-foreground">{hasXlm ? `${xlmBalance} XLM available for fees.` : "Fund this account before signing."}</p></div></div>}
          {validAddress && !trustlineReady && !hasXlm ? <a href="https://friendbot.stellar.org/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">Fund Testnet XLM with Friendbot <ExternalLink className="h-3.5 w-3.5" /></a> : null}
          {!wallet.connected ? <Button type="button" onClick={() => void connectWallet()} disabled={wallet.loading} className="w-full rounded-full">{wallet.loading ? "Connecting..." : "Connect recipient wallet"}</Button> : walletMatches && !trustlineReady ? <Button type="button" onClick={() => void addTrustline()} disabled={busy || !hasXlm || checking} className="w-full rounded-full">{busy ? "Submitting trustline..." : "Add Testnet USDC trustline"}</Button> : wallet.connected && !walletMatches ? <p className="rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-xs leading-5 text-amber-200">Connected wallet {truncateAddress(wallet.publicKey ?? "")} does not match the recipient address above. Switch to the recipient wallet to continue.</p> : null}
          {trustlineReady ? <p className="rounded-2xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">This wallet is ready. Return to the invoice payment link and refresh it.</p> : null}
          {message ? <p role="alert" className="break-words rounded-2xl border border-border/70 px-4 py-3 text-xs text-muted-foreground">{message}</p> : null}
          <Button type="button" variant="outline" onClick={() => void refresh()} disabled={checking} className="w-full rounded-full"><RefreshCw className={checking ? "mr-2 h-4 w-4 animate-spin" : "mr-2 h-4 w-4"} />Refresh readiness</Button>
        </CardContent>
      </Card>
    </main>
  );
}
