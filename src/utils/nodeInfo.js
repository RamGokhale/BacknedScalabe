import os from "os";
import { env } from "../config/env.js";

const BYTES_PER_MB = 1024 * 1024;
const toMb = (bytes) => Math.round(bytes / BYTES_PER_MB);

// Identifies which EC2 host, port, and process handled a request (for ALB verification).
export const getNodeInfo = () => ({
  hostname: os.hostname(),
  port: String(env.PORT),
  processId: process.pid
});

// Reads lightweight host and Node process resource metrics (no extra dependencies).
export const getResourceMetrics = () => {
  const totalMemBytes = os.totalmem();
  const freeMemBytes = os.freemem();
  const usedMemBytes = totalMemBytes - freeMemBytes;

  return {
    cpuCount: os.cpus().length,
    loadAvg1m: Math.round(os.loadavg()[0] * 100) / 100,
    totalMemMb: toMb(totalMemBytes),
    freeMemMb: toMb(freeMemBytes),
    memoryUsedPct: totalMemBytes ? Math.round((usedMemBytes / totalMemBytes) * 100) : 0,
    processRssMb: toMb(process.memoryUsage().rss),
    uptimeSec: Math.round(process.uptime())
  };
};
