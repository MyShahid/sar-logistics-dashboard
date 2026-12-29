import { cn } from "@/lib/utils";

/** The width and side padding every page shares, so content never shifts between pages. */
const WIDTH = "mx-auto w-full max-w-7xl px-6";

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description: React.ReactNode;
  /** Actions, or anything that belongs under the title. */
  children?: React.ReactNode;
}) {
  return (
    <header className="border-b bg-card">
      <div className={cn(WIDTH, "flex min-h-28 flex-wrap items-center justify-between gap-3 py-6")}>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        {children}
      </div>
    </header>
  );
}

export function PageMain({ className, children }: { className?: string; children: React.ReactNode }) {
  // min-w-0 keeps wide tables and boards scrolling inside their own containers.
  return <main className={cn(WIDTH, "space-y-6 py-8 *:min-w-0", className)}>{children}</main>;
}
