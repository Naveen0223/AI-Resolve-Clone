import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { ArrowLeft, Brain, Zap, Clock, User, Tag, AlertTriangle, CheckCircle, MessageSquare } from "lucide-react";
import {
  useGetIncident,
  useGetIncidentTimeline,
  useGetSuggestedActions,
  useUpdateIncident,
  useAnalyzeIncident,
  useAddTimelineEvent,
  getGetIncidentQueryKey,
  getGetIncidentTimelineQueryKey,
  getGetSuggestedActionsQueryKey,
  getListIncidentsQueryKey,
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

export default function IncidentDetail() {
  const { id } = useParams<{ id: string }>();
  const incidentId = parseInt(id, 10);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [note, setNote] = useState("");
  const [showAiAnalysis, setShowAiAnalysis] = useState(false);

  const incident = useGetIncident(incidentId, { query: { enabled: !!incidentId, queryKey: getGetIncidentQueryKey(incidentId) } });
  const timeline = useGetIncidentTimeline(incidentId, { query: { enabled: !!incidentId, queryKey: getGetIncidentTimelineQueryKey(incidentId) } });
  const suggestedActions = useGetSuggestedActions(incidentId, { query: { enabled: showAiAnalysis, queryKey: getGetSuggestedActionsQueryKey(incidentId) } });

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
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetIncidentQueryKey(incidentId) });
        queryClient.invalidateQueries({ queryKey: getGetIncidentTimelineQueryKey(incidentId) });
        queryClient.invalidateQueries({ queryKey: getGetSuggestedActionsQueryKey(incidentId) });
        setShowAiAnalysis(true);
        toast({ title: "AI analysis complete" });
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

  return (
    <div className="space-y-6 max-w-5xl" data-testid="incident-detail-page">
      <div className="flex items-center gap-3">
        <button onClick={() => setLocation("/incidents")} className="p-1 rounded hover:bg-muted transition-colors text-muted-foreground" data-testid="button-back">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <div className="flex items-center gap-2">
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
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <div className="bg-card border border-border rounded-lg p-5">
            <h2 className="text-sm font-semibold mb-3">Description</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">{inc.description}</p>
          </div>

          {/* AI Analysis */}
          <div className="bg-card border border-border rounded-lg p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Brain className="h-4 w-4 text-purple-400" />
                <h2 className="text-sm font-semibold">AI Analysis</h2>
              </div>
              <button
                onClick={() => analyzeMutation.mutate({ id: incidentId })}
                disabled={analyzeMutation.isPending}
                className="flex items-center gap-2 px-3 py-1.5 bg-purple-500/10 text-purple-400 border border-purple-500/20 rounded-md text-xs font-medium hover:bg-purple-500/20 disabled:opacity-50 transition-colors"
                data-testid="button-run-ai-analysis"
              >
                <Brain className="h-3.5 w-3.5" />
                {analyzeMutation.isPending ? "Analyzing..." : "Run AI Analysis"}
              </button>
            </div>

            {inc.aiSummary ? (
              <div className="space-y-3">
                <div className="p-3 bg-purple-500/5 border border-purple-500/10 rounded-md">
                  <p className="text-sm text-foreground leading-relaxed">{inc.aiSummary}</p>
                </div>
                {showAiAnalysis && suggestedActions.data && (
                  <div>
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Suggested Actions</h3>
                    <div className="space-y-2">
                      {Array.isArray(suggestedActions.data) && suggestedActions.data.map((action) => (
                        <div key={action.id} className="flex items-start gap-3 p-3 bg-card border border-border rounded-md" data-testid={`suggested-action-${action.id}`}>
                          <span className={`flex-shrink-0 text-xs px-1.5 py-0.5 rounded font-medium ${action.estimatedImpact === "high" ? "bg-red-500/10 text-red-400" : action.estimatedImpact === "medium" ? "bg-yellow-500/10 text-yellow-400" : "bg-blue-500/10 text-blue-400"}`}>
                            {action.estimatedImpact}
                          </span>
                          <div>
                            <div className="text-sm font-medium text-foreground">{action.action}</div>
                            <div className="text-xs text-muted-foreground mt-0.5">{action.reasoning}</div>
                            {action.command && (
                              <code className="block mt-1 text-xs bg-muted/50 text-green-400 px-2 py-1 rounded font-mono">{action.command}</code>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Run AI analysis to get root cause insights and suggested actions.</p>
            )}
          </div>

          {/* Timeline */}
          <div className="bg-card border border-border rounded-lg p-5">
            <h2 className="text-sm font-semibold mb-4">Timeline</h2>
            <div className="space-y-3">
              {Array.isArray(timeline.data) && timeline.data.slice().reverse().map((event) => {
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
            <div className="mt-4 pt-4 border-t border-border">
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add a note to the timeline..."
                rows={2}
                className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                data-testid="input-timeline-note"
              />
              <button
                onClick={() => {
                  if (!note.trim()) return;
                  addNoteMutation.mutate({ id: incidentId, data: { type: "note", message: note, author: "You" } });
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

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Status */}
          <div className="bg-card border border-border rounded-lg p-4">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Status</h3>
            <div className="space-y-2">
              {statuses.map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    if (inc.status !== s) {
                      updateMutation.mutate({ id: incidentId, data: { status: s } });
                    }
                  }}
                  className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors ${inc.status === s ? statusBg(s) : "text-muted-foreground hover:bg-muted"}`}
                  data-testid={`button-status-${s}`}
                >
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Meta */}
          <div className="bg-card border border-border rounded-lg p-4 space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Details</h3>
            <div className="flex items-center gap-2 text-sm">
              <AlertTriangle className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
              <span className="text-muted-foreground">Service:</span>
              <span className="text-foreground">{inc.serviceName ?? "Unknown"}</span>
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
                <span className="text-green-400 font-medium">{formatDuration(inc.mttr)}</span>
              </div>
            )}
            {inc.tags.length > 0 && (
              <div className="flex items-start gap-2 text-sm">
                <Tag className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0 mt-0.5" />
                <div className="flex flex-wrap gap-1">
                  {inc.tags.map((tag) => (
                    <span key={tag} className="px-1.5 py-0.5 bg-muted rounded text-xs text-muted-foreground">{tag}</span>
                  ))}
                </div>
              </div>
            )}
            <div className="text-xs text-muted-foreground">
              Created {timeAgo(inc.createdAt)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
