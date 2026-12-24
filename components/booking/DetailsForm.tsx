"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircleIcon, PlusIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { detailsSchema, type Details } from "@/lib/types";
import { hourCount } from "./booking-status";
import { Field } from "./Field";
import { readDraft, readSavedDetails, writeDraft } from "./saved-details";
import { useCancellationHours } from "./useCancellationHours";

interface DetailsFormProps {
  onSubmit: (details: Details) => Promise<void>;
  /** Locks the button after a successful save, while the page changes. */
  isLocked?: boolean;
  /** A problem from the shop, like a blocked number or a taken time, with what to do next. */
  problem?: ReactNode;
}

const inputClass = "h-11 text-base md:text-base scroll-mb-40";

export function DetailsForm({ onSubmit, isLocked, problem }: DetailsFormProps) {
  const [saved] = useState(() => ({
    ...readSavedDetails(),
    ...readDraft(),
  }));
  const [hasExtras] = useState(() => Boolean(saved.email || saved.notes));
  const cancellationHours = useCancellationHours();
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<Details>({
    resolver: zodResolver(detailsSchema),
    mode: "onTouched",
    defaultValues: {
      fullName: saved.fullName ?? "",
      phone: saved.phone ?? "",
      email: saved.email ?? "",
      notes: saved.notes ?? "",
    },
  });

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      onChange={() => writeDraft(getValues())}
      className="grid gap-5"
    >
      <Field id="fullName" label="Full name" error={errors.fullName?.message}>
        {(control) => (
          <Input
            {...control}
            {...register("fullName")}
            autoComplete="name"
            className={inputClass}
          />
        )}
      </Field>
      <Field
        id="phone"
        label="Mobile number"
        hint="We text your confirmation and reminder to this number."
        error={errors.phone?.message}
      >
        {(control) => (
          <Input
            {...control}
            {...register("phone")}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            className={inputClass}
          />
        )}
      </Field>
      {/* Folded away so "Confirm booking" sits close to the two fields that are needed. */}
      <details
        open={hasExtras || Boolean(errors.email || errors.notes) || undefined}
        className="group"
      >
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-medium">
          <PlusIcon aria-hidden className="size-4 group-open:rotate-45" />
          Add email or a note (optional)
        </summary>
        <div className="grid gap-5 pt-3">
          <Field
            id="email"
            label="Email"
            isOptional
            error={errors.email?.message}
          >
            {(control) => (
              <Input
                {...control}
                {...register("email")}
                type="email"
                autoComplete="email"
                className={inputClass}
              />
            )}
          </Field>
          <Field
            id="notes"
            label="Notes for your barber"
            isOptional
            error={errors.notes?.message}
          >
            {(control) => (
              <Textarea
                {...control}
                {...register("notes")}
                rows={3}
                className="min-h-24 scroll-mb-40 text-base md:text-base"
              />
            )}
          </Field>
        </div>
      </details>

      {problem}

      <div className="grid gap-2">
        <p className="text-sm text-muted-foreground">
          Free cancellation up to {hourCount(cancellationHours)} before.
        </p>
        <Button
          type="submit"
          disabled={isSubmitting || isLocked}
          className="h-12 w-full text-base"
        >
          {isSubmitting || isLocked ? (
            <LoaderCircleIcon aria-hidden className="animate-spin" />
          ) : null}
          Confirm booking
        </Button>
      </div>
    </form>
  );
}
