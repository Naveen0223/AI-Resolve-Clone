import { Router, type IRouter } from "express";
import { eq, and, desc } from "drizzle-orm";
import { db, alertsTable, servicesTable } from "@workspace/db";
import {
  CreateAlertBody,
  UpdateAlertBody,
  UpdateAlertParams,
  ListAlertsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/alerts", async (req, res): Promise<void> => {
  const query = ListAlertsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const { status, severity, limit = 100 } = query.data;

  const conditions = [];
  if (status) conditions.push(eq(alertsTable.status, status));
  if (severity) conditions.push(eq(alertsTable.severity, severity));

  const alerts = await db
    .select()
    .from(alertsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(alertsTable.firedAt))
    .limit(limit);

  // Enrich with service names
  const serviceIds = [...new Set(alerts.map((a) => a.serviceId).filter(Boolean) as number[])];
  const services = serviceIds.length > 0
    ? await db.select().from(servicesTable)
    : [];
  const serviceMap = new Map(services.map((s) => [s.id, s.name]));

  const enriched = alerts.map((a) => ({
    ...a,
    serviceName: a.serviceId ? (serviceMap.get(a.serviceId) ?? null) : null,
  }));

  res.json(enriched);
});

router.post("/alerts", async (req, res): Promise<void> => {
  const parsed = CreateAlertBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [alert] = await db.insert(alertsTable).values(parsed.data).returning();
  res.status(201).json({ ...alert, serviceName: null });
});

router.patch("/alerts/:id", async (req, res): Promise<void> => {
  const params = UpdateAlertParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateAlertBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.status === "resolved") {
    updateData.resolvedAt = new Date();
  }

  const [alert] = await db
    .update(alertsTable)
    .set(updateData as Parameters<typeof db.update>[0])
    .where(eq(alertsTable.id, params.data.id))
    .returning();

  if (!alert) {
    res.status(404).json({ error: "Alert not found" });
    return;
  }

  let serviceName: string | null = null;
  if (alert.serviceId) {
    const [svc] = await db.select().from(servicesTable).where(eq(servicesTable.id, alert.serviceId));
    serviceName = svc?.name ?? null;
  }
  res.json({ ...alert, serviceName });
});

export default router;
