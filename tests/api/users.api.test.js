import { jest } from "@jest/globals";
import request from "supertest";
import { usersService } from "../../src/services/users.service.js";
import { buildTestApp, signTestToken } from "../helpers/testApp.js";

const app = buildTestApp();
const authCookie = `accessToken=${signTestToken()}`;

describe("Users Explorer API", () => {
  afterEach(() => jest.restoreAllMocks());

  test("GET /api/users requires authentication", async () => {
    const res = await request(app).get("/api/users");
    expect(res.status).toBe(401);
  });

  test("GET /api/users coerces limit and cursor query params", async () => {
    const spy = jest.spyOn(usersService, "listUsers").mockResolvedValue({ users: [], hasMore: false, nextCursor: null });

    const res = await request(app).get("/api/users?cursor=999984").set("Cookie", authCookie);

    expect(res.status).toBe(200);
    expect(spy).toHaveBeenCalledWith({ limit: 20, cursor: 999984 });
  });

  test("GET /api/users rejects invalid limit or negative cursor", async () => {
    const badLimit = await request(app).get("/api/users?limit=5000").set("Cookie", authCookie);
    const badCursor = await request(app).get("/api/users?cursor=-5").set("Cookie", authCookie);
    expect(badLimit.status).toBe(400);
    expect(badCursor.status).toBe(400);
  });

  test("GET /api/users/stats routes before /:id", async () => {
    jest.spyOn(usersService, "getScaleStats").mockResolvedValue({ totalUsers: 1000003 });

    const res = await request(app).get("/api/users/stats").set("Cookie", authCookie);
    expect(res.status).toBe(200);
    expect(res.body.data.totalUsers).toBe(1000003);
  });

  test("GET /api/users/:id validates numeric id", async () => {
    const bad = await request(app).get("/api/users/abc").set("Cookie", authCookie);
    expect(bad.status).toBe(400);

    jest.spyOn(usersService, "getUserDetail").mockResolvedValue({ user: { id: 500000 }, transactions: [] });
    const good = await request(app).get("/api/users/500000").set("Cookie", authCookie);
    expect(good.status).toBe(200);
    expect(good.body.data.user.id).toBe(500000);
  });
});
