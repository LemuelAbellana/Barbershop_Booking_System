"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { data } from "@/lib/data";
import { type ShopSettings, settingsSchema } from "@/lib/types";

const formSchema = settingsSchema.pick({ depositEnabled: true }).extend({
  cancellationHours: z
    .number("Enter a number of hours.")
    .int("Use whole hours.")
    .min(0, "Hours can't be negative.")
    .max(72, "The window can't be longer than 72 hours."),
});
type FormValues = z.infer<typeof formSchema>;

export function SettingsForm({ settings }: { settings: ShopSettings }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      cancellationHours: settings.cancellationHours,
      depositEnabled: settings.depositEnabled,
    },
  });

  async function save(values: FormValues) {
    try {
      const saved = await data.updateSettings(values);
      reset({
        cancellationHours: saved.cancellationHours,
        depositEnabled: saved.depositEnabled,
      });
      toast.success("Settings saved.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Couldn't save the settings. Try again.",
      );
    }
  }

  return (
    <form
      onSubmit={handleSubmit(save)}
      noValidate
      className="grid max-w-md gap-5"
    >
      <div className="grid gap-1.5">
        <Label htmlFor="cancellation-hours">
          Free cancellation window (hours)
        </Label>
        <Input
          id="cancellation-hours"
          type="number"
          inputMode="numeric"
          min={0}
          max={72}
          className="h-11 border-input text-base"
          aria-invalid={Boolean(errors.cancellationHours)}
          aria-describedby={
            errors.cancellationHours
              ? "cancellation-hours-error"
              : "cancellation-hours-help"
          }
          {...register("cancellationHours", { valueAsNumber: true })}
        />
        <p
          id="cancellation-hours-help"
          className="text-sm text-muted-foreground"
        >
          Customers can cancel or reschedule for free until this many hours
          before the booking.
        </p>
        {errors.cancellationHours ? (
          <p
            id="cancellation-hours-error"
            role="alert"
            className="text-sm font-medium"
          >
            {errors.cancellationHours.message}
          </p>
        ) : null}
      </div>

      <div className="grid gap-1">
        <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
          <input
            type="checkbox"
            className="size-5 accent-primary"
            aria-describedby="deposit-help"
            {...register("depositEnabled")}
          />
          Allow deposits on services
        </label>
        <p id="deposit-help" className="text-sm text-muted-foreground">
          A note for yourself only: it lets you mark services as deposit
          required. The site can&apos;t take payments yet, and clients still
          read &quot;No deposit&quot;.
        </p>
      </div>

      <Button
        type="submit"
        className="h-11 w-fit px-6"
        disabled={isSubmitting || !isDirty}
      >
        {isSubmitting ? "Saving..." : "Save settings"}
      </Button>
    </form>
  );
}
