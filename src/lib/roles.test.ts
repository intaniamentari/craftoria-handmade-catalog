import { expect, it } from "vitest";
import { roleOf } from "./roles";

it("reads the role from app_metadata only, and treats anything else as a user", () => {
  expect(roleOf({ app_metadata: { role: "admin" } })).toBe("admin");
  expect(roleOf({ app_metadata: { role: "demo" } })).toBe("demo");
  expect(roleOf({ app_metadata: { role: "superuser" } })).toBe("user");
  expect(roleOf({ app_metadata: {} })).toBe("user");
  expect(roleOf(null)).toBe("user");
  // A role a user typed into their own sign-up data is ignored.
  expect(roleOf({ user_metadata: { role: "admin" } } as never)).toBe("user");
});
