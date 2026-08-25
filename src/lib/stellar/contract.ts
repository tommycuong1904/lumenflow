import { SOROBAN_RPC_URL } from "./constants";

export const PAYMENT_INTENT_CONTRACT_ID = process.env.NEXT_PUBLIC_PAYMENT_INTENT_CONTRACT_ID ?? "";
export const ESCROW_VAULT_CONTRACT_ID = process.env.NEXT_PUBLIC_ESCROW_VAULT_CONTRACT_ID ?? "";
export const INVOICE_TOKEN_CONTRACT_ID = process.env.NEXT_PUBLIC_INVOICE_TOKEN_CONTRACT_ID ?? "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA";
export const PAYMENT_INTENT_RPC_URL = process.env.NEXT_PUBLIC_SOROBAN_RPC_URL ?? SOROBAN_RPC_URL;

export type PaymentIntentStatus = "pending" | "completed" | "cancelled";

export type PaymentIntentMode = "native_transfer" | "contract" | "escrow";

export type PaymentIntentRecord = {
  id: string;
  creator: string;
  recipient: string;
  amount: string;
  status: PaymentIntentStatus;
};

export type CreatePaymentIntentInput = {
  recipient: string;
  amount: string;
};

export type CreateEscrowVaultInput = {
  payee: string;
  amount: string;
  memo: string;
};

export type InvoiceRecipient = {
  address: string;
  basisPoints: number;
};

export type CreateInvoiceInput = {
  payer: string;
  totalAmount: string;
  recipients: InvoiceRecipient[];
  memo: string;
};

export type InvoiceStatus = "created" | "funded" | "released";

export type InvoiceRecord = {
  id: string;
  creator: string;
  payer: string;
  token: string;
  totalAmount: string;
  recipients: InvoiceRecipient[];
  memo: string;
  status: InvoiceStatus;
  createdAt: number;
  updatedAt: number;
};

export type EscrowVaultStatus = "created" | "released" | "refunded";

export type EscrowVaultRecord = {
  id: string;
  payer: string;
  payee: string;
  amount: string;
  memo: string;
  status: EscrowVaultStatus;
  createdAt: number;
  updatedAt: number;
};

export type EscrowContractEvent = {
  id: string;
  type: "created" | "funded" | "released" | "refunded" | "unknown";
  escrowId: string;
  payer: string;
  payee: string;
  amount: string;
  memo: string;
  status: string;
  timestamp: number;
  ledger: number;
  txHash: string;
};

export function isPaymentIntentContractConfigured() {
  return PAYMENT_INTENT_CONTRACT_ID.trim().length > 0;
}

export function getPaymentIntentConfig() {
  const contractId = PAYMENT_INTENT_CONTRACT_ID.trim();
  const rpcUrl = PAYMENT_INTENT_RPC_URL.trim();

  return {
    contractId,
    rpcUrl,
    ready: contractId.length > 0 && rpcUrl.length > 0,
  };
}

export function getEscrowVaultConfig() {
  const contractId = ESCROW_VAULT_CONTRACT_ID.trim();
  const rpcUrl = PAYMENT_INTENT_RPC_URL.trim();

  return {
    contractId,
    rpcUrl,
    ready: contractId.length > 0 && rpcUrl.length > 0,
  };
}

export function getInvoiceConfig() {
  const contractId = ESCROW_VAULT_CONTRACT_ID.trim();
  const tokenId = INVOICE_TOKEN_CONTRACT_ID.trim();
  const rpcUrl = PAYMENT_INTENT_RPC_URL.trim();

  return {
    contractId,
    tokenId,
    rpcUrl,
    ready: contractId.length > 0 && tokenId.length > 0 && rpcUrl.length > 0,
  };
}
