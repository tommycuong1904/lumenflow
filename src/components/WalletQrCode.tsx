"use client";

import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";

type WalletQrCodeProps = {
  address: string;
};

export function WalletQrCode({ address }: WalletQrCodeProps) {
  return (
    <div className="rounded-2xl border border-border bg-muted/35 px-4 py-3">
      <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-muted-foreground">
        Address QR
      </p>
      <div className="flex justify-center overflow-hidden mt-4">
        <div className="rounded-2xl border border-border/70 bg-white p-3 shadow-sm">
          <QRCodeSVG value={address} size={144} level="M" />
        </div>
      </div>
    </div>
  );
}
