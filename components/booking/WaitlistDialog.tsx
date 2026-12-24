"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircleIcon } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { data } from "@/lib/data";
import { formatDateLong } from "@/lib/format";
import { newWaitlistSchema } from "@/lib/types";
import { Field } from "./Field";

const contactSchema = newWaitlistSchema.pick({ fullName: true, phone: true });
type Contact = z.infer<typeof contactSchema>;

interface WaitlistDialogProps {
  serviceId: string;
  barberId: string;
  date: string;
}

export function WaitlistDialog({
  serviceId,
  barberId,
  date,
}: WaitlistDialogProps) {
  const [isDone, setIsDone] = useState(false);
  const [failure, setFailure] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Contact>({
    resolver: zodResolver(contactSchema),
    mode: "onTouched",
  });

  const onSubmit = async (contact: Contact) => {
    setFailure(undefined);
    try {
      await data.joinWaitlist({ serviceId, barberId, date, ...contact });
      setIsDone(true);
    } catch (error) {
      setFailure(
        error instanceof Error
          ? error.message
          : "We couldn't add you. Try again or call the shop.",
      );
    }
  };

  return (
    <Dialog>
      <DialogTrigger
        render={<Button variant="outline" className="h-11 border-input px-4" />}
      >
        Join the waitlist
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Join the waitlist</DialogTitle>
          <DialogDescription>
            {formatDateLong(date)}. If a time opens up, we text you a link.
            First to book gets it.
          </DialogDescription>
        </DialogHeader>
        {isDone ? (
          <p role="status" className="font-medium">
            You&apos;re on the waitlist. We&apos;ll text you if a time opens up.
          </p>
        ) : (
          <form
            noValidate
            onSubmit={handleSubmit(onSubmit)}
            className="grid gap-4"
          >
            <Field
              id="waitlist-name"
              label="Full name"
              error={errors.fullName?.message}
            >
              {(control) => (
                <Input
                  {...control}
                  {...register("fullName")}
                  autoComplete="name"
                  className="h-11 text-base md:text-base"
                />
              )}
            </Field>
            <Field
              id="waitlist-phone"
              label="Mobile number"
              error={errors.phone?.message}
            >
              {(control) => (
                <Input
                  {...control}
                  {...register("phone")}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  className="h-11 text-base md:text-base"
                />
              )}
            </Field>
            {failure ? (
              <p role="alert" className="text-sm font-medium">
                {failure}
              </p>
            ) : null}
            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-11 text-base"
            >
              {isSubmitting ? (
                <LoaderCircleIcon aria-hidden className="animate-spin" />
              ) : null}
              Join the waitlist
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
