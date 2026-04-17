import { useState } from "react";
import { useParams, useLocation, Link } from "wouter";
import {
  ArrowLeft,
  Brain,
  Zap,
  Clock,
  User,
  Tag,
  AlertTriangle,
  CheckCircle,
  MessageSquare,
  BookOpen,
  ShieldCheck,
  ChevronRight,
  Target,
  Lightbulb,
  ListChecks,
  Percent,
} from "lucide-react";
import {
  useGetIncident,
  useGetIncidentTimeline,
  useGetSuggestedActions,
  useUpdateIncident,
  useAnalyzeIncident,
  useAddTimelineEvent,
  useListRunbooks,
  getGetIncidentQueryKey,
  getGetIncidentTimelineQueryKey,
  getGetSuggestedActionsQueryKey,
  getListIncidentsQueryKey,
  getListRunbooksQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { severityBg, statusBg, formatDuration, timeAgo } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const timelineIcons: Record<string, React.ElementType> = {
  note: MessageSquare,
  status_change: CheckCircle,
  alert_fired: AlertTriangle,
  ai_analysis: Brain,
  action_taken: Zap,
  escalation: User,
};

interface RcaResult {
  rootCause: string;
  confidence: number;
  affectedComponents: string[];
  suggestedFix: string;
  preventionSteps: string[];
  similarIncidents?: number[];
}

function ConfidenceMeter({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const color =
    pct >= 80 ? "bg-green-500" : pct >= 60 ? "bg-yellow-500" : "bg-red-500";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-muted rounded-full h-1.5 overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-mono text-muted-foreground w-8 text-right">{pct}%</span>
    </div>
  );
}

export default function IncidentDetail() {
  const { id } = useParams<{ id: string }>();
  const incidentId = parseInt(id, 10);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [note, setNote] = useState("");
  const [rcaResult, setRcaResult] = useState<RcaResult | null>(null);
  const [activeTab, setActiveTab] = useState<"rca" | "actions">("rca");

  const incident = useGetIncident(incidentId, {
    query: { enabled: !!incidentId, queryKey: getGetIncidentQueryKey(incidentId) },
  });
  const timeline = useGetIncidentTimeline(incidentId, {
    query: { enabled: !!incidentId, queryKey: getGetIncidentTimelineQueryKey(incidentId) },
  });
  const suggestedActions = useGetSuggestedActions(incidentId, {
    query: {
      enabled: !!rcaResult,
      queryKey: getGetSuggestedActionsQueryKey(incidentId),
    },
  });
  const allRunbooks = useListRunbooks(
    {},
    { query: { queryKey: getListRunbooksQueryKey({}) } }
  );

  const updateMutation = useUpdateIncident({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetIncidentQueryKey(incidentId) });
        queryClient.invalidateQueries({ queryKey: getListIncidentsQueryKey() });
        toast({ title: "Incident updated" });
      },
    },
  });

  const analyzeMutation = useAnalyzeIncident({
    mutation: {
      onSuccess: (data) => {
        setRcaResult({
          rootCause: (data as RcaResult).rootCause,
          confidence: (data as RcaResult).confidence,
          affectedComponents: (data as RcaResult).affectedComponents ?? [],
          suggestedFix: (data as RcaResult).suggestedFix,
          preventionSteps: (data as RcaResult).preventionSteps ?? [],
          similarIncidents: (data as RcaResult).similarIncidents,
        });
        queryClient.invalidateQueries({ queryKey: getGetIncidentQueryKey(incidentId) });
        queryClient.invalidateQueries({ queryKey: getGetIncidentTimelineQueryKey(incidentId) });
        toast({ title: "AI Root Cause Analysis complete" });
      },
    },
  });

  const addNoteMutation = useAddTimelineEvent({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetIncidentTimelineQueryKey(incidentId) });
        setNote("");
      },
    },
  });

  const inc = incident.data;

  if (incident.isLoading) {
    return <div className="text-muted-foreground text-sm">Loading incident...</div>;
  }
  if (!inc) {
    return <div className="text-muted-foreground text-sm">Incident not found</div>;
  }

  const statuses = ["open", "investigating", "resolved", "closed"] as const;

  // Match runbooks to this incident by tags or category
  const runbookList = Array.isArray(allRunbooks.data) ? allRunbooks.data : [];
  const incidentTags = inc.tags ?? [];
  const suggestedRunbooks = runbookList
    .filter((rb) => {
      const rbTags = rb.tags ?? [];
      const rbCategory = (rb.category ?? "").toLowerCase();
      const hasTagOverlap = rbTags.some((t) =>
        incidentTags.some(
          (it) =>
            it.toLowerCase().includes(t.toLowerCase()) ||
            t.toLowerCase().includes(it.toLowerCase())
        )
      );
      const titleMatch = rb.title.toLowerCase().split(" ").some((word) =>
        incidentTags.some((it) => it.toLowerCase().includes(word))
      );
      const serviceMatch =
        inc.serviceName &&
        (rb.title.toLowerCase().includes(inc.serviceName.toLowerCase()) ||
          rbCategory.includes(inc.serviceName.toLowerCase()));
      return hasTagOverlap || titleMatch || serviceMatch;
    })
    .slice(0, 3);

  const hasAiAnalysis = !!rcaResult || !!inc.aiSummary;

  return (
    <div className="space-y-6 max-w-6xl" data-testid="incident-detail-page">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setLocation("/incidents")}
          className="p-1.5 rounded hover:bg-muted transition-colors text-muted-foreground"
          data-testid="button-back"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono text-muted-foreground">{inc.incidentNumber}</span>
            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${severityBg(inc.severity)}`}>
              {inc.severity}
            </span>
            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${statusBg(inc.status)}`}>
              {inc.status}
            </span>
          </div>
          <h1 className="text-xl font-bold text-foreground mt-1">{inc.title}</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content (left 2 cols) */}
        <div className="lg:col-span-2 space-y-5">
          {/* Description */}
          <div className="bg-card border border-border rounded-lg p-5">
            <h2 className="text-sm font-semibold mb-2">Description</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">{inc.description}</p>
          </div>

          {/* AI RCA + Runbook Panel */}
          <div className="bg-card border border-border rounded-lg overflow-hidden">
            {/* Panel header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <div className="flex items-center gap-2">
                <Brain className="h-4 w-4 text-purple-400" />
                <h2 className="text-sm font-semibold">AI Root Cause Analysis</h2>
                {hasAiAnalysis && (
                  <span className="text-xs px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20 font-medium">
                    Complete
                  </span>
                )}
              </div>
              <button
                onClick={() => analyzeMutation.mutate({ id: incidentId })}
                disabled={analyzeMutation.isPending}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-500/10 text-purple-400 border border-purple-500/20 rounded-md text-xs font-medium hover:bg-purple-500/20 disabled:opacity-50 transition-colors"
                data-testid="button-run-ai-analysis"
              >
                <Brain className="h-3.5 w-3.5" />
                {analyzeMutation.isPending ? "Analyzing…" : hasAiAnalysis ? "Re-analyze" : "Run RCA"}
              </button>
            </div>

            {analyzeMutation.isPending && (
              <div className="px-5 py-8 text-center">
                <div className="inline-flex items-center gap-2 text-sm text-purple-400">
                  <Brain className="h-4 w-4 animate-pulse" />
                  AI is analyzing the incident…
                </div>
              </div>
            )}

            {!analyzeMutation.isPending && !hasAiAnalysis && (
              <div className="px-5 py-8 text-center text-sm text-muted-foreground">
                Run an AI Root Cause Analysis to get structured insights, suggested fixes, and prevention steps.
              </div>
            )}

            {!analyzeMutation.isPending && hasAiAnalysis && (
              <div className="p-5 space-y-5">
                {/* Tabs */}
                <div className="flex gap-1 p-1 bg-muted/40 rounded-lg w-fit">
                  {(["rca", "actions"] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                        activeTab === tab
                          ? "bg-card text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {tab === "rca" ? "Root Cause" : "Actions"}
                    </button>
                  ))}
                </div>

                {activeTab === "rca" && (
                  <div className="space-y-4">
                    {/* Confidence */}
                    {rcaResult && (
                      <div className="p-3 bg-muted/30 border border-border rounded-md">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                            <Percent className="h-3 w-3" /> AI Confidence
                          </span>
                        </div>
                        <ConfidenceMeter value={rcaResult.confidence} />
                      </div>
                    )}

                    {/* Root Cause */}
                    <div>
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <Target className="h-3.5 w-3.5 text-red-400" />
                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Root Cause</span>
                      </div>
                      <div className="p-3 bg-red-500/5 border border-red-500/10 rounded-md">
                        <p className="text-sm text-foreground leading-relaxed">
                          {rcaResult?.rootCause ?? inc.aiSummary}
                        </p>
                      </div>
                    </div>

                    {/* Affected Components */}
                    {rcaResult && rcaResult.affectedComponents.length > 0 && (
                      <div>
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <AlertTriangle className="h-3.5 w-3.5 text-orange-400" />
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Affected Components</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {rcaResult.affectedComponents.map((c) => (
                            <span key={c} className="px-2 py-0.5 bg-orange-500/10 text-orange-400 border border-orange-500/20 rounded text-xs font-medium">
                              {c}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Suggested Fix */}
                    {rcaResult && (
                      <div>
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <Lightbulb className="h-3.5 w-3.5 text-yellow-400" />
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Suggested Fix</span>
                        </div>
                        <div className="p-3 bg-yellow-500/5 border border-yellow-500/10 rounded-md">
                          <p className="text-sm text-foreground leading-relaxed">{rcaResult.suggestedFix}</p>
                        </div>
                      </div>
                    )}

                    {/* Prevention Steps */}
                    {rcaResult && rcaResult.preventionSteps.length > 0 && (
                      <div>
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <ShieldCheck className="h-3.5 w-3.5 text-green-400" />
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Prevention Steps</span>
                        </div>
                        <div className="space-y-1.5">
                          {rcaResult.preventionSteps.map((step, i) => (
                            <div key={i} className="flex items-start gap-2.5">
                              <span className="flex-shrink-0 h-5 w-5 rounded-full bg-green-500/10 text-green-400 flex items-center justify-center text-xs font-bold mt-0.5">
                                {i + 1}
                              </span>
                              <p className="text-sm text-muted-foreground leading-relaxed">{step}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Relevant Runbooks */}
                    {suggestedRunbooks.length > 0 && (
                      <div>
                        <div className="flex items-center gap-1.5 mb-2">
                          <BookOpen className="h-3.5 w-3.5 text-blue-400" />
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Relevant Runbooks</span>
                        </div>
                        <div className="space-y-2">
                          {suggestedRunbooks.map((rb) => (
                            <Link
                              key={rb.id}
                              href={`/runbooks/${rb.id}`}
                              className="flex items-center justify-between p-3 bg-blue-500/5 border border-blue-500/10 rounded-md hover:border-blue-500/30 hover:bg-blue-500/10 transition-colors group"
                              data-testid={`suggested-runbook-${rb.id}`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <BookOpen className="h-3.5 w-3.5 text-blue-400 flex-shrink-0" />
                                <div className="min-w-0">
                                  <div className="text-sm font-medium text-foreground truncate">{rb.title}</div>
                                  {rb.category && (
                                    <div className="text-xs text-muted-foreground">{rb.category}</div>
                                  )}
                                </div>
                              </div>
                              <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-blue-400 flex-shrink-0 transition-colors" />
                            </Link>
                          ))}
                        </div>
                        <Link
                          href="/runbooks"
                          className="block mt-2 text-xs text-center text-primary hover:underline"
                        >
                          Browse all runbooks →
                        </Link>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "actions" && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-1.5">
                      <ListChecks className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Suggested Actions</span>
                    </div>
                    {suggestedActions.isLoading ? (
                      <div className="py-6 text-center text-sm text-muted-foreground">Loading suggested actions…</div>
                    ) : Array.isArray(suggestedActions.data) && suggestedActions.data.length > 0 ? (
                      suggestedActions.data.map((action) => (
                        <div
                          key={action.id}
                          className="flex items-start gap-3 p-3 bg-card border border-border rounded-md"
                          data-testid={`suggested-action-${action.id}`}
                        >
                          <span className={`flex-shrink-0 text-xs px-1.5 py-0.5 rounded font-medium mt-0.5 ${
                            action.estimatedImpact === "high"
                              ? "bg-red-500/10 text-red-400"
                              : action.estimatedImpact === "medium"
                              ? "bg-yellow-500/10 text-yellow-400"
                              : "bg-blue-500/10 text-blue-400"
                          }`}>
                            {action.estimatedImpact}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium text-foreground">{action.action}</div>
                            <div className="text-xs text-muted-foreground mt-0.5">{action.reasoning}</div>
                            {action.command && (
                              <code className="block mt-2 text-xs bg-muted/60 text-green-400 px-2 py-1.5 rounded font-mono break-all">
                                {action.command}
                              </code>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-6 text-center text-sm text-muted-foreground">
                        No suggested actions yet. Run the RCA first to generate actions.
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Timeline */}
          <div className="bg-card border border-border rounded-lg p-5">
            <h2 className="text-sm font-semibold mb-4">Timeline</h2>
            <div className="space-y-4">
              {Array.isArray(timeline.data) &&
                timeline.data
                  .slice()
                  .reverse()
                  .map((event) => {
                    const Icon = timelineIcons[event.type] ?? MessageSquare;
                    return (
                      <div key={event.id} className="flex items-start gap-3" data-testid={`timeline-event-${event.id}`}>
                        <div className="flex-shrink-0 w-7 h-7 rounded-full bg-muted flex items-center justify-center mt-0.5">
                          <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm text-foreground">{event.message}</div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {event.author ?? "System"} · {timeAgo(event.createdAt)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
            </div>

            {/* Add note */}
            <div className="mt-5 pt-4 border-t border-border">
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add a note to the timeline…"
                rows={2}
                className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                data-testid="input-timeline-note"
              />
              <button
                onClick={() => {
                  if (!note.trim()) return;
                  addNoteMutation.mutate({
                    id: incidentId,
                    data: { type: "note", message: note, author: "You" },
                  });
                }}
                disabled={addNoteMutation.isPending || !note.trim()}
                className="mt-2 px-3 py-1.5 bg-primary text-primary-foreground rounded text-xs font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
                data-testid="button-add-note"
              >
                Add Note
              </button>
            </div>
          </div>
        </div>

        {/* Sidebar (right col) */}
        <div className="space-y-4">
          {/* Status control */}
          <div className="bg-card border border-border rounded-lg p-4">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Status
            </h3>
            <div className="space-y-1.5">
              {statuses.map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    if (inc.status !== s) {
                      updateMutation.mutate({ id: incidentId, data: { status: s } });
                    }
                  }}
                  className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    inc.status === s
                      ? statusBg(s)
                      : "text-muted-foreground hover:bg-muted"
                  }`}
                  data-testid={`button-status-${s}`}
                >
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Meta */}
          <div className="bg-card border border-border rounded-lg p-4 space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Details
            </h3>
            <div className="flex items-center gap-2 text-sm">
              <AlertTriangle className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
              <span className="text-muted-foreground">Service:</span>
              <span className="text-foreground font-medium">{inc.serviceName ?? "Unknown"}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <User className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
              <span className="text-muted-foreground">Assigned:</span>
              <span className="text-foreground">{inc.assignedTo ?? "Unassigned"}</span>
            </div>
            {inc.mttr && (
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                <span className="text-muted-foreground">MTTR:</span>
                <span className="text-green-500 font-medium">{formatDuration(inc.mttr)}</span>
              </div>
            )}
            {inc.tags.length > 0 && (
              <div className="flex items-start gap-2 text-sm">
                <Tag className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0 mt-0.5" />
                <div className="flex flex-wrap gap-1">
                  {inc.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-1.5 py-0.5 bg-muted rounded text-xs text-muted-foreground"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <div className="text-xs text-muted-foreground pt-1">
              Created {timeAgo(inc.createdAt)}
            </div>
          </div>

          {/* Quick runbooks shortcut */}
          <div className="bg-card border border-border rounded-lg p-4">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <BookOpen className="h-3 w-3" /> Runbooks
            </h3>
            {suggestedRunbooks.length > 0 ? (
              <div className="space-y-1.5">
                {suggestedRunbooks.map((rb) => (
                  <Link
                    key={rb.id}
                    href={`/runbooks/${rb.id}`}
                    className="flex items-center justify-between text-sm text-muted-foreground hover:text-foreground transition-colors group"
                    data-testid={`sidebar-runbook-${rb.id}`}
                  >
                    <span className="truncate">{rb.title}</span>
                    <ChevronRight className="h-3.5 w-3.5 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No matching runbooks found.</p>
            )}
            <Link
              href="/runbooks"
              className="block mt-3 text-xs text-primary hover:underline"
            >
              All runbooks →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
