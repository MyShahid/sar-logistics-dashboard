import { KpiCards } from "@/components/dashboard/kpi-cards";
import { MarginByZone } from "@/components/dashboard/margin-by-zone";
import { ModeDirectionSplit } from "@/components/dashboard/mode-direction-split";
import { RevenueByMonth } from "@/components/dashboard/revenue-by-month";
import { ShipmentsByBranch } from "@/components/dashboard/shipments-by-branch";
import { TopCustomers } from "@/components/dashboard/top-customers";
import {
  calculateKpis,
  getActiveShipments,
  getMarginByZone,
  getModeDirectionSplit,
  getRevenueByMonth,
  getShipmentsByBranch,
  getTopCustomers,
} from "@/lib/queries";

export default async function DashboardPage() {
  const [shipments, byMonth, byBranch, split, topCustomers, byZone] = await Promise.all([
    getActiveShipments(),
    getRevenueByMonth(),
    getShipmentsByBranch(),
    getModeDirectionSplit(),
    getTopCustomers(),
    getMarginByZone(),
  ]);

  return (
    <>
      <header className="w-full border-b bg-card">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <h1 className="text-2xl font-bold tracking-tight">SAR Logistics Dashboard</h1>
          <p className="text-sm text-muted-foreground">Freight Forwarding Analytics</p>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <KpiCards kpis={calculateKpis(shipments)} />

        <RevenueByMonth data={byMonth} />

        {/* min-w-0 lets charts shrink inside grid columns. */}
        <section aria-label="Breakdowns" className="grid grid-cols-1 gap-4 *:min-w-0 lg:grid-cols-2">
          <ShipmentsByBranch data={byBranch} />
          <ModeDirectionSplit data={split} />
          <TopCustomers data={topCustomers} />
          <MarginByZone data={byZone} />
        </section>
      </main>
    </>
  );
}
