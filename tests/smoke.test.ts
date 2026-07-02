import { describe, it, expect } from "vitest";

// Baseline smoke test: proves the unit test toolchain runs under `npm run test`.
// Real domain tests arrive with the models in Phase 1.
describe("toolchain smoke", () => {
  it("runs vitest", () => {
    expect(1 + 1).toBe(2);
  });
});
