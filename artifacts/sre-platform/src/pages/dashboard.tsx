import { Link } from "wouter";
import { AlertTriangle, Activity, Server, Clock, TrendingDown, TrendingUp, Zap } from "lucide-react";
import {
  useGetAnalyticsSummary,
  useListIncidents,
  useListAlerts,
  useListServices,
} from "@workspace/api-client-react";
import { severityBg, statusBg, healthBg, formatDuration, timeAgo } from "@/lib/utils";

function StatCard({
  label,
  value,
  icon: Icon,
  trend,
  trendLabel,
  colorClass,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  trend?: number;
  trendLabel?: string;
  colorClass?: string;
}) {
  return (
    <div className="bg-card border border-border rounded-lg p-6" data-testid="stat-card">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-muted-foreground font-medium">{label}</span>
        <Icon className={`h-4 w-4 ${colorClass ?? "text-muted-foreground"}`} />
      </div>
      <div className={`text-3xl font-bold tabular-nums ${colorClass ?? "text-foreground"}`}>{value}</div>
      {trend !== undefined && (
        <div className="flex items-center gap-1 mt-2 text-xs">
          {trend < 0 ? (
            <TrendingDown className="h-3 w-3 text-green-400" />
          ) : (
            <TrendingUp className="h-3 w-3 text-red-400" />
          )}
          <span className={trend < 0 ? "text-green-400" : "text-red-400"}>
            {Math.abs(trend).toFixed(1)}%
          </span>
          {trendLabel && <span className="text-muted-foreground">{trendLabel}</span>}
        </div>
      )}
    </div>
  );
}

export default function Dashboard() {
  const summary = useGetAnalyticsSummary();
  const incidents = useListIncidents({ status: "open", limit: 5 });
  const alerts = useListAlerts({ status: "firing", limit: 5 });
  const services = useListServices();

  const s = summary.data;

  return (
    <div className="space-y-8" data-testid="dashboard-page">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Operations Overview</h1>
        <p className="text-sm text-muted-foreground mt-1">Real-time system health and incident status</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Open Incidents"
          value={s?.openIncidents ?? "—"}
          icon={AlertTriangle}
          colorClass={s?.openIncidents ? "text-red-400" : "text-foreground"}
        />
        <StatCard
          label="Critical Incidents"
          value={s?.criticalIncidents ?? "—"}
          icon={Zap}
          colorClass={s?.criticalIncidents ? "text-red-400" : "text-foreground"}
        />
        <StatCard
          label="Firing Alerts"
          value={s?.firingAlerts ?? "—"}
          icon={Activity}
          colorClass={s?.firingAlerts ? "text-orange-400" : "text-foreground"}
        />
        <StatCard
          label="Avg MTTR"
          value={s ? formatDuration(s.avgMttrMinutes) : "—"}
          icon={Clock}
          trend={s?.mttrTrend}
          trendLabel="vs last 30d"
        />
      </div>

      {/* Service Health Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-card border border-green-500/20 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-green-400">{s?.servicesHealthy ?? "—"}</div>
          <div className="text-xs text-muted-foreground mt-1">Healthy</div>
        </div>
        <div className="bg-card border border-yellow-500/20 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-yellow-400">{s?.servicesDegraded ?? "—"}</div>
          <div className="text-xs text-muted-foreground mt-1">Degraded</div>
        </div>
        <div className="bg-card border border-red-500/20 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-red-400">{s?.servicesDown ?? "—"}</div>
          <div className="text-xs text-muted-foreground mt-1">Down</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Incidents */}
        <div className="bg-card border border-border rounded-lg">
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <h2 className="font-semibold text-sm">Active Incidents</h2>
            <Link href="/incidents" className="text-xs text-primary hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-border">
            {incidents.isLoading ? (
              <div className="px-6 py-8 text-center text-muted-foreground text-sm">Loading...</div>
            ) : incidents.data?.incidents.length === 0 ? (
              <div className="px-6 py-8 text-center text-muted-foreground text-sm">No active incidents</div>
            ) : (
              incidents.data?.incidents.map((inc) => (
                <Link
                  key={inc.id}
                  href={`/incidents/${inc.id}`}
                  className="flex items-start gap-3 px-6 py-3 hover:bg-muted/30 transition-colors block"
                  data-testid={`incident-row-${inc.id}`}
                >
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium mt-0.5 ${severityBg(inc.severity)}`}>
                    {inc.severity}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-foreground truncate">{inc.title}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {inc.incidentNumber} · {inc.serviceName ?? "Unknown"} · {timeAgo(inc.createdAt)}
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Firing Alerts */}
        <div className="bg-card border border-border rounded-lg">
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <h2 className="font-semibold text-sm">Firing Alerts</h2>
            <Link href="/alerts" className="text-xs text-primary hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-border">
            {alerts.isLoading ? (
              <div className="px-6 py-8 text-center text-muted-foreground text-sm">Loading...</div>
            ) : Array.isArray(alerts.data) && alerts.data.length === 0 ? (
              <div className="px-6 py-8 text-center text-green-400 text-sm">No firing alerts</div>
            ) : (
              Array.isArray(alerts.data) && alerts.data.map((alert) => (
                <div key={alert.id} className="flex items-start gap-3 px-6 py-3" data-testid={`alert-row-${alert.id}`}>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium mt-0.5 ${severityBg(alert.severity)}`}>
                    {alert.severity}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-foreground truncate">{alert.name}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {alert.source ?? "Unknown"} · {timeAgo(alert.firedAt)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Services */}
      <div className="bg-card border border-border rounded-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-semibold text-sm">Service Health</h2>
          <Link href="/services" className="text-xs text-primary hover:underline">View all</Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 p-4">
          {services.isLoading ? (
            <div className="col-span-4 py-4 text-center text-muted-foreground text-sm">Loading...</div>
          ) : (
            Array.isArray(services.data) && services.data.slice(0, 8).map((svc) => (
              <Link
                key={svc.id}
                href="/services"
                className="flex items-center gap-2 p-3 rounded-md border border-border hover:bg-muted/30 transition-colors"
                data-testid={`service-card-${svc.id}`}
              >
                <Server className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-medium truncate">{svc.name}</div>
                  <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium mt-0.5 ${healthBg(svc.healthStatus)}`}>
                    {svc.healthStatus}
                  </span>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
