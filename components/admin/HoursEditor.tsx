"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { data } from "@/lib/data";
import type { DayHours, ShopSettings } from "@/lib/types";

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
/** The week reads Monday first; the data keeps Sunday as 0. */
const DISPLAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

const dayFormSchema = z
  .object({
    isOpen: z.boolean(),
    open: z.string(),
    close: z.string(),
  })
  .superRefine((day, ctx) => {
    if (!day.isOpen) return;
    if (!day.open)
      ctx.addIssue({
        code: "custom",
        path: ["open"],
        message: "Enter an opening time.",
      });
    if (!day.close)
      ctx.addIssue({
        code: "custom",
        path: ["close"],
        message: "Enter a closing time.",
      });
    if (day.open && day.close && day.open >= day.close) {
      ctx.addIssue({
        code: "custom",
        path: ["close"],
        message: "Closing time must be after opening time.",
      });
    }
  });
const formSchema = z.object({ days: z.array(dayFormSchema).length(7) });
type FormValues = z.infer<typeof formSchema>;

const toFormValues = (hours: DayHours[]): FormValues => ({
  days: Array.from({ length: 7 }, (_, day) => {
    const row = hours.find((h) => h.day === day);
    return row && "open" in row
      ? { isOpen: true, open: row.open, close: row.close }
      : { isOpen: false, open: "09:00", close: "18:00" };
  }),
});

const toDayHours = (values: FormValues): DayHours[] =>
  values.days.map((d, day) =>
    d.isOpen ? { day, open: d.open, close: d.close } : { day, closed: true },
  );

export function HoursEditor({
  settings,
  onSaved,
}: {
  settings: ShopSettings;
  onSaved: () => void;
}) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: toFormValues(settings.hours),
  });
  const days = useWatch({ control, name: "days" });

  async function save(values: FormValues) {
    try {
      const saved = await data.updateSettings({ hours: toDayHours(values) });
      reset(toFormValues(saved.hours));
      toast.success("Opening hours saved.");
      onSaved();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Couldn't save the hours. Try again.",
      );
    }
  }

  return (
    <form onSubmit={handleSubmit(save)} noValidate className="grid gap-4">
      <ul className="grid gap-3">
        {DISPLAY_ORDER.map((day) => {
          const isOpen = days[day]?.isOpen ?? false;
          const rowError = errors.days?.[day];
          return (
            <li key={day} className="rounded-xl border border-input p-3">
              <fieldset className="grid gap-3 sm:grid-cols-[9rem_8rem_1fr] sm:items-center">
                <legend className="sr-only">{DAY_NAMES[day]}</legend>
                <p className="font-medium" aria-hidden>
                  {DAY_NAMES[day]}
                </p>
                <label className="flex min-h-11 items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    className="size-5 accent-primary"
                    {...register(`days.${day}.isOpen`)}
                  />
                  {isOpen ? "Open" : "Closed"}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-1">
                    <Label htmlFor={`open-${day}`}>Opens</Label>
                    <Input
                      id={`open-${day}`}
                      type="time"
                      disabled={!isOpen}
                      aria-invalid={Boolean(rowError?.open)}
                      aria-describedby={
                        rowError?.open ? `open-${day}-error` : undefined
                      }
                      className="h-11 border-input text-base"
                      {...register(`days.${day}.open`)}
                    />
                  </div>
                  <div className="grid gap-1">
                    <Label htmlFor={`close-${day}`}>Closes</Label>
                    <Input
                      id={`close-${day}`}
                      type="time"
                      disabled={!isOpen}
                      aria-invalid={Boolean(rowError?.close)}
                      aria-describedby={
                        rowError?.close ? `close-${day}-error` : undefined
                      }
                      className="h-11 border-input text-base"
                      {...register(`days.${day}.close`)}
                    />
                  </div>
                </div>
              </fieldset>
              {rowError?.open ? (
                <p
                  id={`open-${day}-error`}
                  role="alert"
                  className="mt-2 text-sm font-medium"
                >
                  {DAY_NAMES[day]}: {rowError.open.message}
                </p>
              ) : null}
              {rowError?.close ? (
                <p
                  id={`close-${day}-error`}
                  role="alert"
                  className="mt-2 text-sm font-medium"
                >
                  {DAY_NAMES[day]}: {rowError.close.message}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap gap-3">
        <Button
          type="submit"
          className="h-11 px-6"
          disabled={isSubmitting || !isDirty}
        >
          {isSubmitting ? "Saving..." : "Save hours"}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-11 border-input px-6"
          disabled={!isDirty}
          onClick={() => reset()}
        >
          Discard changes
        </Button>
      </div>
    </form>
  );
}
