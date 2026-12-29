"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, FileSearch, LayoutDashboard, Menu, Ship, Users } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/report", label: "Data Quality Report", icon: FileSearch },
  { href: "/enquiries", label: "Enquiry Tracker", icon: Users },
  { href: "/ai-log", label: "AI Log", icon: Bot },
];

function Brand() {
  return (
    <span className="flex items-center gap-2.5 text-lg font-bold">
      <Ship aria-hidden className="size-6 text-sidebar-primary" />
      SAR Transport
    </span>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <ul className="space-y-1 px-3">
      {LINKS.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-r-md border-l-[3px] px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                active
                  ? "border-sidebar-primary bg-sidebar-accent text-white"
                  : "border-transparent text-slate-300 hover:bg-sidebar-accent hover:text-white",
              )}
            >
              <Icon aria-hidden className="size-4 shrink-0" />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** A fixed sidebar on desktop; a top bar with a slide-in drawer below `lg`. */
export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-sidebar text-sidebar-foreground lg:flex">
        <div className="px-6 py-6">
          <Brand />
        </div>
        <nav aria-label="Main">
          <NavLinks />
        </nav>
      </aside>

      <header className="sticky top-0 z-40 flex h-14 items-center justify-between bg-sidebar px-4 text-sidebar-foreground lg:hidden">
        <Brand />
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            aria-label="Menu"
            className="rounded-md p-2 outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          >
            <Menu aria-hidden className="size-5" />
          </SheetTrigger>
          <SheetContent
            side="left"
            aria-describedby={undefined}
            className="w-64 gap-6 border-0 bg-sidebar pt-5 text-sidebar-foreground"
          >
            <SheetTitle className="px-6 text-sidebar-foreground">
              <Brand />
            </SheetTitle>
            <nav aria-label="Main">
              <NavLinks onNavigate={() => setOpen(false)} />
            </nav>
          </SheetContent>
        </Sheet>
      </header>
    </>
  );
}
