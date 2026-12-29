import { DashboardView } from "@/components/dashboard/dashboard-view";
import { getDashboardShipments } from "@/lib/queries";

export default async function DashboardPage() {
  const shipments = await getDashboardShipments();

  return (
    <>
      <header className="w-full border-b bg-card">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <h1 className="text-2xl font-bold tracking-tight">SAR Logistics Dashboard</h1>
          <p className="text-sm text-muted-foreground">Freight Forwarding Analytics</p>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <DashboardView shipments={shipments} />
      </main>
    </>
  );
}
