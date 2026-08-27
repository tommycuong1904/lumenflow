"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { InvoiceRecord } from "@/lib/stellar/contract";
import { getInvoiceConfig } from "@/lib/stellar/contract";
import { getInvoiceCount, getInvoiceRecord } from "@/lib/stellar/contract-rpc";

type MonitoringState = {
  total: number | null;
  funded: number;
  released: number;
  usdcVolume: number;
  sampled: number;
  loading: boolean;
  error: string | null;
};

const initialState: MonitoringState = {
  total: null,
  funded: 0,
  released: 0,
  usdcVolume: 0,
  sampled: 0,
  loading: true,
  error: null,
};

const SAMPLE_LIMIT = 20;

export function AnalyticsCard({ refreshTrigger = 0 }: { refreshTrigger?: number }) {
  const [monitoring, setMonitoring] = useState<MonitoringState>(initialState);
  const configured = getInvoiceConfig().ready;

  const refreshMonitoring = useCallback(async () => {
    if (!configured) {
      setMonitoring({ ...initialState, loading: false, error: "Invoice contract is not configured." });
      return;
    }

    setMonitoring((current) => ({ ...current, loading: true, error: null }));
    try {
      const total = await getInvoiceCount();
      const ids = Array.from({ length: Math.min(total ?? 0, SAMPLE_LIMIT) }, (_, index) => String((total ?? 0) - index));
      const records = await Promise.all(ids.map((id) => getInvoiceRecord(id)));
      const invoices = records.filter((record): record is InvoiceRecord => record !== null);
      setMonitoring({
        total: total ?? 0,
        funded: invoices.filter((invoice) => invoice.status === "funded" || invoice.status === "released").length,
        released: invoices.filter((invoice) => invoice.status === "released").length,
        usdcVolume: invoices.reduce((sum, invoice) => sum + Number(invoice.totalAmount), 0),
        sampled: invoices.length,
        loading: false,
        error: null,
      });
    } catch {
      setMonitoring((current) => ({ ...current, loading: false, error: "Could not read on-chain invoice monitoring data." }));
    }
  }, [configured]);

  useEffect(() => { void refreshMonitoring(); }, [refreshMonitoring, refreshTrigger]);

  const metrics = [
    { label: "Total invoices", value: monitoring.total ?? "—" },
    { label: "Funded (ever)", value: monitoring.funded },
    { label: "Released", value: monitoring.released },
    { label: "USDC volume", value: monitoring.usdcVolume.toFixed(2) },
  ];

  return (
    <Card className="rounded-3xl border border-border/80 bg-card/90 shadow-[var(--surface-shadow-card)]">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="text-xl">On-chain monitoring</CardTitle>
          <CardDescription className="mt-1 leading-6">Live invoice metrics read from the deployed Soroban contract. Funded includes invoices that later reached released status; values cover the latest {SAMPLE_LIMIT} records.</CardDescription>
        </div>
        <Button type="button" variant="outline" size="icon" onClick={() => void refreshMonitoring()} disabled={monitoring.loading} aria-label="Refresh monitoring" title="Refresh monitoring" className="h-9 w-9 shrink-0 rounded-xl">
          <RefreshCw className={monitoring.loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {monitoring.error ? <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">{monitoring.error}</p> : null}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {metrics.map((metric) => <div className="rounded-2xl border border-border/70 bg-secondary/20 p-3" key={metric.label}><p className="text-[10px] uppercase tracking-wider text-muted-foreground">{metric.label}</p><p className="mt-2 text-2xl font-semibold">{monitoring.loading ? "…" : metric.value}</p></div>)}
        </div>
        {!monitoring.loading && !monitoring.error ? <p className="text-xs text-muted-foreground">Sampled {monitoring.sampled} of {monitoring.total ?? 0} invoice records.</p> : null}
      </CardContent>
    </Card>
  );
}
