import { KpiCards } from "@/components/dashboard/kpi-cards";
import { Card } from "@/components/ui/card";
import { calculateKpis, getActiveShipments } from "@/lib/queries";

export default async function DashboardPage() {
  const kpis = calculateKpis(await getActiveShipments());

  return (
    <>
      <header className="w-full border-b bg-card">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <h1 className="text-2xl font-bold tracking-tight">SAR Logistics Dashboard</h1>
          <p className="text-sm text-muted-foreground">Freight Forwarding Analytics</p>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <KpiCards kpis={kpis} />

        {/* Chart placeholders, to be replaced by real charts. */}
        <section aria-label="Charts" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {["Chart 1", "Chart 2", "Chart 3", "Chart 4"].map((name) => (
            <Card
              key={name}
              className="h-72 items-center justify-center border-dashed text-sm text-muted-foreground"
            >
              {name} coming soon
            </Card>
          ))}
        </section>
      </main>
    </>
  );
}
