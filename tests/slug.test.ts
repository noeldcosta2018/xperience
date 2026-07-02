import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { resolveEntitySlug } from "@/lib/tenant/slug";

const KEY = "NEXT_PUBLIC_DEV_ENTITY_SLUG";

describe("resolveEntitySlug", () => {
  let prev: string | undefined;
  beforeEach(() => {
    prev = process.env[KEY];
    process.env[KEY] = "wise";
  });
  afterEach(() => {
    if (prev === undefined) delete process.env[KEY];
    else process.env[KEY] = prev;
  });

  it("reads the slug from a real subdomain", () => {
    expect(resolveEntitySlug("rnd.qftalent.qa")).toBe("rnd");
  });

  it("strips the port", () => {
    expect(resolveEntitySlug("rnd.qftalent.qa:3000")).toBe("rnd");
  });

  it("an explicit override wins", () => {
    expect(resolveEntitySlug("rnd.qftalent.qa", "boardaffairs")).toBe("boardaffairs");
  });

  it("falls back to the dev default on localhost", () => {
    expect(resolveEntitySlug("localhost:3000")).toBe("wise");
  });

  it("falls back to the dev default for a bare IP", () => {
    expect(resolveEntitySlug("127.0.0.1:3000")).toBe("wise");
  });

  it("falls back for a non-subdomain host", () => {
    expect(resolveEntitySlug("qftalent.qa")).toBe("wise");
  });

  it("ignores www", () => {
    expect(resolveEntitySlug("www.qftalent.qa")).toBe("wise");
  });
});
