"use client";

import { useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { useForm, type Control, type FieldPath } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createEnquiry, deleteEnquiry, updateEnquiry } from "@/lib/enquiry-actions";
import { ENQUIRY_SOURCES, ENQUIRY_STAGES, type Enquiry } from "@/lib/types";

// The column is NUMERIC(12,2).
const MAX_VALUE = 9_999_999_999.99;

const required = (label: string) => z.string().trim().min(1, `${label} is required`);

const schema = z.object({
  date: required("Date"),
  customer_name: required("Customer name"),
  contact_email: z.string().trim().pipe(z.email("Enter a valid email address")),
  source: z.enum(ENQUIRY_SOURCES, "Select a source"),
  mode: z.enum(["Sea", "Air"]),
  origin: required("Origin"),
  destination: required("Destination"),
  cargo_type: z.string().trim(),
  // Kept as a string, as the input holds it, and converted when saving.
  estimated_value: z
    .string()
    .trim()
    .refine((value) => Number(value) > 0, "Value must be a positive number")
    .refine((value) => !(Number(value) > MAX_VALUE), "Value is too large"),
  stage: z.enum(ENQUIRY_STAGES),
  salesperson: required("Salesperson"),
  notes: z.string().trim(),
});

type FormValues = z.infer<typeof schema>;

function defaults(enquiry: Enquiry | null): FormValues {
  return {
    date: enquiry?.date ?? format(new Date(), "yyyy-MM-dd"),
    customer_name: enquiry?.customer_name ?? "",
    contact_email: enquiry?.contact_email ?? "",
    source: enquiry?.source ?? "Website",
    mode: enquiry?.mode ?? "Sea",
    origin: enquiry?.origin ?? "",
    destination: enquiry?.destination ?? "",
    cargo_type: enquiry?.cargo_type ?? "",
    estimated_value: enquiry?.estimated_value?.toString() ?? "",
    stage: enquiry?.stage ?? "New",
    salesperson: enquiry?.salesperson ?? "",
    notes: enquiry?.notes ?? "",
  };
}

type FieldProps = {
  control: Control<FormValues>;
  name: FieldPath<FormValues>;
  label: string;
};

function TextField({ control, name, label, ...inputProps }: FieldProps & React.ComponentProps<"input">) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="content-start">
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input {...inputProps} {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function SelectField({ control, name, label, options }: FieldProps & { options: readonly string[] }) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="content-start">
          <FormLabel>{label}</FormLabel>
          <Select value={field.value} onValueChange={field.onChange}>
            <FormControl>
              <SelectTrigger ref={field.ref} className="w-full">
                <SelectValue />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/** Mount with a new `key` for each enquiry so the fields start from its values. */
export function EnquiryForm({
  open,
  enquiry,
  onClose,
  onSaved,
  onCloseAutoFocus,
}: {
  open: boolean;
  /** null creates a new enquiry. */
  enquiry: Enquiry | null;
  onClose: () => void;
  /** Called after a successful create, update or delete. */
  onSaved: () => void;
  onCloseAutoFocus: (event: Event) => void;
}) {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: defaults(enquiry),
  });
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const deleteStarted = useRef(false);
  const busy = form.formState.isSubmitting || deleting;
  const { control } = form;

  function finish(message: string) {
    toast.success(message);
    onSaved();
    onClose();
  }

  async function save(values: FormValues) {
    const data = {
      ...values,
      estimated_value: Number(values.estimated_value),
      cargo_type: values.cargo_type || null,
      notes: values.notes || null,
    };
    try {
      if (enquiry) await updateEnquiry(enquiry.id, data);
      else await createEnquiry(data);
      finish(enquiry ? "Enquiry updated" : "Enquiry created");
    } catch (error) {
      // The dialog stays open so nothing typed is lost.
      toast.error("Could not save the enquiry", { description: (error as Error).message });
    }
  }

  async function remove() {
    if (!enquiry || deleteStarted.current) return;
    deleteStarted.current = true;
    setDeleting(true);
    try {
      await deleteEnquiry(enquiry.id);
      finish("Enquiry deleted");
    } catch (error) {
      toast.error("Could not delete the enquiry", { description: (error as Error).message });
      deleteStarted.current = false;
      setDeleting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !busy && onClose()}>
      <DialogContent
        className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogHeader>
          <DialogTitle>{enquiry ? "Edit enquiry" : "New enquiry"}</DialogTitle>
          <DialogDescription>
            {enquiry ? enquiry.customer_name : "Add a freight enquiry to the pipeline."}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form noValidate onSubmit={form.handleSubmit(save)} className="grid gap-4 sm:grid-cols-2">
            <TextField control={control} name="date" label="Date" type="date" />
            <TextField control={control} name="customer_name" label="Customer name" />
            <TextField control={control} name="contact_email" label="Contact email" type="email" />
            <SelectField control={control} name="source" label="Source" options={ENQUIRY_SOURCES} />
            <SelectField control={control} name="mode" label="Mode" options={["Sea", "Air"]} />
            <TextField control={control} name="cargo_type" label="Cargo type" />
            <TextField control={control} name="origin" label="Origin" />
            <TextField control={control} name="destination" label="Destination" />
            <TextField control={control} name="estimated_value" label="Estimated value (₹)" inputMode="decimal" />
            <SelectField control={control} name="stage" label="Stage" options={ENQUIRY_STAGES} />
            <TextField control={control} name="salesperson" label="Salesperson" />
            <FormField
              control={control}
              name="notes"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea rows={3} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="sm:col-span-2">
              {enquiry &&
                (confirmingDelete ? (
                  <Button type="button" variant="destructive" autoFocus className="sm:mr-auto" disabled={busy} onClick={remove}>
                    {deleting ? "Deleting…" : "Confirm delete"}
                  </Button>
                ) : (
                  <Button
                    key="delete"
                    type="button"
                    variant="outline"
                    className="text-destructive sm:mr-auto"
                    disabled={busy}
                    onClick={() => setConfirmingDelete(true)}
                  >
                    Delete
                  </Button>
                ))}
              <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                {form.formState.isSubmitting ? "Saving…" : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
