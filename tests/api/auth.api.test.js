import { jest } from "@jest/globals";
import request from "supertest";
import { authService } from "../../src/services/auth.service.js";
import { AppError } from "../../src/utils/AppError.js";
import { buildTestApp, signTestToken } from "../helpers/testApp.js";

const app = buildTestApp();

describe("Auth API", () => {
  afterEach(() => jest.restoreAllMocks());

  test("POST /api/auth/signup rejects invalid body with 400", async () => {
    const res = await request(app).post("/api/auth/signup").send({ fullName: "R", email: "bad", password: "1" });
    expect(res.status).toBe(400);
  });

  test("POST /api/auth/signup sets httpOnly cookie and omits token from body", async () => {
    jest.spyOn(authService, "signup").mockResolvedValue({
      user: { id: 1, email: "ram@test.local" },
      accessToken: "signed.jwt.token"
    });

    const res = await request(app)
      .post("/api/auth/signup")
      .send({ fullName: "Ram", email: "RAM@Test.local ", password: "Password123" });

    expect(res.status).toBe(201);
    expect(res.headers["set-cookie"][0]).toMatch(/accessToken=signed\.jwt\.token.*HttpOnly/);
    expect(JSON.stringify(res.body)).not.toContain("signed.jwt.token");
  });

  test("POST /api/auth/login returns 401 on wrong password", async () => {
    jest.spyOn(authService, "login").mockRejectedValue(AppError.unauthorized("Invalid email or password"));

    const res = await request(app).post("/api/auth/login").send({ email: "a@test.local", password: "nope" });
    expect(res.status).toBe(401);
  });

  test("GET /api/auth/me requires session cookie or bearer token", async () => {
    const unauthRes = await request(app).get("/api/auth/me");
    expect(unauthRes.status).toBe(401);

    jest.spyOn(authService, "getProfile").mockResolvedValue({ id: 42, email: "me@test.local" });
    const authRes = await request(app).get("/api/auth/me").set("Cookie", `accessToken=${signTestToken(42)}`);
    expect(authRes.status).toBe(200);
    expect(authRes.body.data.id).toBe(42);
  });

  test("POST /api/auth/logout clears session cookie", async () => {
    const res = await request(app).post("/api/auth/logout");
    expect(res.status).toBe(200);
    expect(res.headers["set-cookie"][0]).toMatch(/accessToken=;/);
  });
});
