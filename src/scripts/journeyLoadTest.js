const baseUrl = (process.argv[2] || "http://backend-alb-762803141.ap-south-1.elb.amazonaws.com").replace(/\/$/, "");
const virtualUsers = Math.max(Number(process.argv[3] || 15), 1);
const durationSeconds = Math.max(Number(process.argv[4] || 240), 10);

const runTag = Date.now().toString(36);
const endsAt = Date.now() + durationSeconds * 1000;

const stats = {
  total: 0,
  status2xx: 0,
  status429: 0,
  status5xx: 0,
  networkErr: 0,
  latencies: [],
  nodes: {}
};

const extractCookie = (response) => {
  const setCookie = response.headers.get("set-cookie");
  if (!setCookie) return "";
  return setCookie.split(";")[0];
};

const hit = async (path, { method = "GET", body, cookie = "" } = {}) => {
  const startedAt = performance.now();
  try {
    const res = await fetch(`${baseUrl}/api${path}`, {
      method,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(cookie ? { Cookie: cookie } : {})
      },
      ...(body ? { body: JSON.stringify(body) } : {})
    });

    stats.total += 1;
    stats.latencies.push(performance.now() - startedAt);

    if (res.status >= 200 && res.status < 300) stats.status2xx += 1;
    else if (res.status === 429) stats.status429 += 1;
    else if (res.status >= 500) stats.status5xx += 1;

    const payload = await res.json().catch(() => null);
    const node = payload?.data?.node;
    if (node?.hostname && node?.port) {
      const key = `${node.hostname}:${node.port}`;
      stats.nodes[key] = (stats.nodes[key] || 0) + 1;
    }

    return { res, cookie: extractCookie(res) || cookie };
  } catch {
    stats.total += 1;
    stats.networkErr += 1;
    return { res: null, cookie };
  }
};

const runVirtualUser = async (vuId) => {
  let iteration = 0;

  while (Date.now() < endsAt) {
    iteration += 1;
    const email = `journey_${runTag}_${vuId}_${iteration}@load.local`;
    const password = "Password123";

    const signup = await hit("/auth/signup", {
      method: "POST",
      body: { fullName: `Journey User ${vuId}`, email, password }
    });
    if (!signup.res || signup.res.status !== 201) continue;

    const login = await hit("/auth/login", {
      method: "POST",
      body: { email, password }
    });
    const cookie = login.cookie || signup.cookie;

    await hit("/wallet", { cookie });
    await hit("/users/stats", { cookie });
    await hit("/users?limit=20", { cookie });
  }
};

const run = async () => {
  console.log(`Starting realistic user-journey load test: ${baseUrl}`);
  console.log(`Virtual Users=${virtualUsers} | Duration=${durationSeconds}s (Signup -> Login -> Wallet -> Stats -> 1M Users)`);

  const startedAt = Date.now();
  let lastTotal = 0;

  const ticker = setInterval(() => {
    const elapsedSec = Math.round((Date.now() - startedAt) / 1000);
    const rps = ((stats.total - lastTotal) / 10).toFixed(1);
    lastTotal = stats.total;
    const avgMs = stats.latencies.length
      ? Math.round(stats.latencies.reduce((a, b) => a + b, 0) / stats.latencies.length)
      : 0;

    console.log(
      `[${elapsedSec}s] RPS=${rps} | Total=${stats.total} | 2xx=${stats.status2xx} | 429=${stats.status429} | 5xx=${stats.status5xx} | Avg=${avgMs}ms | Nodes=${Object.keys(stats.nodes).length}`
    );
  }, 10000);

  await Promise.all(Array.from({ length: virtualUsers }, (_, idx) => runVirtualUser(idx + 1)));
  clearInterval(ticker);

  console.log("--- Final Journey Load Summary ---");
  console.log(`Total Requests: ${stats.total} | 2xx: ${stats.status2xx} | 429: ${stats.status429} | 5xx: ${stats.status5xx} | NetworkErr: ${stats.networkErr}`);
  console.log("Discovered Backend Nodes:", stats.nodes);
};

run();
