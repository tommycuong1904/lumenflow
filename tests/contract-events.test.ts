import { describe, expect, it, vi, beforeEach } from "vitest";
import { nativeToScVal } from "@stellar/stellar-sdk";

// Hoisted fake RPC server so it is safe to reference from vi.mock factories.
const { FakeRpcServer } = vi.hoisted(() => {
  class FakeRpcServer {
    static instance: FakeRpcServer;
    getLatestLedger = vi.fn();
    getEvents = vi.fn();
    queryContract = vi.fn();
    constructor() {
      // Singleton: createSorobanRpcServer() news one up per call.
      if (FakeRpcServer.instance) return FakeRpcServer.instance;
      FakeRpcServer.instance = this;
    }
  }
  return { FakeRpcServer };
});

vi.mock("@stellar/stellar-sdk", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@stellar/stellar-sdk")>();
  return {
    ...actual,
    rpc: {
      ...actual.rpc,
      Server: FakeRpcServer as unknown as typeof actual.rpc.Server,
    },
  };
});

vi.mock("../src/lib/stellar/contract", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/lib/stellar/contract")>();
  return {
    ...actual,
    getEscrowVaultConfig: vi.fn(() => ({
      contractId: "TEST_CONTRACT_ID",
      rpcUrl: "https://test-rpc.example",
      ready: true,
    })),
  };
});

import { getEscrowContractEvents } from "../src/lib/stellar/contract-rpc";

function makeRawEvent(ledger: number, escrowId: number, txHash: string) {
  return {
    id: `event-${ledger}`,
    type: "contract",
    ledger,
    ledgerClosedAt: "",
    transactionIndex: 0,
    operationIndex: 0,
    inSuccessfulContractCall: true,
    txHash,
    contractId: "TEST_CONTRACT_ID",
    topic: [nativeToScVal("invcreate"), nativeToScVal(escrowId)],
    value: nativeToScVal({
      escrow_id: BigInt(escrowId),
      amount: BigInt(10000000),
      payer: "GPAYER",
      payee: "GPAYEE",
      memo: "test",
      timestamp: BigInt(1700000000),
    }),
  };
}

const LATEST = 100000;

beforeEach(() => {
  vi.clearAllMocks();
  FakeRpcServer.instance = new FakeRpcServer();
  FakeRpcServer.instance.getLatestLedger.mockResolvedValue({ sequence: LATEST });
  FakeRpcServer.instance.getEvents.mockResolvedValue({ events: [], cursor: "" });
});

function getServer() {
  const s = FakeRpcServer.instance;
  if (!s) throw new Error("no server instance");
  return s;
}

describe("getEscrowContractEvents chunked backward scan", () => {
  it("returns events from an older chunk when the newest 10k ledgers have none", async () => {
    const server = getServer();
    server.getEvents.mockImplementation(async (req: Record<string, unknown>) => {
      if (req.startLedger === 90001) return { events: [], cursor: "" }; // newest chunk: empty
      if (req.startLedger === 80001) {
        return { events: [makeRawEvent(85000, 7, "tx-a"), makeRawEvent(86000, 8, "tx-b")], cursor: "" };
      }
      return { events: [], cursor: "" };
    });

    const result = await getEscrowContractEvents({ limit: 30, lookbackLedgers: 20000 });

    expect(result.length).toBe(2);
    // newest-first across chunks: the 86000 event must come first
    expect(result[0].ledger).toBe(86000);
    expect(result[1].ledger).toBe(85000);
    // should not have scanned past the oldestBoundary (2 chunks total)
    expect(server.getEvents).toHaveBeenCalledTimes(2);
  });

  it("preserves newest-first ordering when events span multiple chunks", async () => {
    const server = getServer();
    server.getEvents.mockImplementation(async (req: Record<string, unknown>) => {
      if (req.startLedger === 90001) return { events: [makeRawEvent(95000, 1, "tx-new")], cursor: "" };
      if (req.startLedger === 80001) return { events: [makeRawEvent(85000, 2, "tx-old")], cursor: "" };
      return { events: [], cursor: "" };
    });

    const result = await getEscrowContractEvents({ limit: 30, lookbackLedgers: 20000 });

    expect(result.map((e) => e.ledger)).toEqual([95000, 85000]);
  });

  it("stops scanning once the requested limit is reached", async () => {
    const server = getServer();
    server.getEvents.mockImplementation(async (req: Record<string, unknown>) => {
      if (req.startLedger === 90001) {
        return { events: [makeRawEvent(99000, 1, "tx-1"), makeRawEvent(99500, 2, "tx-2")], cursor: "" };
      }
      return { events: [], cursor: "" };
    });

    const result = await getEscrowContractEvents({ limit: 2, lookbackLedgers: 20000 });

    expect(result.map((e) => e.ledger)).toEqual([99500, 99000]);
    expect(server.getEvents).toHaveBeenCalledTimes(1);
  });

  it("returns an empty array when no events exist in the window", async () => {
    const result = await getEscrowContractEvents({ limit: 30, lookbackLedgers: 20000 });
    expect(result).toEqual([]);
  });
});
