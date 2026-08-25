import { Address, nativeToScVal, xdr } from "@stellar/stellar-sdk";

import type { CreateEscrowVaultInput, CreateInvoiceInput, CreatePaymentIntentInput } from "./contract";

export function toPaymentAmount(amount: string) {
  return BigInt(Math.round(Number(amount) * 10_000_000));
}

export function buildCreatePaymentIntentArgs(creatorAddress: string, payload: CreatePaymentIntentInput) {
  return [
    new Address(creatorAddress).toScVal(),
    new Address(payload.recipient).toScVal(),
    nativeToScVal(toPaymentAmount(payload.amount), { type: "i128" }),
  ];
}

export function buildGetPaymentIntentArgs(id: string) {
  return [nativeToScVal(BigInt(id), { type: "u64" })];
}

export function buildCreateEscrowVaultArgs(payerAddress: string, payload: CreateEscrowVaultInput) {
  return [
    new Address(payerAddress).toScVal(),
    new Address(payload.payee).toScVal(),
    nativeToScVal(toPaymentAmount(payload.amount), { type: "i128" }),
    nativeToScVal(payload.memo, { type: "string" }),
  ];
}

export function buildReleaseEscrowVaultArgs(id: string | number, payerAddress: string) {
  return [
    nativeToScVal(BigInt(id), { type: "u64" }),
    new Address(payerAddress).toScVal(),
  ];
}

export function buildRefundEscrowVaultArgs(id: string | number, payerAddress: string) {
  return [
    nativeToScVal(BigInt(id), { type: "u64" }),
    new Address(payerAddress).toScVal(),
  ];
}

function recipientShareToScVal(address: string, basisPoints: number) {
  return xdr.ScVal.scvMap([
    new xdr.ScMapEntry({
      key: xdr.ScVal.scvSymbol("address"),
      val: new Address(address).toScVal(),
    }),
    new xdr.ScMapEntry({
      key: xdr.ScVal.scvSymbol("basis_points"),
      val: nativeToScVal(basisPoints, { type: "u32" }),
    }),
  ]);
}

export function buildCreateInvoiceArgs(creatorAddress: string, tokenAddress: string, payload: CreateInvoiceInput) {
  return [
    new Address(creatorAddress).toScVal(),
    new Address(payload.payer).toScVal(),
    new Address(tokenAddress).toScVal(),
    nativeToScVal(toPaymentAmount(payload.totalAmount), { type: "i128" }),
    xdr.ScVal.scvVec(payload.recipients.map((recipient) => recipientShareToScVal(recipient.address, recipient.basisPoints))),
    nativeToScVal(payload.memo, { type: "string" }),
  ];
}

export function buildFundInvoiceArgs(id: string | number, payerAddress: string, amount: string) {
  return [
    nativeToScVal(BigInt(id), { type: "u64" }),
    new Address(payerAddress).toScVal(),
    nativeToScVal(toPaymentAmount(amount), { type: "i128" }),
  ];
}

export function buildReleaseInvoiceArgs(id: string | number, payerAddress: string) {
  return [nativeToScVal(BigInt(id), { type: "u64" }), new Address(payerAddress).toScVal()];
}
