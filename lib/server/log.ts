/**
 * Logs what went wrong without personal data: a database error's text quotes the names and phone numbers in the
 * query, so for those only the code is kept.
 */
export function logError(where: string, error: unknown) {
  let what = error instanceof Error ? error.message : "Unknown error";
  if (what.startsWith("Failed query")) what = "Database error";
  for (let e = error; e instanceof Error; e = e.cause)
    if ("code" in e) what = `Error code ${String(e.code)}`;
  const stack = error instanceof Error ? (error.stack ?? "") : "";
  const lines = stack.split("\n").filter((line) => /^\s+at /.test(line));
  console.error([`${where}: ${what}`, ...lines].join("\n"));
}
