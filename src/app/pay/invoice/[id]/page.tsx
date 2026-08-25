import { InvoicePaymentPage } from "@/components/InvoicePaymentPage";

export default async function InvoiceRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <InvoicePaymentPage invoiceId={id} />;
}
