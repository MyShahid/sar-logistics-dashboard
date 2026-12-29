import { PageHeader, PageMain } from "@/components/layout/page-shell";
import { Skeleton } from "@/components/ui/skeleton";

export default function ReportLoading() {
  return (
    <>
      <PageHeader title="Data Quality Report" description="Analysis of the raw shipment records" />
      <PageMain>
        <p role="status" className="sr-only">Loading report</p>
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </PageMain>
    </>
  );
}
