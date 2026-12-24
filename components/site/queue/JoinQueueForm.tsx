"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircleIcon } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Field } from "@/components/booking/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { data } from "@/lib/data";
import { formatPrice } from "@/lib/format";
import { newWalkInSchema, type NewWalkIn, type Service } from "@/lib/types";
import { rememberEntry } from "./queueData";

const joinSchema = newWalkInSchema.extend({
  serviceId: z.string().min(1, "Choose a service."),
});

const controlClass = "h-11 w-full text-base md:text-base";

export function JoinQueueForm({
  services,
  onJoined,
}: {
  services: Service[];
  onJoined: () => void;
}) {
  const [problem, setProblem] = useState<string>();
  // Stays locked after joining, until the queue reloads and replaces the form.
  const [isJoined, setIsJoined] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NewWalkIn>({
    resolver: zodResolver(joinSchema),
    mode: "onTouched",
    defaultValues: { name: "", serviceId: "", phone: "" },
  });

  async function join(values: NewWalkIn) {
    setProblem(undefined);
    try {
      const entry = await data.joinQueue(values);
      rememberEntry(entry.id);
      setIsJoined(true);
      onJoined();
    } catch (error) {
      setProblem(
        error instanceof Error
          ? error.message
          : "We couldn't add you to the queue. Try again.",
      );
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit(join)} className="grid gap-5">
      <Field
        id="queue-name"
        label="Your name"
        hint="The name we call out when it's your turn."
        error={errors.name?.message}
      >
        {(control) => (
          <Input
            {...control}
            {...register("name")}
            autoComplete="name"
            className={controlClass}
          />
        )}
      </Field>
      <Field
        id="queue-service"
        label="Service"
        error={errors.serviceId?.message}
      >
        {(control) => (
          <select
            {...control}
            {...register("serviceId")}
            className={`${controlClass} rounded-lg border border-input bg-transparent px-3 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-foreground dark:bg-input/30`}
          >
            <option value="">Choose a service</option>
            {services.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name} · {formatPrice(service.price)}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field
        id="queue-phone"
        label="Mobile number"
        isOptional
        hint="We text you when you're next."
        error={errors.phone?.message}
      >
        {(control) => (
          <Input
            {...control}
            {...register("phone")}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            className={controlClass}
          />
        )}
      </Field>
      {problem ? (
        <p role="alert" className="text-sm font-medium">
          {problem}
        </p>
      ) : null}
      <Button
        type="submit"
        disabled={isSubmitting || isJoined}
        className="h-12 w-full text-base"
      >
        {isSubmitting ? (
          <LoaderCircleIcon aria-hidden className="animate-spin" />
        ) : null}
        Join the queue
      </Button>
    </form>
  );
}
