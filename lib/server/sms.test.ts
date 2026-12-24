// @vitest-environment node
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import type { MessageKind } from "@/lib/types";
import type { Ctx } from "./context";
import type { Db } from "./db/client";
import { messages, timeOff, waitlist } from "./db/schema";
import { createTestDb, resetTestDb } from "./db/testing";
import { enqueue } from "./messages";
import { flushMessages, messageMethods } from "./sms";

const START = new Date("2026-12-24T10:00:00+08:00").getTime();
let db: Db;
let ctx: Ctx;
let minutes = 0;
const provider = vi.fn<typeof fetch>();

beforeAll(async () => {
  db = await createTestDb();
  ctx = { db, now: () => new Date(START + minutes * 60_000), isOwner: true };
});
beforeEach(async () => {
  await resetTestDb(db);
  minutes = 0;
  provider.mockReset().mockImplementation(accepted);
  vi.stubGlobal("fetch", provider);
  vi.stubEnv("SEMAPHORE_API_KEY", "test-key");
  vi.stubEnv("SEMAPHORE_SENDER_NAME", "");
  vi.stubEnv("SITE_URL", "https://shop.test");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const accepted = () =>
  Promise.resolve(Response.json([{ message_id: 1, status: "Pending" }]));
const add = (key: string, kind: MessageKind = "reminder") =>
  enqueue(db, {
    kind,
    phone: "09170000001",
    body: `Text ${key}`,
    dedupeKey: key,
  });
const log = async () =>
  (await messageMethods(ctx).listMessages()).messages.map((m) => m.status);

describe("daily limit for one number", () => {
  const count = async (status: string) =>
    (await log()).filter((s) => s === status).length;

  it("holds back what a visitor sets off, never what the shop does", async () => {
    for (let n = 0; n < 9; n++) await add(`visitor-${n}`, "confirmation");
    expect([await count("queued"), await count("recorded")]).toEqual([6, 3]);
    await add("day before", "reminder");
    await add("barber is out", "pick-new-time");
    await enqueue(db, {
      isOwner: true,
      kind: "cancelled",
      phone: "09170000001",
      body: "The owner cancelled",
      dedupeKey: "owner",
    });
    expect([await count("queued"), await count("recorded")]).toEqual([9, 3]);
    await flushMessages(ctx);
    expect(provider).toHaveBeenCalledTimes(9);
  });
});

describe("sending", () => {
  it("sends each queued text once, in the form the service expects", async () => {
    await add("a");
    await flushMessages(ctx);
    await flushMessages(ctx);
    expect(await log()).toEqual(["sent"]);
    expect(provider).toHaveBeenCalledTimes(1);
    const [url, init] = provider.mock.calls[0] ?? [];
    expect(url).toBe("https://api.semaphore.co/api/v4/messages");
    expect(init?.method).toBe("POST");
    expect(String(init?.body)).toBe(
      "apikey=test-key&number=09170000001&message=Text+a",
    );
  });

  it("works through more than one batch", async () => {
    for (let n = 0; n < 23; n++) await add(String(n));
    await flushMessages(ctx);
    expect(provider).toHaveBeenCalledTimes(23);
    expect(new Set(await log())).toEqual(new Set(["sent"]));
  });

  it("sends once when two runs start together", async () => {
    for (let n = 0; n < 5; n++) await add(String(n));
    await Promise.all([flushMessages(ctx), flushMessages(ctx)]);
    expect(provider).toHaveBeenCalledTimes(5);
  });

  it("only records texts when no account is connected", async () => {
    vi.stubEnv("SEMAPHORE_API_KEY", "");
    await add("a");
    await flushMessages(ctx);
    expect(provider).not.toHaveBeenCalled();
    expect(await messageMethods(ctx).listMessages()).toMatchObject({
      isLive: false,
      messages: [{ status: "recorded" }],
    });
  });
});

const DAY = "2026-12-26"; // a Saturday
const waiting = {
  serviceId: "fade",
  barberId: "any",
  date: DAY,
  fullName: "Waiting Guest",
  phone: "09170000001",
};

describe("when texts may go out", () => {
  it("sends nothing without SITE_URL, and warns once", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect((await messageMethods(ctx).listMessages()).isLive).toBe(true);
    vi.stubEnv("SITE_URL", "");
    await add("a");
    await flushMessages(ctx);
    await add("b");
    await flushMessages(ctx);
    expect(provider).not.toHaveBeenCalled();
    expect((await messageMethods(ctx).listMessages()).isLive).toBe(false);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("keeps waitlist texts for 08:00 to 21:00, and only those", async () => {
    const addWaitlist = (key: string) =>
      enqueue(db, {
        kind: "waitlist",
        phone: "09170000001",
        body: `Text ${key}`,
        dedupeKey: `waitlist:${DAY}:09170000001:${key}`,
      });
    await db.insert(waitlist).values(waiting);
    const flushAt = async (time: string) => {
      const now = () => new Date(`2026-12-24T${time}:00+08:00`);
      await flushMessages({ ...ctx, now });
      return log(); // newest first
    };
    await addWaitlist("a");
    await add("b");
    expect(await flushAt("07:59")).toEqual(["sent", "queued"]);
    expect(await flushAt("08:00")).toEqual(["sent", "sent"]);
    await addWaitlist("c");
    expect((await flushAt("21:00"))[0]).toBe("queued");
    expect((await flushAt("20:59"))[0]).toBe("sent");

    // Taken overnight: nobody is sent to a time that is gone.
    await addWaitlist("d");
    await db.insert(timeOff).values({ barberId: null, date: DAY });
    expect(await flushAt("08:00")).toEqual(["sent", "sent", "sent"]);
    expect(provider).toHaveBeenCalledTimes(3);
  });
});

describe("when the service fails", () => {
  it.each([
    ["too many requests", () => new Response("Slow down", { status: 429 })],
    [
      "a refused text",
      () => Response.json([{ message_id: 1, status: "Failed" }]),
    ],
  ])("tries later after %s, and sends", async (_what, answer) => {
    provider.mockImplementationOnce(() => Promise.resolve(answer()));
    await add("a");
    await flushMessages(ctx);
    await flushMessages(ctx);
    expect(provider).toHaveBeenCalledTimes(1);
    expect(await log()).toEqual(["queued"]);
    minutes = 2;
    await flushMessages(ctx);
    expect(await log()).toEqual(["sent"]);
  });

  it("gives up after 3 tries, without the key or number in the reason", async () => {
    provider.mockRejectedValue(new TypeError("fetch failed test-key 0917"));
    await add("a");
    for (minutes = 0; minutes < 20; minutes += 2) await flushMessages(ctx);
    expect(provider).toHaveBeenCalledTimes(3);
    const [message] = (await messageMethods(ctx).listMessages()).messages;
    expect(message).toMatchObject({
      status: "failed",
      error: "Couldn't reach the text service.",
    });

    provider.mockReset().mockImplementation(accepted);
    await messageMethods(ctx).retryMessage(message?.id ?? 0);
    await flushMessages(ctx);
    expect(await log()).toEqual(["sent"]);
    await expect(
      messageMethods(ctx).retryMessage(message?.id ?? 0),
    ).rejects.toMatchObject({ code: "not-found" });
  });

  it.each([
    ["an error page", () => new Response("<h1>Oops</h1>", { status: 500 })],
    ["an unknown answer", () => Response.json({ apikey: ["is invalid"] })],
  ])("leaves it to the owner after %s", async (_what, answer) => {
    provider.mockImplementation(() => Promise.resolve(answer()));
    await add("a");
    await flushMessages(ctx);
    minutes = 30;
    await flushMessages(ctx);
    expect(provider).toHaveBeenCalledTimes(1);
    expect(await log()).toEqual(["failed"]);
  });

  it("never sends again by itself when the text may have gone out", async () => {
    provider.mockRejectedValue(new DOMException("slow", "TimeoutError"));
    await add("a");
    await flushMessages(ctx);
    minutes = 30;
    await flushMessages(ctx);
    expect(provider).toHaveBeenCalledTimes(1);
    expect(await log()).toEqual(["failed"]);
  });

  it("gives up on a text stuck in sending after 10 minutes, not before", async () => {
    await add("a");
    await db
      .update(messages)
      .set({ status: "sending", attempts: 1, updatedAt: ctx.now() });
    minutes = 9;
    await flushMessages(ctx);
    expect(await log()).toEqual(["sending"]);
    minutes = 11;
    await flushMessages(ctx);
    expect(await log()).toEqual(["failed"]);
    expect(provider).not.toHaveBeenCalled();
  });
});
