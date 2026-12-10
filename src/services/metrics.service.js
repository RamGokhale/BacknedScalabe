import {
  CloudWatchClient,
  GetMetricDataCommand,
  ListMetricsCommand
} from "@aws-sdk/client-cloudwatch";
import { getPoolStats } from "../config/db.js";
import { env } from "../config/env.js";
import { getNodeInfo, getResourceMetrics } from "../utils/nodeInfo.js";

const CACHE_TTL_MS = 25000;
const LOOKBACK_MS = 15 * 60 * 1000;
const PERIOD_SECONDS = 60;

let cachedOverview = null;
let cacheExpiresAt = 0;

// Finds the ALB and TargetGroup dimensions automatically so no manual ARN config is needed.
const discoverAlbDimensions = async (client) => {
  const response = await client.send(
    new ListMetricsCommand({
      Namespace: "AWS/ApplicationELB",
      MetricName: "HealthyHostCount"
    })
  );

  const metric = response.Metrics?.[0];
  if (!metric?.Dimensions?.length) {
    return null;
  }

  const lbDim = metric.Dimensions.find((d) => d.Name === "LoadBalancer");
  const tgDim = metric.Dimensions.find((d) => d.Name === "TargetGroup");
  return lbDim && tgDim ? { loadBalancer: lbDim.Value, targetGroup: tgDim.Value } : null;
};

const buildQueries = (albDims) => {
  const queries = [
    {
      Id: "ec2_cpu",
      MetricStat: {
        Metric: {
          Namespace: "AWS/EC2",
          MetricName: "CPUUtilization",
          Dimensions: [{ Name: "AutoScalingGroupName", Value: env.ASG_NAME }]
        },
        Period: PERIOD_SECONDS,
        Stat: "Average"
      }
    },
    {
      Id: "rds_cpu",
      MetricStat: {
        Metric: {
          Namespace: "AWS/RDS",
          MetricName: "CPUUtilization",
          Dimensions: [{ Name: "DBInstanceIdentifier", Value: env.RDS_INSTANCE_ID }]
        },
        Period: PERIOD_SECONDS,
        Stat: "Average"
      }
    },
    {
      Id: "rds_conns",
      MetricStat: {
        Metric: {
          Namespace: "AWS/RDS",
          MetricName: "DatabaseConnections",
          Dimensions: [{ Name: "DBInstanceIdentifier", Value: env.RDS_INSTANCE_ID }]
        },
        Period: PERIOD_SECONDS,
        Stat: "Average"
      }
    }
  ];

  if (albDims) {
    queries.push(
      {
        Id: "healthy_hosts",
        MetricStat: {
          Metric: {
            Namespace: "AWS/ApplicationELB",
            MetricName: "HealthyHostCount",
            Dimensions: [
              { Name: "TargetGroup", Value: albDims.targetGroup },
              { Name: "LoadBalancer", Value: albDims.loadBalancer }
            ]
          },
          Period: PERIOD_SECONDS,
          Stat: "Average"
        }
      },
      {
        Id: "alb_requests",
        MetricStat: {
          Metric: {
            Namespace: "AWS/ApplicationELB",
            MetricName: "RequestCount",
            Dimensions: [{ Name: "LoadBalancer", Value: albDims.loadBalancer }]
          },
          Period: PERIOD_SECONDS,
          Stat: "Sum"
        }
      },
      {
        Id: "alb_latency",
        MetricStat: {
          Metric: {
            Namespace: "AWS/ApplicationELB",
            MetricName: "TargetResponseTime",
            Dimensions: [{ Name: "LoadBalancer", Value: albDims.loadBalancer }]
          },
          Period: PERIOD_SECONDS,
          Stat: "Average"
        }
      }
    );
  }

  return queries;
};

const latestValue = (result) => {
  const val = result?.Values?.[0];
  return typeof val === "number" ? Math.round(val * 100) / 100 : null;
};

const sumValues = (result) => {
  const values = result?.Values || [];
  if (!values.length) return null;
  return Math.round(values.reduce((acc, v) => acc + v, 0));
};

export class MetricsService {
  constructor(cwClientFactory = () => new CloudWatchClient({ region: env.AWS_REGION })) {
    this.cwClientFactory = cwClientFactory;
  }

  async fetchAwsMetrics() {
    const client = this.cwClientFactory();
    const albDims = await discoverAlbDimensions(client);
    const endTime = new Date();
    const startTime = new Date(endTime.getTime() - LOOKBACK_MS);

    const response = await client.send(
      new GetMetricDataCommand({
        StartTime: startTime,
        EndTime: endTime,
        ScanBy: "TimestampDescending",
        MetricDataQueries: buildQueries(albDims)
      })
    );

    const byId = Object.fromEntries((response.MetricDataResults || []).map((r) => [r.Id, r]));
    const latencySec = latestValue(byId.alb_latency);

    return {
      awsConnected: true,
      region: env.AWS_REGION,
      asgName: env.ASG_NAME,
      rdsInstanceId: env.RDS_INSTANCE_ID,
      activeServers: latestValue(byId.healthy_hosts),
      ec2CpuPct: latestValue(byId.ec2_cpu),
      rdsCpuPct: latestValue(byId.rds_cpu),
      rdsConnections: latestValue(byId.rds_conns),
      albRequests15m: sumValues(byId.alb_requests),
      albRequestsLastMin: latestValue(byId.alb_requests),
      albLatencyMs: latencySec !== null ? Math.round(latencySec * 1000) : null
    };
  }

  async getInfrastructureOverview() {
    const now = Date.now();
    if (!cachedOverview || now >= cacheExpiresAt) {
      try {
        cachedOverview = await this.fetchAwsMetrics();
      } catch (error) {
        cachedOverview = {
          awsConnected: false,
          region: env.AWS_REGION,
          asgName: env.ASG_NAME,
          rdsInstanceId: env.RDS_INSTANCE_ID,
          awsError: error.message
        };
      }
      cacheExpiresAt = now + CACHE_TTL_MS;
    }

    return {
      ...cachedOverview,
      node: getNodeInfo(),
      resources: getResourceMetrics(),
      pool: getPoolStats(),
      timestamp: new Date().toISOString()
    };
  }
}

export const metricsService = new MetricsService();
