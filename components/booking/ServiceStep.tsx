import { formatDuration, formatPrice } from "@/lib/format";
import { SERVICE_CATEGORIES, type Service } from "@/lib/types";
import { ChoiceCard } from "./ChoiceCard";

interface ServiceStepProps {
  services: Service[];
  selectedId: string | undefined;
  onSelect: (serviceId: string) => void;
}

export function ServiceStep({
  services,
  selectedId,
  onSelect,
}: ServiceStepProps) {
  return (
    <fieldset className="grid min-w-0 gap-6">
      <legend className="sr-only">Service</legend>
      {SERVICE_CATEGORIES.map((category) => {
        const inCategory = services.filter((s) => s.category === category);
        if (inCategory.length === 0) return null;
        return (
          <div key={category} className="grid gap-2">
            <h2 className="text-sm text-muted-foreground">{category}</h2>
            {inCategory.map((service) => (
              <ChoiceCard
                key={service.id}
                name="service"
                value={service.id}
                checked={selectedId === service.id}
                onChange={() => onSelect(service.id)}
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold">{service.name}</span>
                  <span className="font-semibold tabular-nums">
                    {formatPrice(service.price)}
                  </span>
                </span>
                <span className="mt-0.5 flex items-baseline justify-between gap-3 text-sm opacity-80">
                  <span>{service.description}</span>
                  <span className="shrink-0 tabular-nums">
                    {formatDuration(service.durationMin)}
                  </span>
                </span>
                {service.isPopular ? (
                  <span className="mt-2 inline-block rounded border border-current px-1.5 text-xs font-medium">
                    Popular
                  </span>
                ) : null}
              </ChoiceCard>
            ))}
          </div>
        );
      })}
    </fieldset>
  );
}
