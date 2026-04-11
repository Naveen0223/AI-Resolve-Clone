import { Router, type IRouter } from "express";
import { eq, desc, and } from "drizzle-orm";
import { db, incidentsTable, timelineEventsTable, servicesTable } from "@workspace/db";
import {
  CreateIncidentBody,
  UpdateIncidentBody,
  UpdateIncidentParams,
  GetIncidentParams,
  GetIncidentTimelineParams,
  AddTimelineEventBody,
  AddTimelineEventParams,
  ListIncidentsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function generateIncidentNumber(): string {
  const ts = Date.now().toString(36).toUpperCase();
  return `INC-${ts}`;
}

router.get("/incidents", async (req, res): Promise<void> => {
  const query = ListIncidentsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const { status, severity, limit = 50, offset = 0 } = query.data;

  const conditions = [];
  if (status) conditions.push(eq(incidentsTable.status, status));
  if (severity) conditions.push(eq(incidentsTable.severity, severity));

  const allIncidents = await db
    .select()
    .from(incidentsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(incidentsTable.createdAt))
    .limit(limit)
    .offset(offset);

  const total = allIncidents.length;

  // Enrich with service names
  const serviceIds = [...new Set(allIncidents.map((i) => i.serviceId).filter(Boolean) as number[])];
  const services = serviceIds.length > 0
    ? await db.select().from(servicesTable).where(
        serviceIds.length === 1
          ? eq(servicesTable.id, serviceIds[0])
          : eq(servicesTable.id, serviceIds[0])
      )
    : [];
  const serviceMap = new Map(services.map((s) => [s.id, s.name]));

  const incidents = allIncidents.map((i) => {
    const resolvedAt = i.resolvedAt;
    const mttr = resolvedAt
      ? Math.round((new Date(resolvedAt).getTime() - new Date(i.createdAt).getTime()) / 60000)
      : null;
    return {
      ...i,
      serviceName: i.serviceId ? (serviceMap.get(i.serviceId) ?? null) : null,
      mttr,
    };
  });

  res.json({ incidents, total });
});

router.post("/incidents", async (req, res): Promise<void> => {
  const parsed = CreateIncidentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [incident] = await db
    .insert(incidentsTable)
    .values({
      ...parsed.data,
      incidentNumber: generateIncidentNumber(),
      tags: parsed.data.tags ?? [],
    })
    .returning();

  // Auto-create timeline event
  await db.insert(timelineEventsTable).values({
    incidentId: incident.id,
    type: "status_change",
    message: `Incident created with severity: ${incident.severity}`,
    author: "System",
  });

  res.status(201).json({ ...incident, serviceName: null, mttr: null });
});

router.get("/incidents/:id", async (req, res): Promise<void> => {
  const params = GetIncidentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [incident] = await db.select().from(incidentsTable).where(eq(incidentsTable.id, params.data.id));
  if (!incident) {
    res.status(404).json({ error: "Incident not found" });
    return;
  }
  let serviceName: string | null = null;
  if (incident.serviceId) {
    const [svc] = await db.select().from(servicesTable).where(eq(servicesTable.id, incident.serviceId));
    serviceName = svc?.name ?? null;
  }
  const resolvedAt = incident.resolvedAt;
  const mttr = resolvedAt
    ? Math.round((new Date(resolvedAt).getTime() - new Date(incident.createdAt).getTime()) / 60000)
    : null;
  res.json({ ...incident, serviceName, mttr });
});

router.patch("/incidents/:id", async (req, res): Promise<void> => {
  const params = UpdateIncidentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateIncidentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };

  // Auto-set resolvedAt
  if (parsed.data.status === "resolved" || parsed.data.status === "closed") {
    const [existing] = await db.select().from(incidentsTable).where(eq(incidentsTable.id, params.data.id));
    if (existing && !existing.resolvedAt) {
      updateData.resolvedAt = new Date();
    }
  }

  const [incident] = await db
    .update(incidentsTable)
    .set(updateData as Parameters<typeof db.update>[0])
    .where(eq(incidentsTable.id, params.data.id))
    .returning();

  if (!incident) {
    res.status(404).json({ error: "Incident not found" });
    return;
  }

  // Add timeline event on status change
  if (parsed.data.status) {
    await db.insert(timelineEventsTable).values({
      incidentId: incident.id,
      type: "status_change",
      message: `Status changed to: ${parsed.data.status}`,
      author: "System",
    });
  }

  let serviceName: string | null = null;
  if (incident.serviceId) {
    const [svc] = await db.select().from(servicesTable).where(eq(servicesTable.id, incident.serviceId));
    serviceName = svc?.name ?? null;
  }
  const resolvedAt = incident.resolvedAt;
  const mttr = resolvedAt
    ? Math.round((new Date(resolvedAt).getTime() - new Date(incident.createdAt).getTime()) / 60000)
    : null;
  res.json({ ...incident, serviceName, mttr });
});

router.get("/incidents/:id/timeline", async (req, res): Promise<void> => {
  const params = GetIncidentTimelineParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const events = await db
    .select()
    .from(timelineEventsTable)
    .where(eq(timelineEventsTable.incidentId, params.data.id))
    .orderBy(timelineEventsTable.createdAt);
  res.json(events);
});

router.post("/incidents/:id/timeline", async (req, res): Promise<void> => {
  const params = AddTimelineEventParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = AddTimelineEventBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [event] = await db
    .insert(timelineEventsTable)
    .values({ ...parsed.data, incidentId: params.data.id })
    .returning();
  res.status(201).json(event);
});

export default router;
