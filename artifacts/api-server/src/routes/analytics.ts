import { Router, type IRouter } from "express";
import { eq, and, gte, sql } from "drizzle-orm";
import { db, incidentsTable, alertsTable, servicesTable } from "@workspace/db";
import { GetIncidentsOverTimeQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/analytics/summary", async (_req, res): Promise<void> => {
  const now = new Date();
  const last7 = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const last30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const prev30Start = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

  const [allIncidents, firingAlerts, allServices] = await Promise.all([
    db.select().from(incidentsTable),
    db.select().from(alertsTable).where(eq(alertsTable.status, "firing")),
    db.select().from(servicesTable),
  ]);

  const openIncidents = allIncidents.filter((i) => i.status === "open" || i.status === "investigating");
  const criticalIncidents = openIncidents.filter((i) => i.severity === "critical");

  const resolvedRecent = allIncidents.filter(
    (i) => i.resolvedAt && new Date(i.createdAt) >= last30
  );
  const avgMttr = resolvedRecent.length > 0
    ? resolvedRecent.reduce((sum, i) => {
        const mttr = i.resolvedAt
          ? (new Date(i.resolvedAt).getTime() - new Date(i.createdAt).getTime()) / 60000
          : 0;
        return sum + mttr;
      }, 0) / resolvedRecent.length
    : 0;

  const prevResolved = allIncidents.filter(
    (i) => i.resolvedAt && new Date(i.createdAt) >= prev30Start && new Date(i.createdAt) < last30
  );
  const prevMttr = prevResolved.length > 0
    ? prevResolved.reduce((sum, i) => {
        const mttr = i.resolvedAt
          ? (new Date(i.resolvedAt).getTime() - new Date(i.createdAt).getTime()) / 60000
          : 0;
        return sum + mttr;
      }, 0) / prevResolved.length
    : 0;

  const mttrTrend = prevMttr > 0 ? ((avgMttr - prevMttr) / prevMttr) * 100 : 0;

  const servicesDown = allServices.filter((s) => s.healthStatus === "down").length;
  const servicesDegraded = allServices.filter((s) => s.healthStatus === "degraded").length;
  const servicesHealthy = allServices.filter((s) => s.healthStatus === "healthy").length;

  const incidentsLast7Days = allIncidents.filter((i) => new Date(i.createdAt) >= last7).length;
  const incidentsLast30Days = allIncidents.filter((i) => new Date(i.createdAt) >= last30).length;

  res.json({
    openIncidents: openIncidents.length,
    criticalIncidents: criticalIncidents.length,
    avgMttrMinutes: Math.round(avgMttr),
    firingAlerts: firingAlerts.length,
    servicesDown,
    servicesDegraded,
    servicesHealthy,
    incidentsLast7Days,
    incidentsLast30Days,
    mttrTrend: Math.round(mttrTrend * 10) / 10,
  });
});

router.get("/analytics/incidents-over-time", async (req, res): Promise<void> => {
  const query = GetIncidentsOverTimeQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const days = query.data.days ?? 30;
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const incidents = await db
    .select()
    .from(incidentsTable)
    .where(gte(incidentsTable.createdAt, cutoff));

  // Group by date
  const byDate = new Map<string, { critical: number; high: number; medium: number; low: number }>();

  // Initialize all dates
  for (let d = 0; d < days; d++) {
    const date = new Date(cutoff.getTime() + d * 24 * 60 * 60 * 1000);
    const key = date.toISOString().split("T")[0];
    byDate.set(key, { critical: 0, high: 0, medium: 0, low: 0 });
  }

  for (const incident of incidents) {
    const key = new Date(incident.createdAt).toISOString().split("T")[0];
    const existing = byDate.get(key);
    if (existing) {
      const sev = incident.severity as "critical" | "high" | "medium" | "low";
      if (sev in existing) existing[sev]++;
    }
  }

  const result = Array.from(byDate.entries()).map(([date, counts]) => ({
    date,
    ...counts,
    total: counts.critical + counts.high + counts.medium + counts.low,
  }));

  res.json(result);
});

router.get("/analytics/mttr", async (_req, res): Promise<void> => {
  const resolved = await db
    .select()
    .from(incidentsTable)
    .where(and(eq(incidentsTable.status, "resolved")));

  const services = await db.select().from(servicesTable);
  const serviceMap = new Map(services.map((s) => [s.id, s.name]));

  const byService = new Map<number, { totalMttr: number; count: number; name: string }>();

  for (const incident of resolved) {
    if (!incident.resolvedAt || !incident.serviceId) continue;
    const mttr = (new Date(incident.resolvedAt).getTime() - new Date(incident.createdAt).getTime()) / 60000;
    const existing = byService.get(incident.serviceId);
    if (existing) {
      existing.totalMttr += mttr;
      existing.count++;
    } else {
      byService.set(incident.serviceId, {
        totalMttr: mttr,
        count: 1,
        name: serviceMap.get(incident.serviceId) ?? `Service ${incident.serviceId}`,
      });
    }
  }

  const result = Array.from(byService.entries()).map(([serviceId, data]) => ({
    serviceId,
    serviceName: data.name,
    mttrMinutes: Math.round(data.totalMttr / data.count),
    incidentCount: data.count,
  }));

  res.json(result);
});

export default router;
