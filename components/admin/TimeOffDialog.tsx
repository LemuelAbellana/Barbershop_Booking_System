"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { data } from "@/lib/data";
import { newTimeOffSchema, type Barber, type NewTimeOff } from "@/lib/types";
import { DayField } from "./DayField";
import { impactText, TimeOffConfirm, type Preview } from "./TimeOffConfirm";
import { messageOf } from "./toastError";

interface TimeOffFormProps {
  barbers: Barber[];
  /** Today's date: nobody takes a day off in the past. */
  today: string;
  /** Start both days on today, for "Barber out today". Otherwise they start empty. */
  startToday?: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export function TimeOffDialog({
  open,
  ...form
}: TimeOffFormProps & { open: boolean }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && form.onClose()}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[90dvh] overflow-y-auto sm:max-w-md"
      >
        {open ? <TimeOffForm {...form} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function TimeOffForm({
  barbers,
  today,
  startToday,
  onClose,
  onSaved,
}: TimeOffFormProps) {
  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<NewTimeOff>({
    resolver: zodResolver(newTimeOffSchema),
    defaultValues: {
      barberId: "",
      from: startToday ? today : "",
      to: startToday ? today : "",
      reason: "",
    },
  });
  const [preview, setPreview] = useState<Preview>();
  const [problem, setProblem] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);

  const people = [
    { value: "shop", label: "Whole shop" },
    ...barbers.map((b) => ({ value: b.id, label: b.name })),
  ];

  async function check(values: NewTimeOff) {
    setProblem(undefined);
    const input = { ...values, reason: values.reason || undefined };
    try {
      const [impact, isLive] = await Promise.all([
        data.previewTimeOff(input),
        // Only adds a warning, so failing to read it must not block the day off.
        data.listMessages().then(
          (log) => log.isLive,
          () => true,
        ),
      ]);
      setPreview({ input, impact, isLive });
    } catch (error) {
      setProblem(messageOf(error));
    }
  }

  async function confirm({ input, isLive }: Preview) {
    setIsSaving(true);
    setProblem(undefined);
    try {
      const impact = await data.addTimeOff(input);
      toast.success(`Time off saved. ${impactText(impact, isLive)}`);
      onSaved();
      onClose();
    } catch (error) {
      setProblem(messageOf(error));
      setIsSaving(false);
    }
  }

  const alert = problem ? (
    <p
      role="alert"
      className="rounded-lg border-2 border-foreground p-3 font-medium"
    >
      {problem}
    </p>
  ) : null;

  if (preview) {
    return (
      <>
        <TimeOffConfirm
          preview={preview}
          who={people.find((p) => p.value === preview.input.barberId)?.label}
        />
        {alert}
        <DialogFooter>
          <Button
            variant="outline"
            className="h-11 border-input px-6"
            disabled={isSaving}
            onClick={() => setPreview(undefined)}
          >
            Back
          </Button>
          <Button
            className="h-11 px-6"
            disabled={isSaving}
            onClick={() => confirm(preview)}
          >
            {isSaving ? "Saving..." : "Confirm time off"}
          </Button>
        </DialogFooter>
      </>
    );
  }

  return (
    <form onSubmit={handleSubmit(check)} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Add time off</DialogTitle>
        <DialogDescription>
          You see what happens to bookings before anything is saved.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-1.5">
        <Label htmlFor="time-off-who">Who is off</Label>
        <Controller
          control={control}
          name="barberId"
          render={({ field }) => (
            <Select
              items={people}
              value={field.value || null}
              onValueChange={(value) => field.onChange(value ?? "")}
            >
              <SelectTrigger
                ref={field.ref}
                id="time-off-who"
                className="w-full text-base data-[size=default]:h-11"
                aria-invalid={Boolean(errors.barberId)}
                aria-describedby={
                  errors.barberId ? "time-off-who-error" : undefined
                }
              >
                <SelectValue placeholder="Pick a barber or the shop" />
              </SelectTrigger>
              <SelectContent>
                {people.map((person) => (
                  <SelectItem
                    key={person.value}
                    value={person.value}
                    className="min-h-11"
                  >
                    {person.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        {errors.barberId ? (
          <p id="time-off-who-error" role="alert" className="font-medium">
            Pick a barber or the whole shop.
          </p>
        ) : null}
      </div>

      <div className="grid gap-3 min-[400px]:grid-cols-2">
        <DayField
          id="time-off-from"
          label="First day"
          min={today}
          error={errors.from && "Pick the first day."}
          {...register("from", {
            // Most time off is one day, so the last day follows the first.
            onChange: () => {
              const { from, to } = getValues();
              if (!to || to < from) setValue("to", from);
            },
          })}
        />
        <DayField
          id="time-off-to"
          label="Last day"
          min={today}
          error={
            errors.to &&
            (getValues("to") ? errors.to.message : "Pick the last day.")
          }
          {...register("to")}
        />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="time-off-reason">Reason (optional)</Label>
        <Input
          id="time-off-reason"
          maxLength={100}
          className="h-11 border-input text-base"
          {...register("reason")}
        />
      </div>

      {alert}

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          className="h-11 border-input px-6"
          onClick={onClose}
        >
          Cancel
        </Button>
        <Button type="submit" className="h-11 px-6" disabled={isSubmitting}>
          {isSubmitting ? "Checking..." : "Check what happens"}
        </Button>
      </DialogFooter>
    </form>
  );
}
