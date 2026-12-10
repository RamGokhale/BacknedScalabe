const baseUrl = (process.argv[2] || process.env.LOAD_TEST_URL || "http://127.0.0.1:5000/api/health").replace(/\/$/, "");
const concurrency = Math.max(Number(process.argv[3] || process.env.LOAD_CONCURRENCY || 50), 1);
const totalRequests = Math.max(Number(process.argv[4] || process.env.LOAD_REQUESTS || 1000), 1);
const method = (process.env.LOAD_METHOD || "GET").toUpperCase();
const rawBody = process.env.LOAD_BODY || "";
const token = process.env.LOAD_TEST_TOKEN || "";

const baseHeaders = {
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
  ...(rawBody ? { "Content-Type": "application/json" } : {})
};

const runTag = Date.now().toString(36);
const latencies = [];
const statusCounts = {};
const nodeHits = {};
let completed = 0;
let networkErrors = 0;
let nextIndex = 0;

const worker = async () => {
  while (nextIndex < totalRequests) {
    const current = nextIndex;
    nextIndex += 1;

    const body = rawBody
      ? rawBody.replaceAll("{{id}}", `${runTag}_${current}`)
      : undefined;

    const start = performance.now();
    try {
      const response = await fetch(baseUrl, {
        method,
        headers: baseHeaders,
        ...(body ? { body } : {})
      });
      const elapsed = performance.now() - start;
      latencies.push(elapsed);

      statusCounts[response.status] = (statusCounts[response.status] || 0) + 1;

      const payload = await response.json().catch(() => null);
      const nodeData = payload?.data?.node || payload?.data;
      if (nodeData?.hostname && nodeData?.port) {
        const key = `${nodeData.hostname}:${nodeData.port}`;
        nodeHits[key] = (nodeHits[key] || 0) + 1;
      }
    } catch {
      networkErrors += 1;
    } finally {
      completed += 1;
    }
  }
};

const run = async () => {
  console.log(`Starting load test: ${method} ${baseUrl} virtualUsers=${concurrency} totalRequests=${totalRequests}`);
  const startedAt = performance.now();

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  const totalSec = Math.max((performance.now() - startedAt) / 1000, 0.001);
  const sorted = [...latencies].sort((a, b) => a - b);
  const percentile = (p) => {
    if (!sorted.length) return 0;
    const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * p));
    return Math.round(sorted[idx] * 100) / 100;
  };
  const avg = sorted.length
    ? Math.round((sorted.reduce((sum, x) => sum + x, 0) / sorted.length) * 100) / 100
    : 0;

  console.log("--- Load Test Summary ---");
  console.log(`Completed: ${completed} | Network Errors: ${networkErrors}`);
  console.log(`Total Time: ${totalSec.toFixed(2)}s | Throughput: ${(completed / totalSec).toFixed(1)} req/s`);
  console.log(`Latency (ms): avg=${avg} p50=${percentile(0.5)} p95=${percentile(0.95)} p99=${percentile(0.99)}`);
  console.log("HTTP Status Codes:", statusCounts);
  if (Object.keys(nodeHits).length > 0) {
    console.log("Backend Node Distribution:", nodeHits);
  }
};

run();
