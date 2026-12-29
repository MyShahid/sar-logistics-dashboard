"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { EnquiriesTable } from "@/components/enquiries/enquiries-table";
import { EnquiryForm } from "@/components/enquiries/enquiry-form";
import { PipelineBoard } from "@/components/enquiries/pipeline-board";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { fetchEnquiries, updateEnquiryStage } from "@/lib/enquiry-actions";
import type { Enquiry, EnquiryStage } from "@/lib/types";

const VIEWS = [
  { id: "board", label: "Pipeline Board" },
  { id: "table", label: "Table View" },
] as const;

export default function EnquiriesPage() {
  const [enquiries, setEnquiries] = useState<Enquiry[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [view, setView] = useState<(typeof VIEWS)[number]["id"]>("board");
  // `session` remounts the form each time it opens, so no values carry over.
  const [form, setForm] = useState<{ open: boolean; enquiry: Enquiry | null; session: number }>({
    open: false,
    enquiry: null,
    session: 0,
  });
  const opener = useRef<HTMLElement | null>(null);
  const latestLoad = useRef(0);
  const pendingMoves = useRef(0);
  const moveQueue = useRef(Promise.resolve());

  const load = useCallback(async () => {
    const id = ++latestLoad.current;
    try {
      const rows = await fetchEnquiries();
      // A newer load, or a move still saving, makes this result stale.
      if (id !== latestLoad.current || pendingMoves.current > 0) return;
      setEnquiries(rows);
      setLoadError(null);
    } catch (error) {
      if (id === latestLoad.current) setLoadError((error as Error).message);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function setStage(id: string, from: EnquiryStage, to: EnquiryStage) {
    setEnquiries(
      (rows) =>
        rows?.map((row) => (row.id === id && row.stage === from ? { ...row, stage: to } : row)) ??
        null,
    );
  }

  /** Moves the card at once, then saves; a failed save moves it back. */
  function moveStage({ id, stage: previous }: Enquiry, stage: EnquiryStage) {
    pendingMoves.current += 1;
    latestLoad.current += 1;
    setStage(id, previous, stage);

    // One write at a time, so quick successive moves are saved in order.
    moveQueue.current = moveQueue.current.then(async () => {
      try {
        await updateEnquiryStage(id, stage);
      } catch (error) {
        setStage(id, stage, previous);
        toast.error("Could not move the enquiry", { description: (error as Error).message });
      } finally {
        pendingMoves.current -= 1;
      }
      await load();
    });
  }

  function openForm(enquiry: Enquiry | null) {
    opener.current = document.activeElement as HTMLElement | null;
    setForm(({ session }) => ({ open: true, enquiry, session: session + 1 }));
  }

  // The dialog has no trigger element, so return focus to whatever opened it.
  function restoreFocus(event: Event) {
    event.preventDefault();
    const element = opener.current;
    if (element?.isConnected) return element.focus();
    // The card or row was re-created, e.g. after changing stage.
    const id = element?.dataset.enquiryId;
    if (id) document.querySelector<HTMLElement>(`[data-enquiry-id="${id}"]`)?.focus();
  }

  return (
    <>
      <header className="w-full border-b bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-6 sm:px-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Enquiry Tracker</h1>
            <p className="text-sm text-muted-foreground">Freight enquiries through the sales pipeline</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <div role="group" aria-label="View" className="flex rounded-lg border p-0.5">
              {VIEWS.map(({ id, label }) => (
                <Button
                  key={id}
                  size="sm"
                  variant={view === id ? "secondary" : "ghost"}
                  aria-pressed={view === id}
                  onClick={() => setView(id)}
                >
                  {label}
                </Button>
              ))}
            </div>
            <Button onClick={() => openForm(null)}>
              <Plus aria-hidden />
              New Enquiry
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-3 px-4 py-6 sm:px-6">
        {loadError && (
          <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
            Could not load enquiries: {loadError}
            <Button size="sm" variant="outline" onClick={() => void load()}>
              Retry
            </Button>
          </div>
        )}
        {enquiries === null ? (
          !loadError && <p className="text-sm text-muted-foreground">Loading enquiries…</p>
        ) : view === "board" ? (
          <PipelineBoard enquiries={enquiries} onStageChange={moveStage} onOpen={openForm} />
        ) : (
          <EnquiriesTable enquiries={enquiries} onOpen={openForm} />
        )}
      </main>

      <EnquiryForm
        key={form.session}
        open={form.open}
        enquiry={form.enquiry}
        onClose={() => setForm((current) => ({ ...current, open: false }))}
        onSaved={() => void load()}
        onCloseAutoFocus={restoreFocus}
      />
      <Toaster richColors />
    </>
  );
}
