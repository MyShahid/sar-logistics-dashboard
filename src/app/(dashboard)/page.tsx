import { DashboardView } from "@/components/dashboard/dashboard-view";
import { PageHeader, PageMain } from "@/components/layout/page-shell";
import { getDashboardShipments } from "@/lib/queries";

// Pre-rendered, then refreshed in the background at most hourly.
export const revalidate = 3600;

export default async function DashboardPage() {
  const shipments = await getDashboardShipments();

  return (
    <>
      <PageHeader title="SAR Logistics Dashboard" description="Freight Forwarding Analytics" />
      <PageMain>
        <DashboardView shipments={shipments} />
      </PageMain>
    </>
  );
}
