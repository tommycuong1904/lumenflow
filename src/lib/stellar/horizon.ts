import { Asset, BASE_FEE, Horizon, Networks, Operation, TransactionBuilder } from "@stellar/stellar-sdk";
import { HORIZON_URL, TESTNET_USDC_ISSUER } from "./constants";

const server = new Horizon.Server(HORIZON_URL);

export async function getAccount(publicKey: string) {
  return server.loadAccount(publicKey);
}

export async function checkAccountFunded(publicKey: string): Promise<boolean> {
  try {
    await getAccount(publicKey);
    return true;
  } catch {
    return false;
  }
}

export async function getXlmBalance(publicKey: string): Promise<{ funded: boolean; xlm: string | null }> {
  try {
    const account = await getAccount(publicKey);
    const nativeBalance = account.balances.find((balance) => balance.asset_type === "native");

    return {
      funded: true,
      xlm: nativeBalance?.balance ?? null,
    };
  } catch {
    return {
      funded: false,
      xlm: null,
    };
  }
}

export async function hasTestnetUsdcTrustline(publicKey: string): Promise<boolean> {
  try {
    const account = await getAccount(publicKey);
    return account.balances.some(
      (balance) => "asset_code" in balance && balance.asset_code === "USDC" && balance.asset_issuer === TESTNET_USDC_ISSUER,
    );
  } catch {
    return false;
  }
}

export async function createTestnetUsdcTrustlineTransactionXdr(publicKey: string) {
  const sourceAccount = await getAccount(publicKey);
  const transaction = new TransactionBuilder(sourceAccount, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(Operation.changeTrust({ asset: new Asset("USDC", TESTNET_USDC_ISSUER) }))
    .setTimeout(30)
    .build();
  return transaction.toXDR();
}

export async function submitTransactionXdr(signedTxXdr: string) {
  const transaction = TransactionBuilder.fromXDR(signedTxXdr, Networks.TESTNET);
  return server.submitTransaction(transaction);
}
