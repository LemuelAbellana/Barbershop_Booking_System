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
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block font-semibold">
                      {service.name}
                      {service.isPopular ? (
                        <span className="ml-2 inline-block rounded-full border border-current px-2 text-xs font-medium whitespace-nowrap">
                          Popular
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-0.5 block text-sm opacity-80">
                      {service.description}
                    </span>
                  </span>
                  <span className="shrink-0 text-right tabular-nums">
                    <span className="block text-lg font-semibold">
                      {formatPrice(service.price)}
                    </span>
                    <span className="block text-sm opacity-80">
                      {formatDuration(service.durationMin)}
                    </span>
                  </span>
                </span>
              </ChoiceCard>
            ))}
          </div>
        );
      })}
    </fieldset>
  );
}
