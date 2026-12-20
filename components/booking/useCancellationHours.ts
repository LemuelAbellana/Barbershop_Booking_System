import { useLoad } from "@/components/data/useLoad";
import { shop } from "@/config/shop";
import { data } from "@/lib/data";

/** The free-cancellation window from the shop settings, which admin can change. */
export function useCancellationHours() {
  const { data: settings } = useLoad(data.getSettings);
  return settings?.cancellationHours ?? shop.policies.cancellationHours;
}
