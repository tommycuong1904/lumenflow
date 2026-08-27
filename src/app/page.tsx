"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, RotateCcw, ShieldCheck } from "lucide-react";
import { ContractEventFeed } from "@/components/ContractEventFeed";
import { SendPaymentForm } from "@/components/SendPaymentForm";
import { InvoiceBuilder } from "@/components/InvoiceBuilder";
import { InvoiceReadinessChecklist } from "@/components/InvoiceReadinessChecklist";
import { AnalyticsCard } from "@/components/AnalyticsCard";
import { InvoiceActivity } from "@/components/InvoiceActivity";
import { TransactionStatusModal } from "@/components/TransactionStatusModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useLumenFlowWallet } from "@/components/LumenFlowShell";
import { getXlmBalance } from "@/lib/stellar/horizon";
import {
  createEscrowVaultTransactionXdr,
  createInvoiceTransactionXdr,
  createPaymentIntentTransactionXdr,
  createRefundEscrowVaultTransactionXdr,
  createReleaseEscrowVaultTransactionXdr,
  getEscrowVaultCount,
  getEscrowVaultRecord,
  getInvoiceCount,
  getPaymentIntentRecord,
  getSorobanTransaction,
  submitSignedContractTransaction,
  waitForSorobanTransaction,
} from "@/lib/stellar/contract-rpc";
import { submitSignedTransaction } from "@/lib/stellar/submit";
import type { BalanceState, SendFormState, TxState } from "@/lib/stellar/types";
import type { EscrowVaultRecord } from "@/lib/stellar/contract";
import type { CreateInvoiceInput } from "@/lib/stellar/contract";
import { createPaymentTransaction } from "@/lib/stellar/transactions";
import { isValidAmount, isValidPublicKey } from "@/lib/stellar/validation";
import { signWalletTransaction } from "@/lib/stellar/wallet";
import { getEscrowVaultConfig, getInvoiceConfig, getPaymentIntentConfig } from "@/lib/stellar/contract";
import { truncateAddress } from "@/lib/utils/format";

const initialBalanceState: BalanceState = {
  xlm: null,
  usdc: null,
  usdcAvailable: false,
  funded: false,
  loading: false,
  error: null,
};

const initialTxState: TxState = {
  status: "idle",
  hash: null,
  message: null,
  mode: "native_transfer",
  onchainRecordId: null,
};

const initialEscrowVaultReadState: EscrowVaultReadState = {
  loading: false,
  error: null,
  count: null,
  latest: null,
  configured: getEscrowVaultConfig().ready,
};

const initialFormState: SendFormState = {
  recipient: "",
  amount: "",
  memo: "",
  mode: "native_transfer",
};

const readinessPoints = [
  "Connect a Stellar wallet on Testnet",
  "Create a USDC invoice",
  "Add up to three payment recipients",
  "Share a payment link with your client",
  "Fund and release invoice payments transparently",
];

type EscrowVaultReadState = {
  loading: boolean;
  error: string | null;
  count: number | null;
  latest: EscrowVaultRecord | null;
  configured: boolean;
};

export default function Home() {
  const { wallet } = useLumenFlowWallet();
  const [balance, setBalance] = useState<BalanceState>(initialBalanceState);
  const [tx, setTx] = useState<TxState>(initialTxState);
  const [form, setForm] = useState<SendFormState>(initialFormState);
  const [isConfirmingTransaction, setIsConfirmingTransaction] = useState(false);
  const [escrowVaultRead, setEscrowVaultRead] = useState<EscrowVaultReadState>(initialEscrowVaultReadState);
  const [eventRefreshTrigger, setEventRefreshTrigger] = useState(0);
  const [actionLoading, setActionLoading] = useState<"release" | "refund" | null>(null);
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const invoiceBusy = tx.status === "validating" || tx.status === "signing" || tx.status === "submitting";

  const refreshBalance = useCallback(async (publicKey = wallet.publicKey) => {
    if (!publicKey) return;
    setBalance((current) => ({ ...current, loading: true, error: null }));
    try {
      const result = await getXlmBalance(publicKey);
      setBalance({ xlm: result.xlm, usdc: null, usdcAvailable: false, funded: result.funded, loading: false, error: null });
    } catch {
      setBalance((current) => ({ ...current, loading: false, error: "Could not refresh the Testnet balance right now. Please try again in a moment." }));
    }
  }, [wallet.publicKey]);

  useEffect(() => {
    if (!wallet.publicKey) {
      setBalance(initialBalanceState);
      return;
    }
    void refreshBalance(wallet.publicKey);
  }, [refreshBalance, wallet.publicKey]);

  useEffect(() => {
    if (tx.status !== "idle") setIsTransactionModalOpen(true);
  }, [tx.status]);

  useEffect(() => {
    if (wallet.connected) return;
    setBalance(initialBalanceState);
    setTx(initialTxState);
    setForm(initialFormState);
    setIsConfirmingTransaction(false);
  }, [wallet.connected]);

  const refreshEscrowVaultRead = useCallback(async () => {
    const config = getEscrowVaultConfig();

    if (!config.ready) {
      setEscrowVaultRead({
        loading: false,
        error: null,
        count: null,
        latest: null,
        configured: false,
      });
      return;
    }

    setEscrowVaultRead({
      loading: true,
      error: null,
      count: null,
      latest: null,
      configured: true,
    });

    try {
      const count = await getEscrowVaultCount();
      const ids = Array.from({ length: Math.min(count ?? 0, 20) }, (_, index) => String((count ?? 0) - index)).filter((id) => Number(id) > 0);
      const records = await Promise.all(ids.map((id) => getEscrowVaultRecord(id)));
      const latest = wallet.publicKey
        ? records.find((record) => record && (record.payer === wallet.publicKey || record.payee === wallet.publicKey)) ?? null
        : null;
      setEscrowVaultRead({
        loading: false,
        error: null,
        count,
        latest,
        configured: true,
      });
    } catch {
      setEscrowVaultRead({
        loading: false,
        error: "Could not read the escrow vault contract right now.",
        count: null,
        latest: null,
        configured: true,
      });
    }
  }, [wallet.publicKey]);

  useEffect(() => {
    void refreshEscrowVaultRead();
  }, [refreshEscrowVaultRead]);

  async function handleCreateInvoice(input: CreateInvoiceInput) {
    if (!wallet.publicKey) return;
    try {
      setTx({ status: "validating", hash: null, message: "Preparing invoice contract transaction...", mode: "escrow", onchainRecordId: null });
      const transactionXdr = await createInvoiceTransactionXdr(wallet.publicKey, input);
      setTx({ status: "signing", hash: null, message: "Approve the invoice creation in your wallet.", mode: "escrow", onchainRecordId: null });
      const signedResult = await signWalletTransaction(transactionXdr, wallet.publicKey);
      if ("error" in signedResult) {
        setTx({ status: "error", hash: null, message: signedResult.error ?? "Invoice signing failed.", mode: "escrow", onchainRecordId: null });
        return;
      }
      setTx({ status: "submitting", hash: null, message: "Submitting invoice creation to Stellar Testnet...", mode: "escrow", onchainRecordId: null });
      const submission = await submitSignedContractTransaction(signedResult.signedTxXdr);
      setTx({ status: "submitting", hash: submission.hash, message: "Waiting for invoice confirmation...", mode: "escrow", onchainRecordId: null });
      const details = await waitForSorobanTransaction(submission.hash);
      if (String(details.status).toUpperCase() === "NOT_FOUND") {
        setTx({ status: "pending", hash: submission.hash, message: "Transaction submitted, but Stellar Testnet has not indexed it yet. Keep this hash and check again before signing another invoice.", mode: "escrow", onchainRecordId: null });
        return;
      }
      if (details.status !== "SUCCESS") {
        setTx({ status: "error", hash: submission.hash, message: `Invoice creation failed with status ${details.status}.`, mode: "escrow", onchainRecordId: null });
        return;
      }
      const invoiceId = await getInvoiceCount();
      setTx({ status: "success", hash: submission.hash, message: invoiceId ? `Invoice #${invoiceId} was created on Stellar Testnet.` : "Invoice created on Stellar Testnet.", mode: "escrow", onchainRecordId: invoiceId ? String(invoiceId) : null, amount: input.totalAmount, recipient: input.recipients[0]?.address ?? null, memo: input.memo || null });
      setEventRefreshTrigger((prev) => prev + 1);
    } catch (error) {
      setTx({ status: "error", hash: null, message: error instanceof Error ? error.message : "Failed to create invoice.", mode: "escrow", onchainRecordId: null });
    }
  }

  async function handleCheckTransactionStatus(hash: string) {
    try {
      const details = await getSorobanTransaction(hash);
      const status = String(details.status ?? "").toUpperCase();
      if (status === "SUCCESS") {
        setTx((current) => ({ ...current, status: "success", message: "Transaction confirmed on Stellar Testnet." }));
      } else if (status === "NOT_FOUND") {
        setTx((current) => ({ ...current, status: "pending", message: "Stellar Testnet has not indexed this transaction yet. Keep the hash and check again shortly; do not sign another transaction." }));
      } else {
        setTx((current) => ({ ...current, status: "error", message: `Transaction failed with status ${status}.` }));
      }
    } catch {
      setTx((current) => ({ ...current, status: "pending", message: "Could not check the transaction right now. Keep the hash and try again shortly." }));
    }
  }

  function handleSubmit() {
    if (!wallet.connected || !wallet.publicKey) {
      setTx({ status: "error", hash: null, message: "Connect a Stellar wallet before starting a transaction." });
      setIsConfirmingTransaction(false);
      return;
    }

    if (!balance.funded) {
      setTx({
        status: "error",
        hash: null,
        message: "Fund your Testnet account with Friendbot before sending XLM.",
      });
      setIsConfirmingTransaction(false);
      return;
    }

    if (!isValidPublicKey(form.recipient)) {
      setTx({ status: "error", hash: null, message: "Recipient address is invalid." });
      setIsConfirmingTransaction(false);
      return;
    }

    if (!isValidAmount(form.amount)) {
      setTx({ status: "error", hash: null, message: "Enter a valid positive XLM amount." });
      setIsConfirmingTransaction(false);
      return;
    }

    if (form.mode === "contract" && !getPaymentIntentConfig().ready) {
      setTx({ status: "error", hash: null, message: "Payment intent contract setup is missing. Check the public contract ID and RPC env vars." });
      setIsConfirmingTransaction(false);
      return;
    }

    if (form.mode === "escrow" && !getEscrowVaultConfig().ready) {
      setTx({ status: "error", hash: null, message: "Escrow contract setup is missing. Check the public escrow contract ID and RPC env vars." });
      setIsConfirmingTransaction(false);
      return;
    }

    setTx({
      status: "idle",
      hash: null,
      message:
        form.mode === "escrow"
          ? "Escrow details look valid. Review them below, then confirm to create the escrow on Stellar Testnet."
          : form.mode === "contract"
            ? "Contract payment details look valid. Review them below, then confirm to create the payment intent on Stellar Testnet."
            : "Payment details look valid. Review them below, then confirm to open your wallet.",
      mode: form.mode ?? "native_transfer",
      onchainRecordId: null,
    });
    setIsConfirmingTransaction(true);
  }

  function handleCancelConfirmation() {
    setIsConfirmingTransaction(false);
    setTx((current) => ({
      ...current,
      status: current.status === "error" ? "error" : "idle",
      message: current.status === "error" ? current.message : "Confirmation cancelled. You can update the payment details and review again.",
    }));
  }

  function showFailedContractInvocation(mode: "contract" | "escrow", hash: string, status: string) {
    const label = mode === "escrow" ? "Escrow" : "Contract";

    setTx({
      status: "error",
      hash,
      message: `${label} invocation was submitted, but Soroban returned ${status}. Open the transaction for details.`,
      amount: form.amount.trim(),
      recipient: form.recipient.trim(),
      memo: form.memo.trim() || null,
      mode,
      onchainRecordId: null,
    });
    setIsConfirmingTransaction(false);
  }

  function showPendingContractInvocation(mode: "contract" | "escrow", hash: string) {
    const label = mode === "escrow" ? "Escrow" : "Contract";
    setTx({ status: "pending", hash, message: `${label} transaction was submitted, but Stellar Testnet has not indexed it yet. Keep the hash and check again before signing another transaction.`, amount: form.amount.trim(), recipient: form.recipient.trim(), memo: form.memo.trim() || null, mode, onchainRecordId: null });
    setIsConfirmingTransaction(false);
  }

  async function handleReleaseEscrow(escrow: EscrowVaultRecord) {
    if (!wallet.connected || !wallet.publicKey) {
      setTx({ status: "error", hash: null, message: "Connect the payer wallet before releasing this escrow." });
      return;
    }

    if (wallet.publicKey !== escrow.payer) {
      setTx({ status: "error", hash: null, message: `Only the payer (${truncateAddress(escrow.payer)}) can release this escrow.` });
      return;
    }

    setActionLoading("release");
    setTx({
      status: "validating",
      hash: null,
      message: `Preparing escrow release for Escrow #${escrow.id}...`,
      mode: "escrow",
      onchainRecordId: escrow.id,
    });

    try {
      const transactionXdr = await createReleaseEscrowVaultTransactionXdr(wallet.publicKey, escrow.id);

      setTx({
        status: "signing",
        hash: null,
        message: "Approve the escrow release signature in your wallet to proceed.",
        mode: "escrow",
        onchainRecordId: escrow.id,
      });

      const signedResult = await signWalletTransaction(transactionXdr, wallet.publicKey);
      if ("error" in signedResult) {
        setTx({
          status: "error",
          hash: null,
          message: signedResult.error ?? "Escrow release signing failed.",
          mode: "escrow",
          onchainRecordId: escrow.id,
        });
        setActionLoading(null);
        return;
      }

      setTx({
        status: "submitting",
        hash: null,
        message: "Submitting escrow release transaction to Stellar Testnet...",
        mode: "escrow",
        onchainRecordId: escrow.id,
      });

      const submission = await submitSignedContractTransaction(signedResult.signedTxXdr);

      setTx({
        status: "submitting",
        hash: submission.hash,
        message: "Waiting for Stellar Testnet to confirm escrow release...",
        mode: "escrow",
        onchainRecordId: escrow.id,
      });

      const txDetails = await waitForSorobanTransaction(submission.hash);
      if (String(txDetails.status).toUpperCase() === "NOT_FOUND") {
        showPendingContractInvocation("escrow", submission.hash);
        setActionLoading(null);
        return;
      }
      if (txDetails.status !== "SUCCESS") {
        showFailedContractInvocation("escrow", submission.hash, txDetails.status);
        setActionLoading(null);
        return;
      }

      setTx({
        status: "success",
        hash: submission.hash,
        message: `Escrow #${escrow.id} was successfully released on Stellar Testnet!`,
        amount: escrow.amount,
        recipient: escrow.payee,
        memo: escrow.memo || null,
        mode: "escrow",
        onchainRecordId: escrow.id,
      });

      await refreshEscrowVaultRead();
      setEventRefreshTrigger((prev) => prev + 1);
      await refreshBalance(wallet.publicKey);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to release escrow.";
      setTx({ status: "error", hash: null, message, mode: "escrow", onchainRecordId: escrow.id });
    } finally {
      setActionLoading(null);
    }
  }

  async function handleRefundEscrow(escrow: EscrowVaultRecord) {
    if (!wallet.connected || !wallet.publicKey) {
      setTx({ status: "error", hash: null, message: "Connect the payer wallet before refunding this escrow." });
      return;
    }

    if (wallet.publicKey !== escrow.payer) {
      setTx({ status: "error", hash: null, message: `Only the payer (${truncateAddress(escrow.payer)}) can refund this escrow.` });
      return;
    }

    setActionLoading("refund");
    setTx({
      status: "validating",
      hash: null,
      message: `Preparing escrow refund for Escrow #${escrow.id}...`,
      mode: "escrow",
      onchainRecordId: escrow.id,
    });

    try {
      const transactionXdr = await createRefundEscrowVaultTransactionXdr(wallet.publicKey, escrow.id);

      setTx({
        status: "signing",
        hash: null,
        message: "Approve the escrow refund signature in your wallet to proceed.",
        mode: "escrow",
        onchainRecordId: escrow.id,
      });

      const signedResult = await signWalletTransaction(transactionXdr, wallet.publicKey);
      if ("error" in signedResult) {
        setTx({
          status: "error",
          hash: null,
          message: signedResult.error ?? "Escrow refund signing failed.",
          mode: "escrow",
          onchainRecordId: escrow.id,
        });
        setActionLoading(null);
        return;
      }

      setTx({
        status: "submitting",
        hash: null,
        message: "Submitting escrow refund transaction to Stellar Testnet...",
        mode: "escrow",
        onchainRecordId: escrow.id,
      });

      const submission = await submitSignedContractTransaction(signedResult.signedTxXdr);

      setTx({
        status: "submitting",
        hash: submission.hash,
        message: "Waiting for Stellar Testnet to confirm escrow refund...",
        mode: "escrow",
        onchainRecordId: escrow.id,
      });

      const txDetails = await waitForSorobanTransaction(submission.hash);
      if (String(txDetails.status).toUpperCase() === "NOT_FOUND") {
        showPendingContractInvocation("escrow", submission.hash);
        setActionLoading(null);
        return;
      }
      if (txDetails.status !== "SUCCESS") {
        showFailedContractInvocation("escrow", submission.hash, txDetails.status);
        setActionLoading(null);
        return;
      }

      setTx({
        status: "success",
        hash: submission.hash,
        message: `Escrow #${escrow.id} was successfully refunded on Stellar Testnet!`,
        amount: escrow.amount,
        recipient: escrow.payer,
        memo: escrow.memo || null,
        mode: "escrow",
        onchainRecordId: escrow.id,
      });

      await refreshEscrowVaultRead();
      setEventRefreshTrigger((prev) => prev + 1);
      await refreshBalance(wallet.publicKey);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to refund escrow.";
      setTx({ status: "error", hash: null, message, mode: "escrow", onchainRecordId: escrow.id });
    } finally {
      setActionLoading(null);
    }
  }

  async function handleConfirmSubmit() {
    if (!wallet.connected || !wallet.publicKey) {
      setTx({ status: "error", hash: null, message: "Connect a Stellar wallet before starting a transaction." });
      setIsConfirmingTransaction(false);
      return;
    }

    try {
      const isContractMode = form.mode === "contract";
      const isEscrowMode = form.mode === "escrow";

      setTx({
        status: "validating",
        hash: null,
        message: isEscrowMode
          ? "Preparing the escrow transaction for wallet signing..."
          : isContractMode
            ? "Preparing the payment intent transaction for wallet signing..."
            : "Preparing the Stellar Testnet payment for signing...",
        mode: isEscrowMode ? "escrow" : isContractMode ? "contract" : "native_transfer",
        onchainRecordId: null,
      });

      const transactionXdr = isEscrowMode
        ? await createEscrowVaultTransactionXdr(wallet.publicKey, {
          payee: form.recipient.trim(),
          amount: form.amount.trim(),
          memo: form.memo.trim(),
        })
        : isContractMode
          ? await createPaymentIntentTransactionXdr(wallet.publicKey, {
            recipient: form.recipient.trim(),
            amount: form.amount.trim(),
          })
          : await createPaymentTransaction({
            sourcePublicKey: wallet.publicKey,
            destinationPublicKey: form.recipient.trim(),
            amount: form.amount.trim(),
            memo: form.memo,
          });

      setTx({
        status: "signing",
        hash: null,
        message: isEscrowMode
          ? "Review the escrow contract invocation in your wallet and approve the signature to continue."
          : isContractMode
            ? "Review the contract invocation in your wallet and approve the signature to continue."
            : "Review the request in your wallet and approve the signature to continue.",
        mode: isEscrowMode ? "escrow" : isContractMode ? "contract" : "native_transfer",
        onchainRecordId: null,
      });

      const signedResult = await signWalletTransaction(transactionXdr, wallet.publicKey);
      if ("error" in signedResult) {
        setTx({
          status: "error",
          hash: null,
          message: signedResult.error ?? "Transaction signing failed.",
          mode: isEscrowMode ? "escrow" : isContractMode ? "contract" : "native_transfer",
          onchainRecordId: null,
        });
        setIsConfirmingTransaction(false);
        return;
      }

      setTx({
        status: "submitting",
        hash: null,
        message: isEscrowMode
          ? "Submitting the signed escrow invocation to Stellar Testnet..."
          : isContractMode
            ? "Submitting the signed contract invocation to Stellar Testnet..."
            : "Submitting the signed payment to Stellar Testnet...",
        mode: isEscrowMode ? "escrow" : isContractMode ? "contract" : "native_transfer",
        onchainRecordId: null,
      });

      const submission = isContractMode || isEscrowMode
        ? await submitSignedContractTransaction(signedResult.signedTxXdr)
        : await submitSignedTransaction(signedResult.signedTxXdr);

      if (isEscrowMode) {
        setTx({
          status: "submitting",
          hash: submission.hash,
          message: "Waiting for Stellar Testnet to confirm the escrow invocation...",
          mode: "escrow",
          onchainRecordId: null,
        });

        const txDetails = await waitForSorobanTransaction(submission.hash);

        if (String(txDetails.status).toUpperCase() === "NOT_FOUND") {
          showPendingContractInvocation("escrow", submission.hash);
          return;
        }
        if (txDetails.status !== "SUCCESS") {
          showFailedContractInvocation("escrow", submission.hash, txDetails.status);
          return;
        }

        const escrowId = txDetails.returnValue
          ? String(txDetails.returnValue.value())
          : null;

        setTx({
          status: "success",
          hash: submission.hash,
          message: escrowId
            ? `Escrow created on Stellar Testnet with onchain id #${escrowId}.`
            : "Escrow invocation submitted to Stellar Testnet successfully.",
          amount: form.amount.trim(),
          recipient: form.recipient.trim(),
          memo: form.memo.trim() || null,
          mode: "escrow",
          onchainRecordId: escrowId,
        });
        await refreshEscrowVaultRead();
        setEventRefreshTrigger((prev) => prev + 1);
      } else if (isContractMode) {
        setTx({
          status: "submitting",
          hash: submission.hash,
          message: "Waiting for Stellar Testnet to confirm the contract invocation...",
          mode: "contract",
          onchainRecordId: null,
        });

        const txDetails = await waitForSorobanTransaction(submission.hash);

        if (String(txDetails.status).toUpperCase() === "NOT_FOUND") {
          showPendingContractInvocation("contract", submission.hash);
          return;
        }
        if (txDetails.status !== "SUCCESS") {
          showFailedContractInvocation("contract", submission.hash, txDetails.status);
          return;
        }

        const onchainRecordId = txDetails.returnValue
          ? String(txDetails.returnValue.value())
          : null;

        const paymentRecord = onchainRecordId ? await getPaymentIntentRecord(onchainRecordId) : null;

        setTx({
          status: "success",
          hash: submission.hash,
          message: onchainRecordId
            ? `Payment intent created on Stellar Testnet with onchain id #${onchainRecordId}.`
            : "Contract invocation submitted to Stellar Testnet successfully.",
          amount: paymentRecord?.amount ?? form.amount.trim(),
          recipient: paymentRecord?.recipient ?? form.recipient.trim(),
          memo: form.memo.trim() || null,
          mode: "contract",
          onchainRecordId,
        });
      } else {
        setTx({
          status: "success",
          hash: submission.hash,
          message: "Payment submitted to Stellar Testnet successfully.",
          amount: form.amount.trim(),
          recipient: form.recipient.trim(),
          memo: form.memo.trim() || null,
          mode: "native_transfer",
          onchainRecordId: null,
        });
      }
      setIsConfirmingTransaction(false);

      await refreshBalance(wallet.publicKey);
    } catch (error) {
      const message = error instanceof Error ? error.message : "The transaction could not be completed on Stellar Testnet.";
      setTx({ status: "error", hash: null, message, mode: form.mode ?? "native_transfer", onchainRecordId: null });
      setIsConfirmingTransaction(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-8 sm:px-8 lg:px-10">
      <section className="relative overflow-hidden rounded-[32px] border border-border/80 bg-card/90 shadow-[var(--surface-shadow-hero)] backdrop-blur-sm animate-in fade-in slide-in-from-bottom-2 duration-500">
        <div className="relative grid gap-8 px-6 py-8 sm:px-8 lg:grid-cols-[1.4fr_0.8fr] lg:px-10 lg:py-10">
          <div className="space-y-5">
            <Badge variant="outline" className="border-primary/20 bg-primary/8 px-3 py-1 text-[11px] tracking-[0.18em] text-primary uppercase">
              Level 5 Blue Belt · Stellar Testnet
            </Badge>
            <div className="space-y-4">
              <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
                LumenFlow
              </h1>
              <p className="max-w-2xl text-base leading-8 text-muted-foreground sm:text-lg">
                Create invoices, collect USDC, and split revenue automatically. LumenFlow helps freelancers, agencies, and marketplaces receive international payments and distribute funds transparently among multiple recipients.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Badge variant="outline" className="border-border bg-secondary/45 px-3 py-1 text-sm text-secondary-foreground">
                USDC Invoices
              </Badge>
              <Badge variant="outline" className="border-border bg-secondary/45 px-3 py-1 text-sm text-secondary-foreground">
                Revenue Splitting
              </Badge>
              <Badge variant="outline" className="border-border bg-secondary/45 px-3 py-1 text-sm text-secondary-foreground">
                Stellar Testnet
              </Badge>
            </div>
          </div>

          <Card className="rounded-[28px] border border-border/80 bg-background/45 shadow-none">
            <CardContent className="space-y-4 px-6 py-6">
              <p className="text-sm font-medium text-foreground">What you can do here</p>
              <Separator className="bg-border/70" />
              <ul className="space-y-3 text-sm leading-6 text-muted-foreground">
                {readinessPoints.map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <span className="mt-1 inline-block h-2.5 w-2.5 rounded-full bg-primary" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <div className="rounded-2xl border border-border/80 bg-secondary/35 px-4 py-4 text-sm leading-6 text-muted-foreground">
                LumenFlow lets you create a Testnet USDC invoice, receive payment from a client, and automatically split the funds among predefined recipients.
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <section id="escrow-section" className="order-4 mt-8 scroll-mt-20 animate-in fade-in slide-in-from-bottom-2 duration-500 [animation-delay:300ms]">
        <Card className="rounded-3xl border border-border/80 bg-card/90 shadow-[var(--surface-shadow-card)] backdrop-blur-sm">
          <CardContent className="space-y-4 px-6 py-6 sm:px-7">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">Testnet escrow activity</p>
                <p className="text-sm leading-6 text-muted-foreground">
                  {wallet.connected ? "Escrows associated with your connected wallet." : "Connect a wallet to view your escrow records."}
                </p>
              </div>
              <Badge variant="outline" className="w-fit border-border bg-secondary/45 px-3 py-1 text-sm text-secondary-foreground">
                {escrowVaultRead.configured ? "Configured" : "Not configured"}
              </Badge>
            </div>
            <Separator className="bg-border/70" />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-border/80 bg-secondary/35 px-4 py-4">
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Onchain escrows</p>
                <p className="mt-2 text-3xl font-semibold text-foreground">
                  {wallet.connected && escrowVaultRead.loading ? "..." : wallet.connected ? escrowVaultRead.count ?? "--" : "--"}
                </p>
              </div>
              <div className="rounded-2xl border border-border/80 bg-secondary/35 px-4 py-4 text-sm leading-6 text-muted-foreground">
                {escrowVaultRead.error
                  ? escrowVaultRead.error
                  : escrowVaultRead.configured
                    ? escrowVaultRead.loading
                      ? "Reading the live escrow contract on Stellar Testnet..."
                      : escrowVaultRead.latest
                        ? "Latest escrow record is being read live from the deployed contract and shown below."
                      : wallet.connected ? "No escrow activity is associated with this wallet yet." : "Connect a wallet to view personal escrow activity."
                    : "Add NEXT_PUBLIC_ESCROW_VAULT_CONTRACT_ID to enable the live escrow contract read path."}
              </div>
            </div>

            <div className="rounded-2xl border border-border/80 bg-secondary/35 px-4 py-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Latest escrow</p>
                  <p className="mt-1 text-sm text-muted-foreground">Most recent readable escrow from the contract.</p>
                </div>
                {escrowVaultRead.latest ? (
                  <Badge variant="outline" className="w-fit border-border bg-background/60 px-3 py-1 text-sm text-foreground capitalize">
                    {escrowVaultRead.latest.status}
                  </Badge>
                ) : null}
              </div>

              {wallet.connected && escrowVaultRead.latest ? (
                <div className="mt-4 grid gap-3 sm:grid-cols-2 text-sm">
                  <div>
                    <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Escrow ID</p>
                    <p className="mt-1 font-medium text-foreground">#{escrowVaultRead.latest.id}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Amount</p>
                    <p className="mt-1 font-medium text-foreground">{escrowVaultRead.latest.amount} XLM</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Payer</p>
                    <p className="mt-1 font-medium text-foreground">{truncateAddress(escrowVaultRead.latest.payer)}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Payee</p>
                    <p className="mt-1 font-medium text-foreground">{truncateAddress(escrowVaultRead.latest.payee)}</p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Memo</p>
                    <p className="mt-1 font-medium text-foreground">{escrowVaultRead.latest.memo || "No memo"}</p>
                  </div>

                  {escrowVaultRead.latest.status === "created" ? (
                    <div className="sm:col-span-2 mt-3 pt-3 border-t border-border/50 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="text-xs text-muted-foreground">
                        {wallet.connected && wallet.publicKey === escrowVaultRead.latest.payer ? (
                          <span className="text-emerald-400 font-medium flex items-center gap-1">
                            <ShieldCheck className="h-3.5 w-3.5 inline text-emerald-400" />
                            You are the payer of this escrow. You can release or refund funds.
                          </span>
                        ) : (
                          <span>
                            Connected wallet must be the payer (
                            <span className="font-mono text-foreground">{truncateAddress(escrowVaultRead.latest.payer)}</span>) to release or refund.
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={!wallet.connected || wallet.publicKey !== escrowVaultRead.latest.payer || actionLoading !== null}
                          onClick={() => escrowVaultRead.latest && void handleRefundEscrow(escrowVaultRead.latest)}
                          className="h-8 rounded-full border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 text-xs cursor-pointer"
                        >
                          {actionLoading === "refund" ? (
                            <Loader2 className="mr-1.5 h-3 w-3 animate-spin" />
                          ) : (
                            <RotateCcw className="mr-1.5 h-3 w-3" />
                          )}
                          Refund Escrow
                        </Button>

                        <Button
                          type="button"
                          size="sm"
                          disabled={!wallet.connected || wallet.publicKey !== escrowVaultRead.latest.payer || actionLoading !== null}
                          onClick={() => escrowVaultRead.latest && void handleReleaseEscrow(escrowVaultRead.latest)}
                          className="h-8 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium cursor-pointer"
                        >
                          {actionLoading === "release" ? (
                            <Loader2 className="mr-1.5 h-3 w-3 animate-spin" />
                          ) : (
                            <ShieldCheck className="mr-1.5 h-3 w-3" />
                          )}
                          Release Escrow
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className="mt-4 text-sm leading-6 text-muted-foreground">
                  {!wallet.connected
                    ? "Public contract data is available for reviewers; personal records appear after wallet connection."
                    : escrowVaultRead.configured
                    ? escrowVaultRead.loading
                      ? "Loading the most recent escrow record..."
                      : "No readable escrow record yet."
                    : "Escrow detail view will appear automatically after contract config is set."}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </section>

      <section id="payment-section" className="order-5 mt-8 scroll-mt-20 animate-in fade-in slide-in-from-bottom-2 duration-500 [animation-delay:350ms]">
        <SendPaymentForm
          wallet={wallet}
          form={form}
          tx={tx}
          isConfirming={isConfirmingTransaction}
          onChange={(patch) => setForm((current) => ({ ...current, ...patch }))}
          onSubmit={handleSubmit}
          onConfirm={handleConfirmSubmit}
          onCancelConfirmation={handleCancelConfirmation}
          lastSuccessfulRecipient={tx.status === "success" ? tx.recipient : null}
        />
      </section>

      <TransactionStatusModal tx={tx} open={isTransactionModalOpen} onOpenChange={setIsTransactionModalOpen} onCheckStatus={handleCheckTransactionStatus} />

      <section id="invoice-section" className="order-2 mt-8 scroll-mt-20 animate-in fade-in slide-in-from-bottom-2 duration-500 [animation-delay:200ms]">
        <InvoiceReadinessChecklist tokenConfigured={getInvoiceConfig().ready} />
        <InvoiceBuilder creatorAddress={wallet.publicKey} tokenConfigured={getInvoiceConfig().ready} busy={invoiceBusy} onCreate={handleCreateInvoice} />
      </section>

      <InvoiceActivity refreshTrigger={eventRefreshTrigger} />

      <section id="event-stream-section" className="order-6 mt-8 scroll-mt-20 animate-in fade-in slide-in-from-bottom-2 duration-500 [animation-delay:400ms]">
        <ContractEventFeed refreshTrigger={eventRefreshTrigger} />
      </section>

      <section id="analytics-section" className="order-7 mt-8 scroll-mt-20">
        <AnalyticsCard refreshTrigger={eventRefreshTrigger} />
      </section>

    </main>
  );
}
