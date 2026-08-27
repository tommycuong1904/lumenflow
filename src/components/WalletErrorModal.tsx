"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface WalletErrorModalProps {
  message: string;
  onClose: () => void;
}

export function WalletErrorModal({ message, onClose }: WalletErrorModalProps) {
  const needsNetworkSwitch = message.toLowerCase().includes("switch") && message.toLowerCase().includes("testnet");
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center min-h-screen bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wallet-error-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <Card className="w-full max-w-md rounded-2xl border border-border/80 bg-card/95 shadow-xl">
        <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border/70 px-6 py-4">
          <div className="space-y-1">
            <CardTitle id="wallet-error-title" className="text-xl text-foreground">
              Wallet error
            </CardTitle>
            <p className="text-sm text-muted-foreground">{message}</p>
            {needsNetworkSwitch ? <p className="pt-2 text-xs leading-5 text-amber-300">Open Freighter, switch the active network to Stellar Testnet, then connect your wallet again.</p> : null}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Close"
            className="text-rose-100 hover:opacity-80"
          >
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col-reverse gap-2 pt-4 sm:flex-row sm:justify-end">
          <Button onClick={onClose} variant="outline" className="border-border text-foreground">
            Dismiss
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
