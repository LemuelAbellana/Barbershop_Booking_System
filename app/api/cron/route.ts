import { isSame } from "@/lib/server/auth";
import { runAutomations } from "@/lib/server/automations";
import { serverCtx } from "@/lib/server/data";

const headers = { "cache-control": "no-store" };

/** For hosts without a long-running server: an outside timer calls this every minute or so. */
export async function GET(request: Request) {
  // Read first: without it Next.js would answer with a copy made during the build.
  const authorization = request.headers.get("authorization") ?? "";
  const secret = process.env.CRON_SECRET;
  if (!secret || !isSame(authorization, `Bearer ${secret}`))
    return Response.json({ ok: false }, { status: 401, headers });
  await runAutomations(serverCtx());
  return Response.json({ ok: true }, { headers });
}
