"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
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
import { Textarea } from "@/components/ui/textarea";
import { data } from "@/lib/data";
import {
  SERVICE_CATEGORIES,
  type Service,
  serviceInputSchema,
} from "@/lib/types";

// The shared schema, with friendlier messages for an empty number field.
const formSchema = serviceInputSchema.extend({
  price: z
    .number("Enter a price in pesos.")
    .int("Enter a whole peso amount.")
    .min(0, "Price can't be negative."),
  durationMin: z
    .number("Enter the duration in minutes.")
    .int("Use whole minutes.")
    .min(5, "Duration must be at least 5 minutes.")
    .max(240, "Duration can't be over 240 minutes."),
});
type FormValues = z.infer<typeof formSchema>;

const NEW_SERVICE: FormValues = {
  name: "",
  category: "Haircuts",
  description: "",
  price: 0,
  durationMin: 30,
  isPopular: false,
  depositRequired: false,
};

export function ServiceForm({
  service,
  canRequireDeposit,
  onClose,
  onSaved,
}: {
  service: Service | undefined;
  canRequireDeposit: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: service ?? NEW_SERVICE,
  });

  async function save(values: FormValues) {
    try {
      await data.saveService(values);
      toast.success(service ? "Service saved." : "Service added.");
      onSaved();
      onClose();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Couldn't save the service. Try again.",
      );
    }
  }

  return (
    <form onSubmit={handleSubmit(save)} noValidate className="grid gap-4">
      <input type="hidden" {...register("id")} />
      <DialogHeader>
        <DialogTitle>{service ? "Edit service" : "Add service"}</DialogTitle>
        <DialogDescription>
          Changes show on the booking page right away.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-1.5">
        <Label htmlFor="service-name">Name</Label>
        <Input
          id="service-name"
          className="h-11 border-input text-base"
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "service-name-error" : undefined}
          {...register("name")}
        />
        {errors.name ? (
          <p
            id="service-name-error"
            role="alert"
            className="text-sm font-medium"
          >
            {errors.name.message}
          </p>
        ) : null}
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="service-category">Category</Label>
        <Controller
          control={control}
          name="category"
          render={({ field }) => (
            <Select
              items={SERVICE_CATEGORIES.map((c) => ({ value: c, label: c }))}
              value={field.value}
              onValueChange={field.onChange}
            >
              <SelectTrigger
                id="service-category"
                className="h-11 w-full text-base"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SERVICE_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c} className="min-h-11">
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="service-price">Price (PHP)</Label>
          <Input
            id="service-price"
            type="number"
            inputMode="numeric"
            min={0}
            className="h-11 border-input text-base"
            aria-invalid={Boolean(errors.price)}
            aria-describedby={errors.price ? "service-price-error" : undefined}
            {...register("price", { valueAsNumber: true })}
          />
          {errors.price ? (
            <p
              id="service-price-error"
              role="alert"
              className="text-sm font-medium"
            >
              {errors.price.message}
            </p>
          ) : null}
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="service-duration">Minutes</Label>
          <Input
            id="service-duration"
            type="number"
            inputMode="numeric"
            min={5}
            className="h-11 border-input text-base"
            aria-invalid={Boolean(errors.durationMin)}
            aria-describedby={
              errors.durationMin ? "service-duration-error" : undefined
            }
            {...register("durationMin", { valueAsNumber: true })}
          />
          {errors.durationMin ? (
            <p
              id="service-duration-error"
              role="alert"
              className="text-sm font-medium"
            >
              {errors.durationMin.message}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="service-description">Description</Label>
        <Textarea
          id="service-description"
          rows={3}
          className="border-input text-base"
          aria-invalid={Boolean(errors.description)}
          aria-describedby={
            errors.description ? "service-description-error" : undefined
          }
          {...register("description")}
        />
        {errors.description ? (
          <p
            id="service-description-error"
            role="alert"
            className="text-sm font-medium"
          >
            {errors.description.message}
          </p>
        ) : null}
      </div>

      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input
          type="checkbox"
          className="size-5 accent-primary"
          {...register("isPopular")}
        />
        Mark as popular
      </label>
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input
          type="checkbox"
          className="size-5 accent-primary disabled:opacity-50"
          disabled={!canRequireDeposit}
          {...register("depositRequired")}
        />
        Deposit required{canRequireDeposit ? "" : " (deposits are off)"}
      </label>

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
          {isSubmitting
            ? "Saving..."
            : service
              ? "Save service"
              : "Add service"}
        </Button>
      </DialogFooter>
    </form>
  );
}
