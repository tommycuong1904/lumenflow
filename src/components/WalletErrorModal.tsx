"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface WalletErrorModalProps {
  message: string;
  onClose: () => void;
}

export function WalletErrorModal({ message, onClose }: WalletErrorModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center min-h-screen bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wallet-error-title"
    >
      <Card className="w-full max-w-md rounded-2xl border border-rose-400/30 bg-rose-950/90 shadow-xl">
        <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-rose-400/30 px-6 py-4">
          <div className="space-y-1">
            <CardTitle id="wallet-error-title" className="text-xl text-rose-100">
              Wallet error
            </CardTitle>
            <p className="text-sm text-rose-200">{message}</p>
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
        <CardContent className="flex justify-end space-x-2 pt-4">
          <Button onClick={onClose} variant="outline" className="border-rose-400/30 text-rose-100">
            Dismiss
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
