import { describe, expect, it } from "vitest";
import { FOOTER_TEXT, OWNER_NAME } from "./config";

describe("config", () => {
  it("footer credits the owner by name, never a bare placeholder", () => {
    expect(FOOTER_TEXT).toBe(`Made with ❤️ by ${OWNER_NAME}`);
    expect(OWNER_NAME).not.toContain("{");
    expect(OWNER_NAME.trim().length).toBeGreaterThan(0);
  });
});
