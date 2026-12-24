// @vitest-environment node
import type * as NextServer from "next/server";
import { NextRequest } from "next/server";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { createSession } from "@/lib/server/auth";
import type { Ctx } from "@/lib/server/context";
import type * as ServerData from "@/lib/server/data";
import type { Db } from "@/lib/server/db/client";
import { messages, queueEntries } from "@/lib/server/db/schema";
import { createTestDb, resetTestDb } from "@/lib/server/db/testing";
import { POST } from "./route";

const NOW = new Date("2026-12-24T10:00:00+08:00");
const test = vi.hoisted(() => ({
  db: undefined as unknown,
  background: [] as Promise<unknown>[],
  revalidateTag: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidateTag: test.revalidateTag }));
vi.mock("next/server", async (original) => ({
  ...(await original<typeof NextServer>()),
  after: (work: () => Promise<unknown>) => test.background.push(work()),
}));
vi.mock("@/lib/server/data", async (original) => ({
  ...(await original<typeof ServerData>()),
  serverCtx: (isOwner: boolean): Ctx => ({
    db: test.db as Db,
    now: () => NOW,
    isOwner,
  }),
}));

let db: Db;
beforeAll(async () => {
  db = await createTestDb();
});
beforeEach(async () => {
  await resetTestDb(db);
  test.db = db;
  test.background.length = 0;
  test.revalidateTag.mockReset();
  vi.stubEnv("ADMIN_PASSWORD", "clean-fade-daily");
  vi.stubEnv("SESSION_SECRET", "secret");
  vi.stubEnv("SEMAPHORE_API_KEY", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function call(
  method: string,
  args: unknown,
  {
    isOwner = false,
    headers = {},
  }: { isOwner?: boolean; headers?: Record<string, string> } = {},
) {
  const { name, value } = createSession(new Date());
  const response = await POST(
    new NextRequest(`https://shop.test/api/data/${method}`, {
      method: "POST",
      headers: {
        host: "shop.test",
        "content-type": "application/json",
        "x-forwarded-for": "1.1.1.1",
        ...(isOwner ? { cookie: `${name}=${value}` } : {}),
        ...headers,
      },
      body: typeof args === "string" ? args : JSON.stringify(args),
    }),
    { params: Promise.resolve({ method }) },
  );
  await Promise.all(test.background);
  return { response, status: response.status, body: await response.json() };
}

const newBooking = {
  serviceId: "fade",
  barberId: "jun",
  date: "2026-12-28",
  time: "10:00",
  fullName: "Test Guest",
  phone: "0917 123 4567",
};

describe("who may call what", () => {
  it("answers a public method, never from a cache", async () => {
    const { response, body } = await call("getServices", []);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(body.data).toHaveLength(6);
  });

  it("answers 404 for a method that doesn't exist", async () => {
    for (const method of ["nope", "toString", "__proto__"])
      expect(await call(method, [])).toMatchObject({
        status: 404,
        body: { error: { code: "not-found" } },
      });
  });

  it("answers owner methods only with a valid login", async () => {
    expect(await call("listClients", [])).toMatchObject({
      status: 401,
      body: { error: { code: "signed-out" } },
    });
    const fake = { cookie: "owner-session=9999999999999.x" };
    expect(await call("listClients", [], { headers: fake })).toMatchObject({
      status: 401,
    });
    expect(await call("listClients", [], { isOwner: true })).toMatchObject({
      status: 200,
      body: { data: [] },
    });
  });

  it("refuses requests from another website", async () => {
    for (const origin of ["https://evil.test", "null"])
      expect(
        await call("getServices", [], { headers: { origin } }),
      ).toMatchObject({ status: 403 });
    const own = { origin: "https://shop.test" };
    expect(await call("getServices", [], { headers: own })).toMatchObject({
      status: 200,
    });
  });
});

describe("the body", () => {
  it("must be a JSON array of at most 3 things and 20 KB", async () => {
    const tooBig = JSON.stringify(["a".repeat(20 * 1024)]);
    for (const args of ["{oops", "", { a: 1 }, [1, 2, 3, 4], tooBig])
      expect(await call("getBarber", args)).toMatchObject({
        status: 400,
        body: { error: { code: "invalid" } },
      });
    expect(await call("getBarber", ["jun"])).toMatchObject({
      status: 200,
      body: { data: { name: "Jun" } },
    });
  });

  it("must be sent as JSON", async () => {
    const headers = { "content-type": "text/plain" };
    expect(await call("getServices", [], { headers })).toMatchObject({
      status: 415,
    });
  });

  it("can hold anything without breaking the server", async () => {
    for (const odd of [null, 5, {}, ["x"], "null\u0000byte"])
      for (const method of ["getBarber", "getBooking", "removeFromQueue"])
        expect((await call(method, [odd])).status).toBe(400);
  });
});

describe("answers", () => {
  it("books, sends the text right away, and maps a taken time to 409", async () => {
    const booked = await call("createBooking", [newBooking]);
    expect(booked).toMatchObject({
      status: 200,
      body: { data: { barberId: "jun", status: "confirmed" } },
    });
    const texts = await db.select().from(messages);
    expect(texts.map((m) => [m.kind, m.status])).toEqual([
      ["confirmation", "recorded"],
    ]);
    const other = { ...newBooking, phone: "0917 000 0002" };
    expect(await call("createBooking", [other])).toMatchObject({
      status: 409,
      body: { error: { code: "slot-taken" } },
    });
  });

  it("sends null for a method that returns nothing", async () => {
    const { body } = await call("removeFromQueue", ["unknown"]);
    expect(body).toEqual({ data: null });
  });

  it("refreshes the public pages only when shop data changes", async () => {
    await call("getSettings", [], { isOwner: true });
    expect(test.revalidateTag).not.toHaveBeenCalled();
    await call("updateSettings", [{ cancellationHours: 4 }], { isOwner: true });
    expect(test.revalidateTag).toHaveBeenCalledWith("shop", { expire: 0 });
  });

  it("hides the details of a crash, and logs no personal data", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const crash = Object.assign(
      new Error("Failed query: insert Test Guest 09171234567"),
      {
        cause: Object.assign(new Error("Key (phone)=(09171234567)"), {
          code: "23505",
        }),
      },
    );
    test.db = {
      insert: () => {
        throw crash;
      },
    };
    expect(await call("createBooking", [newBooking])).toMatchObject({
      status: 500,
      body: {
        error: { message: "Something went wrong on our side. Try again." },
      },
    });
    const logged = String(log.mock.calls);
    expect(logged).toContain("createBooking: Error code 23505");
    expect(logged).not.toMatch(/0917|Test Guest/);
  });
});

it("limits how often one visitor can join the line, but not the owner", async () => {
  const join = (options?: Parameters<typeof call>[2]) =>
    call("joinQueue", [{ name: "Tony", serviceId: "fade" }], options);
  // A busy hour on the shop's own Wi-Fi: everyone shares one address, and the line keeps moving.
  for (let n = 0; n < 60; n++) {
    expect((await join()).status).toBe(200);
    await db.delete(queueEntries);
  }
  expect(await join()).toMatchObject({
    status: 429,
    body: { error: { code: "too-many" } },
  });
  const other = { headers: { "x-forwarded-for": "2.2.2.2" } };
  expect((await join(other)).status).toBe(200);
  expect((await join({ isOwner: true })).status).toBe(200);
});
