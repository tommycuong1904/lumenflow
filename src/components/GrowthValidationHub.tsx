"use client";

import { BarChart3, BookOpenCheck, ClipboardList, ExternalLink, FileSpreadsheet, Presentation, ShieldCheck, UsersRound, Video } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const FEEDBACK_FORM_URL = process.env.NEXT_PUBLIC_LEVEL5_FEEDBACK_FORM_URL ?? "";
const FEEDBACK_SHEET_URL = process.env.NEXT_PUBLIC_LEVEL5_FEEDBACK_SHEET_URL ?? "";
const PITCH_DECK_URL = process.env.NEXT_PUBLIC_LEVEL5_PITCH_DECK_URL ?? "";
const DEMO_VIDEO_URL = process.env.NEXT_PUBLIC_LEVEL5_DEMO_VIDEO_URL ?? "";
const COMMIT_LOG_URL = process.env.NEXT_PUBLIC_LEVEL5_COMMIT_LOG_URL ?? "https://github.com/tommycuong1904/lumenflow/commits/main";
const ONBOARDING_GUIDE_URL = "https://github.com/tommycuong1904/lumenflow/blob/main/docs/level5/onboarding-guide.md";

const assets = [
  {
    label: "Feedback form",
    description: "Collect name, email, wallet address, rating, and product feedback.",
    href: FEEDBACK_FORM_URL,
    icon: ClipboardList,
  },
  {
    label: "Response sheet",
    description: "Exported feedback spreadsheet for analysis and record keeping.",
    href: FEEDBACK_SHEET_URL,
    icon: FileSpreadsheet,
  },
  {
    label: "Pitch deck",
    description: "Problem, solution, market, architecture, growth, and roadmap.",
    href: PITCH_DECK_URL,
    icon: Presentation,
  },
  {
    label: "Demo video",
    description: "Full product walkthrough with real invoice and user flows.",
    href: DEMO_VIDEO_URL,
    icon: Video,
  },
] as const;

const growthChecks = [
  { label: "Target users", value: "50+", detail: "Real Testnet users onboarded" },
  { label: "Activity proof", value: "Required", detail: "Wallets, hashes, and usage screenshots" },
  { label: "Feedback loop", value: "Required", detail: "Form responses mapped to improvements" },
] as const;

export function GrowthValidationHub() {
  const configuredAssets = assets.filter((asset) => asset.href).length;

  return (
    <section id="growth-section" className="order-8 mt-8 scroll-mt-20">
      <div className="rounded-3xl border border-border/80 bg-card/90 px-6 py-6 shadow-[var(--surface-shadow-card)] sm:px-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <Badge variant="outline" className="w-fit border-primary/20 bg-primary/8 px-3 py-1 text-[11px] tracking-[0.18em] text-primary uppercase">
              Level 5 Blue Belt
            </Badge>
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">Growth validation workspace</h2>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">
                Track the assets needed for 50-user onboarding, feedback analysis, and the final pitch/demo submission.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-border/80 bg-secondary/30 px-4 py-3 text-sm">
            <div className="flex items-center gap-2 text-foreground">
              <UsersRound className="h-4 w-4 text-primary" />
              <span className="font-medium">Submission assets</span>
            </div>
            <p className="mt-1 text-muted-foreground">{configuredAssets} of {assets.length} links configured</p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {growthChecks.map((item) => (
            <div key={item.label} className="rounded-2xl border border-border/70 bg-secondary/20 p-4">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{item.label}</p>
              <p className="mt-2 text-xl font-semibold text-foreground">{item.value}</p>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">{item.detail}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-2xl border border-border/80 bg-secondary/20 p-4">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-background/65 text-primary">
                <BookOpenCheck className="h-4 w-4" />
              </span>
              <div>
                <p className="font-medium text-foreground">Start the Testnet onboarding flow</p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Fund XLM, prepare Testnet USDC, complete an invoice role, then submit a transaction hash and feedback.
                </p>
              </div>
            </div>
            <a
              href={ONBOARDING_GUIDE_URL}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex h-8 items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground transition-all hover:bg-muted"
            >
              Open onboarding guide
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="rounded-2xl border border-border/80 bg-secondary/20 p-4 text-sm leading-6 text-muted-foreground">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <p>
                Only public wallet addresses and transaction hashes are needed for activity proof. Never share a secret key or recovery phrase.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-4">
          {assets.map((asset) => {
            const Icon = asset.icon;
            return (
              <Card key={asset.label} className="rounded-2xl border border-border/80 bg-background/45 py-4 shadow-none">
                <CardHeader className="gap-3 px-4">
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-border/70 bg-secondary/35 text-primary">
                      <Icon className="h-4 w-4" />
                    </span>
                    <Badge variant="outline" className="border-border bg-secondary/35 px-2 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                      {asset.href ? "Ready" : "Pending"}
                    </Badge>
                  </div>
                  <div>
                    <CardTitle className="text-base">{asset.label}</CardTitle>
                    <CardDescription className="mt-1 leading-6">{asset.description}</CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="px-4">
                  {asset.href ? (
                    <a
                      href={asset.href}
                      target="_blank"
                      rel="noreferrer"
                      className={cn(
                        "inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-2.5 text-sm font-medium text-foreground transition-all hover:bg-muted",
                      )}
                    >
                      Open
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <Button disabled variant="outline" className="w-full rounded-xl">
                      Awaiting link
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-border/80 bg-secondary/25 px-4 py-4 text-sm leading-6 text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <BarChart3 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p>
              README must link the exported feedback sheet and connect feedback themes to shipped improvements with commit links.
            </p>
          </div>
          <a
            href={COMMIT_LOG_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-2.5 text-sm font-medium text-foreground transition-all hover:bg-muted"
          >
            Commit log
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}
