import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, runbooksTable, servicesTable } from "@workspace/db";
import {
  CreateRunbookBody,
  UpdateRunbookBody,
  UpdateRunbookParams,
  GetRunbookParams,
  ListRunbooksQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/runbooks", async (req, res): Promise<void> => {
  const query = ListRunbooksQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const { category } = query.data;

  const runbooks = category
    ? await db.select().from(runbooksTable).where(eq(runbooksTable.category, category)).orderBy(desc(runbooksTable.updatedAt))
    : await db.select().from(runbooksTable).orderBy(desc(runbooksTable.updatedAt));

  const serviceIds = [...new Set(runbooks.map((r) => r.serviceId).filter(Boolean) as number[])];
  const services = serviceIds.length > 0
    ? await db.select().from(servicesTable)
    : [];
  const serviceMap = new Map(services.map((s) => [s.id, s.name]));

  const enriched = runbooks.map((r) => ({
    ...r,
    serviceName: r.serviceId ? (serviceMap.get(r.serviceId) ?? null) : null,
  }));

  res.json(enriched);
});

router.post("/runbooks", async (req, res): Promise<void> => {
  const parsed = CreateRunbookBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [runbook] = await db
    .insert(runbooksTable)
    .values({ ...parsed.data, tags: parsed.data.tags ?? [] })
    .returning();
  res.status(201).json({ ...runbook, serviceName: null });
});

router.get("/runbooks/:id", async (req, res): Promise<void> => {
  const params = GetRunbookParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [runbook] = await db.select().from(runbooksTable).where(eq(runbooksTable.id, params.data.id));
  if (!runbook) {
    res.status(404).json({ error: "Runbook not found" });
    return;
  }
  let serviceName: string | null = null;
  if (runbook.serviceId) {
    const [svc] = await db.select().from(servicesTable).where(eq(servicesTable.id, runbook.serviceId));
    serviceName = svc?.name ?? null;
  }
  res.json({ ...runbook, serviceName });
});

router.patch("/runbooks/:id", async (req, res): Promise<void> => {
  const params = UpdateRunbookParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateRunbookBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [runbook] = await db
    .update(runbooksTable)
    .set(parsed.data)
    .where(eq(runbooksTable.id, params.data.id))
    .returning();
  if (!runbook) {
    res.status(404).json({ error: "Runbook not found" });
    return;
  }
  let serviceName: string | null = null;
  if (runbook.serviceId) {
    const [svc] = await db.select().from(servicesTable).where(eq(servicesTable.id, runbook.serviceId));
    serviceName = svc?.name ?? null;
  }
  res.json({ ...runbook, serviceName });
});

export default router;
