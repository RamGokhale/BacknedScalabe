import { MetricsService } from "../../src/services/metrics.service.js";

describe("MetricsService", () => {
  test("returns fallback node metrics cleanly when AWS credentials are unavailable", async () => {
    const failingClient = () => ({
      send: async () => {
        throw new Error("Could not load credentials");
      }
    });

    const service = new MetricsService(failingClient);
    const overview = await service.getInfrastructureOverview();

    expect(overview.awsConnected).toBe(false);
    expect(overview.awsError).toMatch(/credentials/);
    expect(overview.node).toHaveProperty("hostname");
    expect(overview.resources).toHaveProperty("memoryUsedPct");
    expect(overview.pool).toHaveProperty("size");
  });
});
