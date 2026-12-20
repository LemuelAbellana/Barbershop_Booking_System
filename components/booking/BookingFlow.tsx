"use client";

import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useCatalog } from "@/components/data/useCatalog";
import { Button } from "@/components/ui/button";
import { shop } from "@/config/shop";
import { useStepTransition } from "@/lib/motion/useStepTransition";
import type { BookingParams } from "@/lib/types";
import { BarberStep } from "./BarberStep";
import {
  type Choice,
  NextButton,
  SummaryBar,
  SummaryCard,
  summaryLine,
} from "./BookingSummary";
import { forBarber } from "./availability";
import { DateTimeStep } from "./DateTimeStep";
import { DetailsStep } from "./DetailsStep";
import { ServiceStep } from "./ServiceStep";
import { ListSkeleton, StateMessage } from "./StateMessage";
import { StepProgress } from "./StepProgress";
import {
  type StepNumber,
  bookingHref,
  currentStep,
  parseBookingParams,
  previousStep,
  stepAfterService,
  stepLabel,
} from "./params";
import { useAvailability } from "./useAvailability";

type ChoiceUpdate = Partial<Record<keyof BookingParams, string | undefined>>;

export function BookingFlow() {
  const search = useSearchParams();
  const state = parseBookingParams(new URLSearchParams(search.toString()));
  const step = currentStep(state);
  const catalog = useCatalog();
  const services = catalog.data?.services ?? [];
  const barbers = catalog.data?.barbers ?? [];
  const service = services.find((s) => s.id === state.service);
  const barber = barbers.find((b) => b.id === state.barber);
  const availability = useAvailability(service?.id);

  const heading = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef(step);
  const stepBox = useRef<HTMLDivElement>(null);
  useStepTransition(stepBox, step);

  useEffect(() => {
    // The tab title follows the step (history.pushState doesn't re-run metadata). It runs again once the
    // catalog loads because Next streams the page's own title in after hydration and would replace ours.
    // eslint-disable-next-line react-hooks/immutability
    document.title = `${stepLabel(step)} · ${shop.name}`;
    if (shownStep.current !== step) {
      shownStep.current = step;
      window.scrollTo(0, 0);
      heading.current?.focus({ preventScroll: true });
    }
  }, [step, catalog.data]);

  // A choice that no longer fits (unknown service, barber who doesn't do it) falls back to the step before.
  const isServiceUnknown = Boolean(state.service) && !service;
  const isBarberMismatch =
    Boolean(service && state.barber && state.barber !== "any") &&
    (!barber || !barber.serviceIds.includes(service?.id ?? ""));
  const fixedHref =
    catalog.data && (isServiceUnknown || isBarberMismatch)
      ? bookingHref({
          ...state,
          service: isServiceUnknown ? undefined : state.service,
          barber: isBarberMismatch ? undefined : state.barber,
        })
      : null;
  useEffect(() => {
    if (fixedHref) window.history.replaceState(null, "", fixedHref);
  }, [fixedHref]);

  /** `to` is the step to show after the change; the current one when omitted. */
  const go = (
    patch: ChoiceUpdate,
    options: { push?: boolean; to?: StepNumber } = {},
  ) => {
    const href = bookingHref({ ...state, ...patch }, options.to ?? step);
    window.history[options.push ? "pushState" : "replaceState"](null, "", href);
  };

  const previous = previousStep(step);
  const isTimeFree =
    availability.data !== undefined &&
    forBarber(availability.data, state.barber ?? "any")
      .find((d) => d.date === state.date)
      ?.slots.some((slot) => slot.time === state.time) === true;
  // A link or a stale tab can reach step 4 with a time that is gone: back to step 3, with a note.
  const isTimeGone =
    step === 4 &&
    Boolean(service) &&
    availability.data !== undefined &&
    !isTimeFree;
  const [goneTime, setGoneTime] = useState<string>();
  if (isTimeGone && goneTime !== state.time) setGoneTime(state.time);
  if (goneTime && state.time && state.time !== goneTime) setGoneTime(undefined);
  useEffect(() => {
    // The time stays in the URL, so a full day can still offer "same time with any barber".
    if (isTimeGone)
      window.history.replaceState(null, "", bookingHref(state, 3));
  });
  const barberId = state.barber ?? "any";
  const barberLabel = state.barber
    ? state.barber === "any"
      ? "Any barber"
      : barber?.name
    : undefined;
  const choice: Choice = {
    service,
    barberLabel,
    date: state.date,
    time: state.time,
  };

  const next: Record<
    1 | 2 | 3,
    { label: string; isDisabled: boolean; onNext: () => void }
  > = {
    1: {
      label: service ? "Choose barber →" : "Pick a service first",
      isDisabled: !service,
      onNext: () => go({}, { push: true, to: stepAfterService(state) }),
    },
    2: {
      label: "Choose time →",
      isDisabled: false,
      onNext: () => go({ barber: barberId }, { push: true, to: 3 }),
    },
    3: {
      label: state.time ? "Enter your details →" : "Pick a time first",
      isDisabled: !isTimeFree,
      onNext: () => go({}, { push: true, to: 4 }),
    },
  };
  if (service && state.barber && state.barber !== "any")
    next[1].label = "Choose time →";

  let content;
  if (catalog.error)
    content = (
      <StateMessage
        title="We couldn't load the services"
        action={
          <Button className="h-11 px-4" onClick={catalog.retry}>
            Try again
          </Button>
        }
      >
        {catalog.error}
      </StateMessage>
    );
  else if (!catalog.data || isTimeGone) content = <ListSkeleton />;
  else if (step === 1)
    content = (
      <ServiceStep
        services={services}
        selectedId={state.service}
        onSelect={(id) => {
          const canKeepBarber = barbers
            .find((b) => b.id === state.barber)
            ?.serviceIds.includes(id);
          go({
            service: id,
            barber:
              state.barber === "any" || canKeepBarber
                ? state.barber
                : undefined,
            date: id === state.service ? state.date : undefined,
            time: id === state.service ? state.time : undefined,
          });
        }}
      />
    );
  else if (step === 2 && service)
    content = availability.data ? (
      <BarberStep
        barbers={barbers.filter((b) => b.serviceIds.includes(service.id))}
        days={availability.data}
        selectedId={barberId}
        onSelect={(id) => go({ barber: id })}
      />
    ) : availability.error ? (
      <StateMessage
        title="We couldn't load the barbers' times"
        action={
          <Button className="h-11 px-4" onClick={availability.retry}>
            Try again
          </Button>
        }
      >
        {availability.error}
      </StateMessage>
    ) : (
      <ListSkeleton />
    );
  else if (step === 3 && service)
    content = (
      <DateTimeStep
        availability={availability}
        serviceId={service.id}
        barberId={barberId}
        barberName={barber?.name}
        date={state.date}
        time={state.time}
        onSelect={(pick, options) =>
          options?.advance
            ? go({ ...pick }, { push: true, to: 4 })
            : go({ ...pick })
        }
        onAnyBarber={() => go({ barber: "any" })}
      />
    );
  else if (step === 4 && service && state.barber && state.date && state.time)
    content = (
      <>
        <SummaryCard {...choice} className="mb-6 lg:hidden" />
        <DetailsStep
          serviceId={service.id}
          barberId={state.barber}
          date={state.date}
          time={state.time}
          pickAnotherTimeHref={bookingHref({ ...state, time: undefined }, 3)}
          onSlotTaken={availability.retry}
        />
      </>
    );
  else content = <ListSkeleton />;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-4 pb-44 lg:pb-12">
      <StepProgress current={step} hrefFor={(n) => bookingHref(state, n)} />
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div ref={stepBox} data-animate="booking-step" className="min-w-0">
          {previous ? (
            <Link
              href={bookingHref(state, previous)}
              className="mb-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline"
            >
              <ArrowLeftIcon aria-hidden className="size-4" />
              Back
            </Link>
          ) : null}
          <h1
            ref={heading}
            tabIndex={-1}
            className="mb-5 text-2xl outline-none sm:text-3xl"
          >
            {stepLabel(step)}
          </h1>
          {goneTime && goneTime === state.time && !isTimeFree && step === 3 ? (
            <p
              role="status"
              className="mb-4 rounded-xl border border-foreground p-4 font-medium"
            >
              That time isn&apos;t free any more. Pick another time.
            </p>
          ) : null}
          {content}
        </div>
        <aside className="hidden lg:sticky lg:top-6 lg:grid lg:gap-3 lg:self-start">
          <SummaryCard {...choice} />
          {step !== 4 ? <NextButton {...next[step]} /> : null}
        </aside>
      </div>
      {step !== 4 ? (
        <SummaryBar line={summaryLine(choice)} action={next[step]} />
      ) : null}
    </div>
  );
}
