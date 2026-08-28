import { Address, BASE_FEE, Contract, Horizon, Networks, TransactionBuilder, rpc, scValToNative, xdr } from "@stellar/stellar-sdk";

import type { CreateEscrowVaultInput, CreateInvoiceInput, CreatePaymentIntentInput, EscrowContractEvent, EscrowVaultRecord, InvoiceRecord, PaymentIntentRecord } from "./contract";
import { getEscrowVaultConfig, getInvoiceConfig, getPaymentIntentConfig } from "./contract";
import { HORIZON_URL } from "./constants";
import { buildCreateEscrowVaultArgs, buildCreateInvoiceArgs, buildCreatePaymentIntentArgs, buildFundInvoiceArgs, buildRefundEscrowVaultArgs, buildReleaseEscrowVaultArgs, buildReleaseInvoiceArgs } from "./contract-payload";

export type ContractSubmitStatus = "missing_contract" | "pending" | "success" | "error";

export function createSorobanRpcServer() {
  const { rpcUrl } = getPaymentIntentConfig();
  return new rpc.Server(rpcUrl);
}

export async function getInvoiceTokenBalance(publicKey: string) {
  const { tokenId, ready } = getInvoiceConfig();
  if (!ready) throw new Error("Invoice token is not configured.");

  const server = createSorobanRpcServer();
  const horizonAccount = await new Horizon.Server(HORIZON_URL).loadAccount(publicKey);
  const classicUsdc = horizonAccount.balances.find(
    (balance) => "asset_code" in balance && balance.asset_code === "USDC",
  );
  if (classicUsdc && "balance" in classicUsdc) {
    return classicUsdc.balance;
  }
  const sourceAccount = horizonAccount;
  const token = new Contract(tokenId);
  const transaction = new TransactionBuilder(sourceAccount, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(token.call("balance", new Address(publicKey).toScVal()))
    .setTimeout(30)
    .build();
  const simulation = await server.simulateTransaction(transaction);

  if ("error" in simulation || !simulation.result?.retval) {
    throw new Error("Could not read the Testnet USDC balance.");
  }

  return formatTokenAmount(scValToNative(simulation.result.retval) as bigint | number | string);
}

export async function getSorobanLatestLedger() {
  return createSorobanRpcServer().getLatestLedger();
}

export async function getSorobanTransaction(hash: string) {
  return createSorobanRpcServer().getTransaction(hash);
}

export async function getContractSubmitStatus(hash: string): Promise<ContractSubmitStatus> {
  if (!hash.trim()) {
    return "error";
  }

  const result = await getSorobanTransaction(hash);
  const status = String(result.status ?? "").toUpperCase();

  if (status === "SUCCESS") {
    return "success";
  }

  if (status === "NOT_FOUND") {
    return "pending";
  }

  return "error";
}

export async function createPaymentIntentTransactionXdr(sourcePublicKey: string, input: CreatePaymentIntentInput) {
  const { contractId, ready } = getPaymentIntentConfig();

  if (!ready) {
    throw new Error("Contract mode is not configured.");
  }

  const server = createSorobanRpcServer();
  const sourceAccount = await server.getAccount(sourcePublicKey);
  const contract = new Contract(contractId);

  const tx = new TransactionBuilder(sourceAccount, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(contract.call("create_payment", ...buildCreatePaymentIntentArgs(sourcePublicKey, input)))
    .setTimeout(30)
    .build();

  const prepared = await server.prepareTransaction(tx);
  return prepared.toXDR();
}

export async function createEscrowVaultTransactionXdr(sourcePublicKey: string, input: CreateEscrowVaultInput) {
  const { contractId, ready } = getEscrowVaultConfig();

  if (!ready) {
    throw new Error("Escrow vault contract is not configured.");
  }

  const server = createSorobanRpcServer();
  const sourceAccount = await server.getAccount(sourcePublicKey);
  const contract = new Contract(contractId);

  const tx = new TransactionBuilder(sourceAccount, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(contract.call("create_escrow", ...buildCreateEscrowVaultArgs(sourcePublicKey, input)))
    .setTimeout(30)
    .build();

  const prepared = await server.prepareTransaction(tx);
  return prepared.toXDR();
}

export async function createReleaseEscrowVaultTransactionXdr(sourcePublicKey: string, escrowId: string | number) {
  const { contractId, ready } = getEscrowVaultConfig();

  if (!ready) {
    throw new Error("Escrow vault contract is not configured.");
  }

  const server = createSorobanRpcServer();
  const sourceAccount = await server.getAccount(sourcePublicKey);
  const contract = new Contract(contractId);

  const tx = new TransactionBuilder(sourceAccount, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(contract.call("release_escrow", ...buildReleaseEscrowVaultArgs(escrowId, sourcePublicKey)))
    .setTimeout(30)
    .build();

  const prepared = await server.prepareTransaction(tx);
  return prepared.toXDR();
}

export async function createRefundEscrowVaultTransactionXdr(sourcePublicKey: string, escrowId: string | number) {
  const { contractId, ready } = getEscrowVaultConfig();

  if (!ready) {
    throw new Error("Escrow vault contract is not configured.");
  }

  const server = createSorobanRpcServer();
  const sourceAccount = await server.getAccount(sourcePublicKey);
  const contract = new Contract(contractId);

  const tx = new TransactionBuilder(sourceAccount, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(contract.call("refund_escrow", ...buildRefundEscrowVaultArgs(escrowId, sourcePublicKey)))
    .setTimeout(30)
    .build();

  const prepared = await server.prepareTransaction(tx);
  return prepared.toXDR();
}

export async function createInvoiceTransactionXdr(sourcePublicKey: string, input: CreateInvoiceInput) {
  const { contractId, tokenId, ready } = getInvoiceConfig();
  if (!ready) throw new Error("Invoice contract or token is not configured.");

  const server = createSorobanRpcServer();
  const sourceAccount = await server.getAccount(sourcePublicKey);
  const contract = new Contract(contractId);
  const tx = new TransactionBuilder(sourceAccount, { fee: BASE_FEE, networkPassphrase: Networks.TESTNET })
    .addOperation(contract.call("create_invoice", ...buildCreateInvoiceArgs(sourcePublicKey, tokenId, input)))
    .setTimeout(30)
    .build();

  return (await server.prepareTransaction(tx)).toXDR();
}

export async function createFundInvoiceTransactionXdr(sourcePublicKey: string, invoiceId: string, amount: string) {
  const { contractId, ready } = getInvoiceConfig();
  if (!ready) throw new Error("Invoice contract or token is not configured.");

  const server = createSorobanRpcServer();
  const sourceAccount = await server.getAccount(sourcePublicKey);
  const contract = new Contract(contractId);
  const tx = new TransactionBuilder(sourceAccount, { fee: BASE_FEE, networkPassphrase: Networks.TESTNET })
    .addOperation(contract.call("fund_invoice", ...buildFundInvoiceArgs(invoiceId, sourcePublicKey, amount)))
    .setTimeout(30)
    .build();

  return (await server.prepareTransaction(tx)).toXDR();
}

export async function createReleaseInvoiceTransactionXdr(sourcePublicKey: string, invoiceId: string) {
  const { contractId, ready } = getInvoiceConfig();
  if (!ready) throw new Error("Invoice contract or token is not configured.");

  const server = createSorobanRpcServer();
  const sourceAccount = await server.getAccount(sourcePublicKey);
  const contract = new Contract(contractId);
  const tx = new TransactionBuilder(sourceAccount, { fee: BASE_FEE, networkPassphrase: Networks.TESTNET })
    .addOperation(contract.call("confirm_and_release", ...buildReleaseInvoiceArgs(invoiceId, sourcePublicKey)))
    .setTimeout(30)
    .build();

  return (await server.prepareTransaction(tx)).toXDR();
}

const TRANSACTION_POLL_INTERVAL_MS = 1500;
const TRANSACTION_POLL_MAX_ATTEMPTS = 30;

/**
 * Soroban RPC does not index a submitted transaction instantly. Right after
 * `sendTransaction`, `getTransaction` legitimately returns NOT_FOUND for a
 * few seconds while the ledger ingests it. Treat NOT_FOUND as "still
 * pending" and poll until we see a terminal status (SUCCESS/FAILED) or run
 * out of attempts, instead of surfacing NOT_FOUND as an error on the first check.
 */
export async function waitForSorobanTransaction(hash: string) {
  let lastResult = await getSorobanTransaction(hash);

  for (let attempt = 1; attempt < TRANSACTION_POLL_MAX_ATTEMPTS; attempt += 1) {
    const status = String(lastResult.status ?? "").toUpperCase();

    if (status !== "NOT_FOUND") {
      return lastResult;
    }

    await new Promise((resolve) => setTimeout(resolve, TRANSACTION_POLL_INTERVAL_MS));
    lastResult = await getSorobanTransaction(hash);
  }

  return lastResult;
}

export async function submitSignedContractTransaction(signedTxXdr: string) {
  const server = createSorobanRpcServer();
  const transaction = TransactionBuilder.fromXDR(signedTxXdr, Networks.TESTNET);
  return server.sendTransaction(transaction);
}

function formatTokenAmount(value: bigint | number | string) {
  const stroops = BigInt(value);
  const scale = BigInt(10_000_000);
  const whole = stroops / scale;
  const fraction = stroops % scale;
  const fractionText = fraction.toString().padStart(7, "0").replace(/0+$/, "");

  return fractionText ? `${whole.toString()}.${fractionText}` : whole.toString();
}

/**
 * Soroban SDK serializes fieldless Rust enums (e.g. `PaymentStatus::Pending`)
 * as `{ tag: "Pending", values: [] }` over RPC, not as a plain string.
 * `String(raw.status)` on that object always yields the useless
 * "[object Object]" — pull the `tag` out explicitly instead.
 */
function normalizeContractStatus(status: unknown): string {
  if (status && typeof status === "object" && "tag" in status) {
    return String((status as { tag: unknown }).tag);
  }
  return String(status ?? "");
}

function normalizePaymentRecord(value: unknown): PaymentIntentRecord {
  const raw = value as {
    id: bigint | number | string;
    creator: string;
    recipient: string;
    amount: bigint | number | string;
    status: unknown;
  };

  return {
    id: String(raw.id),
    creator: String(raw.creator),
    recipient: String(raw.recipient),
    amount: formatTokenAmount(raw.amount),
    status: normalizeContractStatus(raw.status).toLowerCase() as PaymentIntentRecord["status"],
  };
}

function normalizeEscrowVaultRecord(value: unknown): EscrowVaultRecord {
  const raw = value as {
    id: bigint | number | string;
    payer: string;
    payee: string;
    amount: bigint | number | string;
    memo?: string;
    status: unknown;
    created_at: bigint | number | string;
    updated_at: bigint | number | string;
  };

  return {
    id: String(raw.id),
    payer: String(raw.payer),
    payee: String(raw.payee),
    amount: formatTokenAmount(raw.amount),
    memo: String(raw.memo ?? ""),
    status: normalizeContractStatus(raw.status).toLowerCase() as EscrowVaultRecord["status"],
    createdAt: Number(raw.created_at),
    updatedAt: Number(raw.updated_at),
  };
}

export async function getPaymentIntentRecord(id: string) {
  const { contractId, ready } = getPaymentIntentConfig();

  if (!ready) {
    throw new Error("Contract mode is not configured.");
  }

  const server = createSorobanRpcServer();
  const response = await server.queryContract(contractId, "get_payment", { id: Number(id) }, Networks.TESTNET);
  return normalizePaymentRecord(response.result);
}

export async function getEscrowVaultCount() {
  const { contractId, ready } = getEscrowVaultConfig();

  if (!ready) {
    return null;
  }

  const server = createSorobanRpcServer();
  const response = await server.queryContract(contractId, "get_escrow_count", {}, Networks.TESTNET);
  const result = response.result;

  if (typeof result === "number") {
    return result;
  }

  if (typeof result === "bigint") {
    return Number(result);
  }

  return Number(scValToNative(result));
}

export async function getEscrowVaultRecord(id: string) {
  const { contractId, ready } = getEscrowVaultConfig();

  if (!ready) {
    return null;
  }

  const server = createSorobanRpcServer();
  const response = await server.queryContract(contractId, "get_escrow", { id: Number(id) }, Networks.TESTNET);
  return normalizeEscrowVaultRecord(response.result);
}

function normalizeInvoiceRecord(value: unknown): InvoiceRecord {
  const raw = value as {
    id: bigint | number | string;
    creator: string;
    payer: string;
    token: string;
    total_amount: bigint | number | string;
    recipients: Array<{ address: string; basis_points: number }>;
    memo: string;
    status: unknown;
    created_at: bigint | number | string;
    updated_at: bigint | number | string;
  };

  return {
    id: String(raw.id),
    creator: String(raw.creator),
    payer: String(raw.payer),
    token: String(raw.token),
    totalAmount: formatTokenAmount(raw.total_amount),
    recipients: (raw.recipients ?? []).map((recipient) => ({
      address: String(recipient.address),
      basisPoints: Number(recipient.basis_points),
    })),
    memo: String(raw.memo ?? ""),
    status: normalizeContractStatus(raw.status).toLowerCase() as InvoiceRecord["status"],
    createdAt: Number(raw.created_at),
    updatedAt: Number(raw.updated_at),
  };
}

export async function getInvoiceRecord(id: string) {
  const { contractId, ready } = getInvoiceConfig();
  if (!ready) return null;

  const server = createSorobanRpcServer();
  const response = await server.queryContract(contractId, "get_invoice", { id: Number(id) }, Networks.TESTNET);
  return normalizeInvoiceRecord(response.result);
}

export async function getInvoiceCount() {
  const { contractId, ready } = getInvoiceConfig();
  if (!ready) return null;
  const server = createSorobanRpcServer();
  const response = await server.queryContract(contractId, "get_invoice_count", {}, Networks.TESTNET);
  const result = response.result;
  if (typeof result === "number" || typeof result === "bigint" || typeof result === "string") {
    return Number(result);
  }
  if (result && typeof result === "object" && "switch" in result && typeof result.switch === "function") {
    return Number(scValToNative(result));
  }
  return Number(result ?? 0);
}

function parseScValSafely(val: unknown): unknown {
  if (!val) return null;
  if (typeof val === "string") {
    try {
      return scValToNative(xdr.ScVal.fromXDR(val, "base64"));
    } catch {
      return val;
    }
  }
  try {
    return scValToNative(val as xdr.ScVal);
  } catch {
    return val;
  }
}

function parseRawEscrowEvent(rawEvent: rpc.Api.EventResponse, idx: number): EscrowContractEvent {
  let topicName = "unknown";
  let eventEscrowId = "";

  try {
    if (Array.isArray(rawEvent.topic)) {
      const parsedTopics = rawEvent.topic.map((t) => parseScValSafely(t));
      if (parsedTopics[0]) {
        topicName = String(parsedTopics[0]).toLowerCase();
        topicName = ({ invcreate: "created", invfund: "funded", invrel: "released" } as Record<string, string>)[topicName] ?? topicName;
      }
      if (parsedTopics[1] !== undefined) {
        eventEscrowId = String(parsedTopics[1]);
      }
    }
  } catch {
    // fallback
  }

  let parsedVal: Record<string, unknown> = {};
  try {
    if (rawEvent.value) {
      parsedVal = (parseScValSafely(rawEvent.value) as Record<string, unknown>) ?? {};
    }
  } catch {
    // fallback
  }

  const escrowId = eventEscrowId || (parsedVal.escrow_id ? String(parsedVal.escrow_id) : String(idx + 1));
  const amount = parsedVal.amount ? formatTokenAmount(parsedVal.amount as bigint | number | string) : "0";
  const payer = String(parsedVal.payer ?? "");
  const payee = String(parsedVal.payee ?? "");
  const memo = String(parsedVal.memo ?? "");
  const rawStatus = parsedVal.status;
  const status = normalizeContractStatus(Array.isArray(rawStatus) ? rawStatus[0] : rawStatus);
  const timestamp = parsedVal.timestamp ? Number(parsedVal.timestamp) : Date.now() / 1000;

  return {
    id: `${rawEvent.txHash}-${idx}`,
    type: (["created", "funded", "released", "refunded"].includes(topicName) ? topicName : "unknown") as EscrowContractEvent["type"],
    escrowId,
    payer,
    payee,
    amount,
    memo,
    status,
    timestamp,
    ledger: rawEvent.ledger,
    txHash: rawEvent.txHash,
  };
}

/**
 * Extract the minimum ledger from a Soroban RPC "range" error message.
 * Returns `null` when the error is not a range error.
 */
function extractRangeLedger(error: unknown): number | null {
  const message = error instanceof Error ? error.message : String(error);
  const match = message.match(/range:\s*(\d+)\s*-\s*(\d+)/i);
  return match ? parseInt(match[1], 10) : null;
}

/**
 * RPC `getEvents` only scans the first ~10k ledgers from `startLedger`
 * regardless of `endLedger`. This function performs a **chunked backward scan**
 * to collect the newest `limit` events across the full retention window.
 *
 * Scan strategy:
 * 1. Start at the latest ledger.
 * 2. Request a chunk of up to `CHUNK_SIZE` (10k) ledgers with a generous per-chunk limit.
 * 3. Events within a chunk are returned in ascending ledger order; reverse them
 *    so within-chunk order is newest-first.
 * 4. Chunks are scanned newest→oldest, so appending chunk results preserves
 *    global newest-first order.
 * 5. Stop when we have enough events or hit the retention boundary.
 * 6. Trim to `targetCount` if we collected more than needed.
 */
export async function getEscrowContractEvents(options?: {
  limit?: number;
  lookbackLedgers?: number;
}): Promise<EscrowContractEvent[]> {
  const { contractId, ready } = getEscrowVaultConfig();
  if (!ready) return [];

  const server = createSorobanRpcServer();
  const latest = await server.getLatestLedger();
  const maxLookback = options?.lookbackLedgers ?? 120_000; // match typical Soroban retention window
  const targetCount = options?.limit ?? 30;
  const CHUNK_SIZE = 10_000;
  const oldestBoundary = Math.max(1, latest.sequence - maxLookback);

  // Hard stop: never scan below the retention floor or 150k ledgers back
  const retentionFloor = Math.max(1, latest.sequence - 150_000);

  // Collected events in newest-first order (across all chunks)
  const collected: rpc.Api.EventResponse[] = [];
  let endLedger = latest.sequence;
  let guard = 0;

  while (collected.length < targetCount && guard < 40) {
    guard += 1;

    const chunkStart = Math.max(oldestBoundary, endLedger - CHUNK_SIZE + 1);
    if (chunkStart >= endLedger) break;

    try {
      // Request a generous per-chunk limit (200) to capture all events in this
      // 10k-ledger window. The escrow contract has at most ~52 events per 10k
      // ledgers, so 200 is more than enough and avoids pagination.
      const response = await server.getEvents({
        startLedger: chunkStart,
        endLedger,
        filters: [{ type: "contract", contractIds: [contractId] }],
        limit: 200,
      });

      if (response.events && response.events.length > 0) {
        // Events are returned in ascending ledger order within the chunk.
        // Reverse to get newest-first within this chunk, then append to the
        // global collection (chunks are scanned newest→oldest).
        const reversed = [...response.events].reverse();
        collected.push(...reversed);
      }

      endLedger = chunkStart - 1;
      if (endLedger < retentionFloor) break;
    } catch (error: unknown) {
      console.warn("getEvents chunk error:", error instanceof Error ? error.message : String(error));
      const rangeMin = extractRangeLedger(error);
      if (rangeMin) {
        // RPC reported a narrower retention window — adapt
        endLedger = rangeMin - 1;
        if (endLedger < retentionFloor) break;
      } else {
        // Non-range error, stop scanning
        break;
      }
    }
  }

  return collected.slice(0, targetCount).map((rawEvent, idx) => parseRawEscrowEvent(rawEvent, idx));
}
