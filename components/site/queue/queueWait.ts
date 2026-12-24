export function waitText(ahead: number, minutes: number): string {
  if (minutes === 0) return ahead === 0 ? "No wait" : `${ahead} ahead`;
  // Nobody in line can still mean a wait: every barber may be busy.
  if (ahead === 0) return `About ${minutes} min`;
  return `${ahead} ahead · about ${minutes} min`;
}
