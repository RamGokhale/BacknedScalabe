import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.BASE_URL || "http://backend-alb-762803141.ap-south-1.elb.amazonaws.com";
const AUTH_TOKEN = __ENV.AUTH_TOKEN || "";

export const options = {
  stages: [
    { duration: "20s", target: 50 },
    { duration: "30s", target: 200 },
    { duration: "30s", target: 500 },
    { duration: "20s", target: 0 }
  ],
  thresholds: {
    http_req_failed: ["rate<0.05"],
    http_req_duration: ["p(95)<1500"]
  }
};

export default function () {
  const healthRes = http.get(`${BASE_URL}/api/health/db`);
  check(healthRes, { "health/db status 200": (r) => r.status === 200 });

  if (AUTH_TOKEN) {
    const usersRes = http.get(`${BASE_URL}/api/users?limit=20`, {
      headers: { Authorization: `Bearer ${AUTH_TOKEN}` }
    });
    check(usersRes, { "users list status 200": (r) => r.status === 200 });
  }

  sleep(0.2);
}
