"use client";

import { DragDropContext, Draggable, Droppable, type DropResult } from "@hello-pangea/dnd";
import { format, parseISO } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { formatIndianCurrency } from "@/lib/formatters";
import { ENQUIRY_STAGES, type Enquiry, type EnquiryStage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { STAGE_COLUMN_CLASSES } from "./stage-styles";

function CardBody({ enquiry }: { enquiry: Enquiry }) {
  return (
    <>
      <p className="font-medium leading-snug">{enquiry.customer_name}</p>
      <p className="text-sm text-muted-foreground">
        {enquiry.origin} → {enquiry.destination}
      </p>
      <p className="text-lg font-bold tabular-nums">{formatIndianCurrency(enquiry.estimated_value ?? 0)}</p>
      <div className="flex items-center justify-between gap-2">
        <Badge variant="outline">{enquiry.mode}</Badge>
        <time dateTime={enquiry.date} className="text-xs text-muted-foreground">
          {format(parseISO(enquiry.date), "d MMM yyyy")}
        </time>
      </div>
    </>
  );
}

export function PipelineBoard({
  enquiries,
  onStageChange,
  onOpen,
}: {
  enquiries: Enquiry[];
  onStageChange: (enquiry: Enquiry, stage: EnquiryStage) => void;
  onOpen: (enquiry: Enquiry) => void;
}) {
  function handleDragEnd({ draggableId, destination }: DropResult) {
    const enquiry = enquiries.find((item) => item.id === draggableId);
    const stage = destination?.droppableId as EnquiryStage | undefined;
    // Order within a column is fixed, so only a change of column matters.
    if (enquiry && stage && stage !== enquiry.stage) onStageChange(enquiry, stage);
  }

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <p className="text-sm text-muted-foreground">
        Drag cards between stages. With a keyboard: Enter opens a card, Space picks it up, arrow
        keys move it and Space drops it.
      </p>
      {/* Columns scroll sideways on narrow screens. */}
      <div className="flex gap-3 overflow-x-auto pb-2">
        {ENQUIRY_STAGES.map((stage) => {
          const cards = enquiries.filter((enquiry) => enquiry.stage === stage);
          const total = cards.reduce((sum, enquiry) => sum + (enquiry.estimated_value ?? 0), 0);

          return (
            <section
              key={stage}
              aria-label={stage}
              className={cn(
                "flex w-64 shrink-0 flex-col rounded-lg border border-t-4 xl:w-auto xl:min-w-0 xl:flex-1",
                STAGE_COLUMN_CLASSES[stage],
              )}
            >
              <header className="border-b px-3 py-2">
                <h2 className="flex items-center justify-between font-semibold">
                  {stage}
                  <span className="text-sm font-normal text-muted-foreground">{cards.length}</span>
                </h2>
                <p className="text-sm tabular-nums text-muted-foreground">
                  {formatIndianCurrency(total)}
                </p>
              </header>
              <Droppable droppableId={stage}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={cn(
                      "min-h-32 flex-1 p-2 transition-colors",
                      snapshot.isDraggingOver && "bg-primary/5",
                    )}
                  >
                    {cards.map((enquiry, index) => (
                      <Draggable key={enquiry.id} draggableId={enquiry.id} index={index}>
                        {(drag, dragSnapshot) => (
                          <div
                            ref={drag.innerRef}
                            {...drag.draggableProps}
                            {...drag.dragHandleProps}
                            data-enquiry-id={enquiry.id}
                            onClick={() => onOpen(enquiry)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter" && !event.defaultPrevented) {
                                event.preventDefault();
                                onOpen(enquiry);
                              }
                            }}
                            className={cn(
                              "mb-2 space-y-1.5 rounded-md border bg-card p-3 shadow-xs transition-shadow duration-200 outline-none hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50",
                              dragSnapshot.isDragging && "shadow-lg",
                            )}
                          >
                            <CardBody enquiry={enquiry} />
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {cards.length === 0 && !snapshot.isDraggingOver && (
                      <p className="rounded-md border border-dashed border-slate-400 px-3 py-8 text-center text-sm text-muted-foreground">
                        No enquiries
                      </p>
                    )}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </section>
          );
        })}
      </div>
    </DragDropContext>
  );
}
