import { describe, expect, it } from "vitest";

import { waitText } from "./queueWait";

describe("waitText", () => {
  it("says how many are ahead and how long", () => {
    expect(waitText(3, 25)).toBe("3 ahead · about 25 min");
  });

  it("says there is no wait only when nobody is ahead and a chair is free", () => {
    expect(waitText(0, 0)).toBe("No wait");
    expect(waitText(0, 20)).toBe("About 20 min");
  });
});
