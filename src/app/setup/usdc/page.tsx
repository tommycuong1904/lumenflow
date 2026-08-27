import { UsdcTrustlineSetup } from "@/components/UsdcTrustlineSetup";

export default async function UsdcSetupPage({ searchParams }: { searchParams: Promise<{ address?: string }> }) {
  const params = await searchParams;
  return <UsdcTrustlineSetup initialAddress={params.address ?? ""} />;
}
