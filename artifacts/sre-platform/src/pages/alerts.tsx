import { useState } from "react";
import { Activity, Bell, BellOff, CheckCircle } from "lucide-react";
import {
  useListAlerts,
  useUpdateAlert,
  getListAlertsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { severityBg, statusBg, timeAgo } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export default function Alerts() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [severityFilter, setSeverityFilter] = useState<string>("");

  const params: Record<string, string | number> = {};
  if (statusFilter) params.status = statusFilter;
  if (severityFilter) params.severity = severityFilter;

  const { data: alerts, isLoading } = useListAlerts(params, {
    query: { queryKey: getListAlertsQueryKey(params), refetchInterval: 15000 },
  });

  const updateMutation = useUpdateAlert({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAlertsQueryKey() });
        toast({ title: "Alert updated" });
      },
    },
  });

  const alertList = Array.isArray(alerts) ? alerts : [];
  const firing = alertList.filter((a) => a.status === "firing").length;
  const resolved = alertList.filter((a) => a.status === "resolved").length;
  const silenced = alertList.filter((a) => a.status === "silenced").length;

  return (
    <div className="space-y-6" data-testid="alerts-page">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Alerts</h1>
        <p className="text-sm text-muted-foreground mt-1">Real-time alert feed</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-card border border-red-500/20 rounded-lg p-4 flex items-center gap-3">
          <Activity className="h-5 w-5 text-red-400" />
          <div>
            <div className="text-2xl font-bold text-red-400">{firing}</div>
            <div className="text-xs text-muted-foreground">Firing</div>
          </div>
        </div>
        <div className="bg-card border border-green-500/20 rounded-lg p-4 flex items-center gap-3">
          <CheckCircle className="h-5 w-5 text-green-400" />
          <div>
            <div className="text-2xl font-bold text-green-400">{resolved}</div>
            <div className="text-xs text-muted-foreground">Resolved</div>
          </div>
        </div>
        <div className="bg-card border border-slate-500/20 rounded-lg p-4 flex items-center gap-3">
          <BellOff className="h-5 w-5 text-slate-400" />
          <div>
            <div className="text-2xl font-bold text-slate-400">{silenced}</div>
            <div className="text-xs text-muted-foreground">Silenced</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 bg-card border border-border rounded-md text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          data-testid="select-filter-status"
        >
          <option value="">All Statuses</option>
          <option value="firing">Firing</option>
          <option value="resolved">Resolved</option>
          <option value="silenced">Silenced</option>
        </select>
        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="px-3 py-2 bg-card border border-border rounded-md text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          data-testid="select-filter-severity"
        >
          <option value="">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
          <option value="info">Info</option>
        </select>
      </div>

      {/* Alert List */}
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <div className="divide-y divide-border">
          {isLoading ? (
            <div className="px-6 py-12 text-center text-muted-foreground text-sm">Loading...</div>
          ) : alertList.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <Bell className="h-8 w-8 text-green-400 mx-auto mb-2" />
              <div className="text-sm text-green-400 font-medium">All clear</div>
              <div className="text-xs text-muted-foreground mt-1">No alerts match your filters</div>
            </div>
          ) : (
            alertList.map((alert) => (
              <div key={alert.id} className="flex items-center gap-4 px-6 py-4" data-testid={`alert-row-${alert.id}`}>
                <div className="flex-shrink-0">
                  {alert.status === "firing" ? (
                    <div className="h-2 w-2 rounded-full bg-red-400 animate-pulse" />
                  ) : alert.status === "resolved" ? (
                    <div className="h-2 w-2 rounded-full bg-green-400" />
                  ) : (
                    <div className="h-2 w-2 rounded-full bg-slate-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-foreground">{alert.name}</span>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${severityBg(alert.severity)}`}>
                      {alert.severity}
                    </span>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${statusBg(alert.status)}`}>
                      {alert.status}
                    </span>
                  </div>
                  {alert.description && (
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">{alert.description}</p>
                  )}
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {alert.source ?? "Unknown"} · {alert.serviceName ?? "No service"} · {timeAgo(alert.firedAt)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {alert.status === "firing" && (
                    <>
                      <button
                        onClick={() => updateMutation.mutate({ id: alert.id, data: { status: "resolved" } })}
                        className="px-3 py-1.5 bg-green-500/10 text-green-400 border border-green-500/20 rounded text-xs font-medium hover:bg-green-500/20 transition-colors"
                        data-testid={`button-resolve-alert-${alert.id}`}
                      >
                        Resolve
                      </button>
                      <button
                        onClick={() => updateMutation.mutate({ id: alert.id, data: { status: "silenced" } })}
                        className="px-3 py-1.5 bg-slate-500/10 text-slate-400 border border-slate-500/20 rounded text-xs font-medium hover:bg-slate-500/20 transition-colors"
                        data-testid={`button-silence-alert-${alert.id}`}
                      >
                        Silence
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
