import os from "os";
import { env } from "../config/env.js";

// Identifies which EC2 host, port, and process handled a request (for ALB verification).
export const getNodeInfo = () => ({
  hostname: os.hostname(),
  port: String(env.PORT),
  processId: process.pid
});
