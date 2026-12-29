import { PageHeader, PageMain } from "@/components/layout/page-shell";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <>
      <PageHeader title="SAR Logistics Dashboard" description="Freight Forwarding Analytics" />
      <PageMain>
        <p role="status" className="sr-only">Loading dashboard</p>
        <Skeleton className="h-32 rounded-xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Skeleton className="h-40 rounded-xl sm:col-span-2" />
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-40 rounded-xl" />
          ))}
          <Skeleton className="h-40 rounded-xl sm:col-span-2" />
        </div>
        <Skeleton className="h-96 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </PageMain>
    </>
  );
}
