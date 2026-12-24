import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { useLoad } from "./useLoad";

afterEach(cleanup);

const later = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
};

describe("useLoad", () => {
  it("ignores a slow answer for a load that was replaced", async () => {
    const slow = later<string>();
    const slowLoad = () => slow.promise;
    const fastLoad = () => Promise.resolve("fast");
    const { result, rerender } = renderHook(({ load }) => useLoad(load), {
      initialProps: { load: slowLoad },
    });
    rerender({ load: fastLoad });
    await waitFor(() => expect(result.current.data).toBe("fast"));

    await act(async () => slow.resolve("slow"));
    expect(result.current.data).toBe("fast");
  });

  it("reports an error, then loads again on retry", async () => {
    let calls = 0;
    const load = () =>
      ++calls === 1 ? Promise.reject(new Error("offline")) : Promise.resolve(7);
    const { result } = renderHook(() => useLoad(load));
    await waitFor(() => expect(result.current.error).toBe("offline"));

    act(() => result.current.retry());
    expect(result.current.data).toBeUndefined();
    await waitFor(() => expect(result.current.data).toBe(7));
  });

  it("keeps the data on screen while reload fetches again", async () => {
    let n = 0;
    const load = () => Promise.resolve(++n);
    const { result } = renderHook(() => useLoad(load));
    await waitFor(() => expect(result.current.data).toBe(1));

    act(() => result.current.reload());
    expect(result.current.data).toBe(1);
    await waitFor(() => expect(result.current.data).toBe(2));
  });

  it("keeps the data on screen when a refresh fails", async () => {
    let calls = 0;
    const load = () =>
      ++calls === 2
        ? Promise.reject(new Error("offline"))
        : Promise.resolve(`answer ${calls}`);
    const seen: (string | undefined)[] = [];
    renderHook(() => {
      const { data, error } = useLoad(load, { refreshMs: 30 });
      seen.push(error ?? data);
    });
    await waitFor(() => expect(seen).toContain("answer 3"));
    expect(seen.slice(0, 3)).toEqual([undefined, "answer 1", "answer 3"]);
  });
});
