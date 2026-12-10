import { parseEnv } from "../../src/config/env.js";
import { toNamedParams } from "../../src/repositories/base.repository.js";
import { redact } from "../../src/utils/logger.js";

// WHAT: Unit tests for small shared building blocks.

const validEnv = {
  JWT_SECRET: "x".repeat(32),
  DB_HOST: "h",
  DB_USER: "u",
  DB_PASSWORD: "p"
};

describe("parseEnv", () => {
  test("applies defaults and converts strings to numbers and booleans", () => {
    const env = parseEnv({ ...validEnv, PORT: "5001", RATE_LIMIT_ENABLED: "false" });
    expect(env.PORT).toBe(5001);
    expect(env.RATE_LIMIT_ENABLED).toBe(false);
    expect(env.DB_NAME).toBe("scalable_db");
  });

  test("fails fast when JWT_SECRET is missing", () => {
    const { JWT_SECRET: _omit, ...withoutSecret } = validEnv;
    expect(() => parseEnv(withoutSecret)).toThrow(/JWT_SECRET/);
  });
});

describe("toNamedParams", () => {
  test("turns ? placeholders into @p0, @p1", () => {
    const { text, named } = toNamedParams("WHERE a = ? AND b = ?", [1, "x"]);
    expect(text).toBe("WHERE a = @p0 AND b = @p1");
    expect(named).toEqual({ p0: 1, p1: "x" });
  });

  test("throws when the parameter count does not match", () => {
    expect(() => toNamedParams("WHERE a = ?", [])).toThrow(/mismatch/);
  });
});

describe("redact", () => {
  test("hides secrets at any depth", () => {
    const result = redact({ email: "a@b.c", password: "123", nested: { authorization: "Bearer x" } });
    expect(result).toEqual({ email: "a@b.c", password: "[REDACTED]", nested: { authorization: "[REDACTED]" } });
  });
});
