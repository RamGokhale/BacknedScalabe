import { jest } from "@jest/globals";
import request from "supertest";
import { baseRepository } from "../../src/repositories/base.repository.js";
import { buildTestApp } from "../helpers/testApp.js";

const app = buildTestApp();

describe("GET /api/health", () => {
  test("returns 200 with node info", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: "UP" });
  });
});

describe("GET /api/health/db", () => {
  afterEach(() => jest.restoreAllMocks());

  test("returns 500 when database fails", async () => {
    jest.spyOn(baseRepository, "ping").mockRejectedValue(new Error("connect ETIMEOUT secret-host:1433"));

    const res = await request(app).get("/api/health/db");
    expect(res.status).toBe(500);
    expect(res.body.success).toBe(false);
  });
});

describe("Unknown route", () => {
  test("returns JSON 404", async () => {
    const res = await request(app).get("/api/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
