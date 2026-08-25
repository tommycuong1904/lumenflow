export type ProductEvent =
  | "wallet_connected"
  | "invoice_create_started"
  | "invoice_created"
  | "payment_started"
  | "payment_funded"
  | "release_started"
  | "invoice_released"
  | "transaction_failed"
  | "payment_link_copied";

const STORAGE_KEY = "lumenflow_product_analytics";

export function trackProductEvent(event: ProductEvent) {
  if (typeof window === "undefined") return;
  try {
    const current = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}") as Record<string, number>;
    current[event] = (current[event] ?? 0) + 1;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Analytics must never interrupt a payment flow.
  }
}

export function readProductAnalytics() {
  if (typeof window === "undefined") return {} as Record<string, number>;
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}") as Record<string, number>;
  } catch {
    return {} as Record<string, number>;
  }
}
