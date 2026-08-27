"use client";


import { useEffect, useRef, useState } from "react";
import { Check, Copy, LogOut, RefreshCw, QrCode, X } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLumenFlowWallet } from "@/components/LumenFlowShell";
import { formatBalance, toTitleCase, truncateAddress } from "@/lib/utils/format";
import { WalletErrorModal } from "@/components/WalletErrorModal";
import { WalletQrCode } from "@/components/WalletQrCode";


export function HeaderWalletButton() {
  const { wallet, balance, refreshBalance, connectWallet, disconnectWallet, clearWalletError } = useLumenFlowWallet();
  const [qrOpen, setQrOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [copyLabel, setCopyLabel] = useState<"Copy address" | "Copied!" | "Copy failed">("Copy address");
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [menuOpen]);

  useEffect(() => {
    if (copyLabel === "Copy address") return;
    const timeout = window.setTimeout(() => setCopyLabel("Copy address"), 1200);
    return () => window.clearTimeout(timeout);
  }, [copyLabel]);

  async function handleCopy() {
    if (!wallet.publicKey) return;
    try {
      await navigator.clipboard.writeText(wallet.publicKey);
      setCopyLabel("Copied!");
    } catch {
      setCopyLabel("Copy failed");
    }
  }

  if (!wallet.connected) {
    return (
      <>
        <Button
          type="button"
          onClick={() => void connectWallet()}
          disabled={wallet.loading || wallet.restoring}
          className="rounded-full bg-primary px-3 py-1.5 text-xs sm:px-5 sm:py-2 sm:text-sm text-primary-foreground hover:bg-[#7c3aed]"
        >
          {wallet.restoring ? "Restoring..." : wallet.loading ? "Connecting..." : "Connect wallet"}
        </Button>
        {wallet.error && (
          <WalletErrorModal message={wallet.error} onClose={clearWalletError} />
        )}
      </>
    );
  }

  return (
    <>
    <div ref={menuRef} className="relative">
      <Button
        type="button"
        variant="outline"
        onClick={() => setMenuOpen((open) => !open)}
        className="flex items-center gap-1.5 rounded-full border-border bg-secondary/50 px-3 py-1.5 text-[11px] sm:px-4 sm:py-2 sm:text-[11px] text-secondary-foreground hover:bg-secondary/80"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
        <span className="hidden sm:inline">{truncateAddress(wallet.publicKey ?? "")}</span>
        <span className="inline sm:hidden">{truncateAddress(wallet.publicKey ?? "", 4, 4)}</span>
        <span className="text-[9px] opacity-70">▼</span>
      </Button>
      {menuOpen ? (
        <div className="absolute right-0 mt-2 w-[min(21rem,calc(100vw-2rem))] rounded-2xl border border-border bg-card/95 p-2 shadow-[var(--surface-shadow-card)] backdrop-blur-xl">
          <div className="rounded-xl bg-secondary/35 px-3 py-3">
            <div className="flex items-center justify-between gap-3">
              <div><p className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">Wallet balance</p><p className="mt-1 text-xs text-muted-foreground">Stellar Testnet</p></div>
              <button type="button" onClick={() => void refreshBalance()} disabled={balance.loading} aria-label="Refresh balance" title="Refresh balance" className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-foreground disabled:opacity-60"><RefreshCw className={balance.loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} /></button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div><p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">XLM</p><p className="mt-1 break-all text-lg font-semibold text-foreground">{formatBalance(balance.xlm)}</p></div>
              <div><p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">USDC</p><p className="mt-1 break-all text-lg font-semibold text-foreground">{balance.usdcAvailable ? formatBalance(balance.usdc) : "Unavailable"}</p></div>
            </div>
            {balance.error ? <p className="mt-2 text-xs text-rose-300">{balance.error}</p> : <p className="mt-2 text-[11px] text-muted-foreground">{balance.loading ? "Refreshing..." : balance.funded ? "✓ Funded account" : "Account needs Testnet funding"}</p>}
          </div>
          <div className="my-2 border-t border-border/60" />
          <div className="flex items-center justify-between gap-3 px-2 py-1">
            <div className="min-w-0"><p className="truncate text-[11px] font-medium text-foreground">{truncateAddress(wallet.publicKey ?? "", 8, 6)}</p><p className="mt-0.5 truncate text-[10px] text-muted-foreground">{wallet.walletName ?? "Connected"} · {wallet.network ? toTitleCase(wallet.network) : "Testnet"}</p></div>
            <button type="button" onClick={() => void handleCopy()} aria-label={copyLabel === "Copied!" ? "Address copied" : "Copy wallet address"} title={copyLabel === "Copied!" ? "Copied" : "Copy address"} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-foreground">{copyLabel === "Copied!" ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}</button>
            <button type="button" onClick={() => setQrOpen(true)} aria-label="Show QR code" title="Show QR code" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-foreground"><QrCode className="h-4 w-4" /></button>
          </div>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              disconnectWallet();
            }}
            className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-rose-400 transition-colors hover:bg-rose-500/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            Disconnect
          </button>
        </div>
      ) : null}
      {qrOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center min-h-screen bg-black/65 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="qr-modal-title">
          <Card className="w-full max-w-md rounded-2xl border border-border bg-background/90 shadow-xl">
            <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border px-6 py-4">
              <div className="space-y-1">
                <CardTitle id="qr-modal-title" className="text-xl text-foreground">Wallet QR Code</CardTitle>
                <p className="text-sm text-muted-foreground">Scan to receive payments</p>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => setQrOpen(false)} aria-label="Close" className="text-foreground hover:opacity-80">
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="flex justify-center py-6">
              <WalletQrCode address={wallet.publicKey ?? ''} />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  </>
  );
}
