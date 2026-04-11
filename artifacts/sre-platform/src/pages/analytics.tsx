import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  useGetAnalyticsSummary,
  useGetIncidentsOverTime,
  useGetMttrByService,
} from "@workspace/api-client-react";
import { formatDuration } from "@/lib/utils";
import { TrendingDown, TrendingUp } from "lucide-react";

export default function Analytics() {
  const summary = useGetAnalyticsSummary();
  const overTime = useGetIncidentsOverTime({ days: 30 });
  const mttrData = useGetMttrByService();

  const s = summary.data;

  return (
    <div className="space-y-8" data-testid="analytics-page">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
        <p className="text-sm text-muted-foreground mt-1">SRE performance metrics and trends</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-lg p-5">
          <div className="text-xs text-muted-foreground font-medium mb-1">Avg MTTR (30d)</div>
          <div className="text-2xl font-bold text-foreground">{s ? formatDuration(s.avgMttrMinutes) : "—"}</div>
          {s && (
            <div className="flex items-center gap-1 mt-1 text-xs">
              {s.mttrTrend < 0 ? <TrendingDown className="h-3 w-3 text-green-400" /> : <TrendingUp className="h-3 w-3 text-red-400" />}
              <span className={s.mttrTrend < 0 ? "text-green-400" : "text-red-400"}>{Math.abs(s.mttrTrend).toFixed(1)}%</span>
            </div>
          )}
        </div>
        <div className="bg-card border border-border rounded-lg p-5">
          <div className="text-xs text-muted-foreground font-medium mb-1">Incidents (7d)</div>
          <div className="text-2xl font-bold text-foreground">{s?.incidentsLast7Days ?? "—"}</div>
        </div>
        <div className="bg-card border border-border rounded-lg p-5">
          <div className="text-xs text-muted-foreground font-medium mb-1">Incidents (30d)</div>
          <div className="text-2xl font-bold text-foreground">{s?.incidentsLast30Days ?? "—"}</div>
        </div>
        <div className="bg-card border border-border rounded-lg p-5">
          <div className="text-xs text-muted-foreground font-medium mb-1">Critical (Open)</div>
          <div className="text-2xl font-bold text-red-400">{s?.criticalIncidents ?? "—"}</div>
        </div>
      </div>

      {/* Incidents Over Time Chart */}
      <div className="bg-card border border-border rounded-lg p-6">
        <h2 className="text-sm font-semibold mb-5">Incidents Over Time (30 days)</h2>
        {overTime.isLoading ? (
          <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">Loading...</div>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={Array.isArray(overTime.data) ? overTime.data : []} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(240 3.7% 15.9%)" />
              <XAxis
                dataKey="date"
                tickFormatter={(val) => val.slice(5)}
                tick={{ fontSize: 11, fill: "hsl(240 5% 64.9%)" }}
                axisLine={{ stroke: "hsl(240 3.7% 15.9%)" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "hsl(240 5% 64.9%)" }}
                axisLine={{ stroke: "hsl(240 3.7% 15.9%)" }}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{ background: "hsl(240 10% 3.9%)", border: "1px solid hsl(240 3.7% 15.9%)", borderRadius: "6px" }}
                labelStyle={{ color: "hsl(0 0% 98%)" }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="critical" stroke="#f87171" strokeWidth={2} dot={false} name="Critical" />
              <Line type="monotone" dataKey="high" stroke="#fb923c" strokeWidth={2} dot={false} name="High" />
              <Line type="monotone" dataKey="medium" stroke="#fbbf24" strokeWidth={2} dot={false} name="Medium" />
              <Line type="monotone" dataKey="low" stroke="#60a5fa" strokeWidth={2} dot={false} name="Low" />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* MTTR By Service */}
      <div className="bg-card border border-border rounded-lg p-6">
        <h2 className="text-sm font-semibold mb-5">MTTR by Service</h2>
        {mttrData.isLoading ? (
          <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">Loading...</div>
        ) : !Array.isArray(mttrData.data) || mttrData.data.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-muted-foreground text-sm">No resolved incidents yet</div>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={Array.isArray(mttrData.data) ? mttrData.data : []} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(240 3.7% 15.9%)" />
              <XAxis
                dataKey="serviceName"
                tick={{ fontSize: 11, fill: "hsl(240 5% 64.9%)" }}
                axisLine={{ stroke: "hsl(240 3.7% 15.9%)" }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(val) => `${val}m`}
                tick={{ fontSize: 11, fill: "hsl(240 5% 64.9%)" }}
                axisLine={{ stroke: "hsl(240 3.7% 15.9%)" }}
                tickLine={false}
              />
              <Tooltip
                formatter={(val) => [`${val}m`, "MTTR"]}
                contentStyle={{ background: "hsl(240 10% 3.9%)", border: "1px solid hsl(240 3.7% 15.9%)", borderRadius: "6px" }}
                labelStyle={{ color: "hsl(0 0% 98%)" }}
              />
              <Bar dataKey="mttrMinutes" fill="hsl(220 70% 50%)" radius={[4, 4, 0, 0]} name="MTTR (min)" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* MTTR Table */}
      {Array.isArray(mttrData.data) && mttrData.data.length > 0 && (
        <div className="bg-card border border-border rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-border">
            <h2 className="text-sm font-semibold">MTTR Detail by Service</h2>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left px-6 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Service</th>
                <th className="text-right px-6 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Incidents</th>
                <th className="text-right px-6 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Avg MTTR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(Array.isArray(mttrData.data) ? mttrData.data : []).map((row) => (
                <tr key={row.serviceId} className="hover:bg-muted/20" data-testid={`mttr-row-${row.serviceId}`}>
                  <td className="px-6 py-3 font-medium text-foreground">{row.serviceName}</td>
                  <td className="px-6 py-3 text-right text-muted-foreground">{row.incidentCount}</td>
                  <td className="px-6 py-3 text-right font-medium">
                    <span className={row.mttrMinutes < 60 ? "text-green-400" : row.mttrMinutes < 240 ? "text-yellow-400" : "text-red-400"}>
                      {formatDuration(row.mttrMinutes)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
