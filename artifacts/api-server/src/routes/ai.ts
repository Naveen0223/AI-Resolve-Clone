import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, incidentsTable, timelineEventsTable, servicesTable, runbooksTable } from "@workspace/db";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  AnalyzeIncidentParams,
  GenerateRunbookBody,
  GetSuggestedActionsParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/ai/analyze-incident/:id", async (req, res): Promise<void> => {
  const params = AnalyzeIncidentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [incident] = await db.select().from(incidentsTable).where(eq(incidentsTable.id, params.data.id));
  if (!incident) {
    res.status(404).json({ error: "Incident not found" });
    return;
  }

  const timeline = await db.select().from(timelineEventsTable).where(eq(timelineEventsTable.incidentId, params.data.id));

  let serviceName: string | null = null;
  if (incident.serviceId) {
    const [svc] = await db.select().from(servicesTable).where(eq(servicesTable.id, incident.serviceId));
    serviceName = svc?.name ?? null;
  }

  const prompt = `You are an expert Site Reliability Engineer performing a root cause analysis.

Incident Details:
- Title: ${incident.title}
- Description: ${incident.description}
- Severity: ${incident.severity}
- Status: ${incident.status}
- Service: ${serviceName ?? "Unknown"}
- Tags: ${incident.tags.join(", ")}

Timeline Events:
${timeline.map((e) => `[${e.type}] ${e.message}`).join("\n")}

Provide a structured root cause analysis in JSON format with these exact fields:
{
  "rootCause": "detailed explanation of the root cause",
  "confidence": 0.85,
  "affectedComponents": ["component1", "component2"],
  "suggestedFix": "specific steps to fix the issue",
  "preventionSteps": ["prevention step 1", "prevention step 2", "prevention step 3"]
}`;

  let analysis = {
    rootCause: "Unable to complete AI analysis at this time.",
    confidence: 0.5,
    affectedComponents: [serviceName ?? "Unknown Service"],
    suggestedFix: "Review service logs and recent deployments.",
    preventionSteps: ["Add monitoring", "Review deployment process", "Implement circuit breakers"],
  };

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5-mini",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
    });
    const content = completion.choices[0].message.content;
    if (content) {
      const parsed = JSON.parse(content);
      analysis = {
        rootCause: parsed.rootCause ?? analysis.rootCause,
        confidence: Math.min(1, Math.max(0, parsed.confidence ?? 0.7)),
        affectedComponents: parsed.affectedComponents ?? analysis.affectedComponents,
        suggestedFix: parsed.suggestedFix ?? analysis.suggestedFix,
        preventionSteps: parsed.preventionSteps ?? analysis.preventionSteps,
      };
    }
  } catch {
    req.log.warn("AI analysis failed, using fallback");
  }

  // Store AI summary on the incident
  await db.update(incidentsTable).set({ aiSummary: analysis.rootCause }).where(eq(incidentsTable.id, params.data.id));

  // Add to timeline
  await db.insert(timelineEventsTable).values({
    incidentId: params.data.id,
    type: "ai_analysis",
    message: `AI Analysis complete: ${analysis.rootCause.substring(0, 200)}...`,
    author: "AI Assistant",
  });

  // Find similar incidents
  const allIncidents = await db.select().from(incidentsTable).where(eq(incidentsTable.severity, incident.severity)).limit(3);
  const similarIncidents = allIncidents
    .filter((i) => i.id !== incident.id && i.resolvedAt)
    .map((i) => i.id)
    .slice(0, 3);

  res.json({
    incidentId: params.data.id,
    ...analysis,
    similarIncidents,
  });
});

router.post("/ai/generate-runbook", async (req, res): Promise<void> => {
  const parsed = GenerateRunbookBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let serviceName: string | null = null;
  if (parsed.data.serviceId) {
    const [svc] = await db.select().from(servicesTable).where(eq(servicesTable.id, parsed.data.serviceId));
    serviceName = svc?.name ?? null;
  }

  const prompt = `You are a senior SRE writing a comprehensive runbook for the following incident type.

Incident Type: ${parsed.data.incidentType}
Service: ${serviceName ?? "General"}
Additional Context: ${parsed.data.context ?? "None"}

Generate a detailed runbook in markdown format that includes:
1. Overview/Purpose
2. Severity Assessment
3. Immediate Response Steps (numbered)
4. Investigation Steps with specific commands
5. Common Root Causes
6. Resolution Steps
7. Escalation Path
8. Post-Incident Tasks

Return JSON with:
{
  "title": "runbook title",
  "category": "category name",
  "tags": ["tag1", "tag2"],
  "content": "full markdown content"
}`;

  let runbookData = {
    title: `Runbook: ${parsed.data.incidentType}`,
    category: "General",
    tags: ["auto-generated"],
    content: `# ${parsed.data.incidentType} Runbook\n\n## Overview\nThis runbook covers procedures for handling ${parsed.data.incidentType} incidents.\n\n## Response Steps\n1. Assess severity\n2. Notify on-call team\n3. Investigate root cause\n4. Implement fix\n5. Monitor recovery`,
  };

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5-mini",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
    });
    const content = completion.choices[0].message.content;
    if (content) {
      const aiData = JSON.parse(content);
      runbookData = {
        title: aiData.title ?? runbookData.title,
        category: aiData.category ?? runbookData.category,
        tags: aiData.tags ?? runbookData.tags,
        content: aiData.content ?? runbookData.content,
      };
    }
  } catch {
    req.log.warn("AI runbook generation failed, using fallback");
  }

  res.json(runbookData);
});

router.get("/ai/suggested-actions/:incidentId", async (req, res): Promise<void> => {
  const params = GetSuggestedActionsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [incident] = await db.select().from(incidentsTable).where(eq(incidentsTable.id, params.data.incidentId));
  if (!incident) {
    res.status(404).json({ error: "Incident not found" });
    return;
  }

  const prompt = `You are an SRE assistant. Given this incident, suggest 3-5 immediate remediation actions.

Incident: ${incident.title}
Description: ${incident.description}
Severity: ${incident.severity}
Tags: ${incident.tags.join(", ")}

Return JSON array:
[{
  "id": "action-1",
  "action": "action description",
  "reasoning": "why this helps",
  "priority": 1,
  "estimatedImpact": "high",
  "command": "optional shell command"
}]`;

  let actions = [
    {
      id: "action-1",
      action: "Check service health and recent deployments",
      reasoning: "Recent deployments are a common cause of incidents",
      priority: 1,
      estimatedImpact: "high" as const,
      command: "kubectl get deployments -n production",
    },
    {
      id: "action-2",
      action: "Review error logs for the affected service",
      reasoning: "Logs contain specific error messages that identify root cause",
      priority: 2,
      estimatedImpact: "high" as const,
      command: "kubectl logs -l app=service-name --tail=100 -n production",
    },
    {
      id: "action-3",
      action: "Check infrastructure metrics (CPU, memory, disk)",
      reasoning: "Resource exhaustion often triggers cascading failures",
      priority: 3,
      estimatedImpact: "medium" as const,
      command: null,
    },
  ];

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5-mini",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
    });
    const content = completion.choices[0].message.content;
    if (content) {
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) {
        actions = parsed;
      } else if (Array.isArray(parsed.actions)) {
        actions = parsed.actions;
      }
    }
  } catch {
    req.log.warn("AI suggested actions failed, using fallback");
  }

  res.json(actions);
});

export default router;
