import { useState } from "react";
import { Server, Plus } from "lucide-react";
import {
  useListServices,
  useUpdateService,
  useCreateService,
  getListServicesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { healthBg, timeAgo } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export default function Services() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", team: "", tier: "2" });

  const { data: services, isLoading } = useListServices({
    query: { queryKey: getListServicesQueryKey(), refetchInterval: 30000 },
  });

  const updateMutation = useUpdateService({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListServicesQueryKey() });
        toast({ title: "Service updated" });
      },
    },
  });

  const createMutation = useCreateService({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListServicesQueryKey() });
        setShowCreate(false);
        setForm({ name: "", description: "", team: "", tier: "2" });
        toast({ title: "Service registered" });
      },
    },
  });

  const serviceList = Array.isArray(services) ? services : [];
  const healthy = serviceList.filter((s) => s.healthStatus === "healthy").length;
  const degraded = serviceList.filter((s) => s.healthStatus === "degraded").length;
  const down = serviceList.filter((s) => s.healthStatus === "down").length;

  const tierLabel = (tier: number | null | undefined) => {
    if (tier === 1) return "Tier 1 · Critical";
    if (tier === 2) return "Tier 2 · Important";
    if (tier === 3) return "Tier 3 · Supporting";
    return "Unclassified";
  };

  return (
    <div className="space-y-6" data-testid="services-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Services</h1>
          <p className="text-sm text-muted-foreground mt-1">{serviceList.length} registered services</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors"
          data-testid="button-register-service"
        >
          <Plus className="h-4 w-4" />
          Register Service
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-card border border-green-500/20 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-green-400">{healthy}</div>
          <div className="text-xs text-muted-foreground mt-1">Healthy</div>
        </div>
        <div className="bg-card border border-yellow-500/20 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-yellow-400">{degraded}</div>
          <div className="text-xs text-muted-foreground mt-1">Degraded</div>
        </div>
        <div className="bg-card border border-red-500/20 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-red-400">{down}</div>
          <div className="text-xs text-muted-foreground mt-1">Down</div>
        </div>
      </div>

      {/* Service Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          <div className="col-span-3 text-center text-muted-foreground py-12 text-sm">Loading...</div>
        ) : serviceList.length === 0 ? (
          <div className="col-span-3 text-center py-12">
            <Server className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
            <div className="text-sm text-muted-foreground">No services registered</div>
          </div>
        ) : (
          serviceList.map((svc) => (
            <div key={svc.id} className="bg-card border border-border rounded-lg p-5" data-testid={`service-card-${svc.id}`}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-foreground">{svc.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{svc.team ?? "No team"}</p>
                </div>
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${healthBg(svc.healthStatus)}`}>
                  {svc.healthStatus}
                </span>
              </div>

              {svc.description && (
                <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{svc.description}</p>
              )}

              <div className="flex items-center justify-between text-xs text-muted-foreground mb-3">
                <span>{tierLabel(svc.tier)}</span>
                {svc.uptime != null && (
                  <span className={svc.uptime >= 99 ? "text-green-400" : svc.uptime >= 95 ? "text-yellow-400" : "text-red-400"}>
                    {svc.uptime.toFixed(2)}% uptime
                  </span>
                )}
              </div>

              {svc.lastIncidentAt && (
                <div className="text-xs text-muted-foreground mb-3">
                  Last incident: {timeAgo(svc.lastIncidentAt)}
                </div>
              )}

              {/* Status Controls */}
              <div className="flex gap-1 flex-wrap">
                {(["healthy", "degraded", "down"] as const).map((status) => (
                  <button
                    key={status}
                    onClick={() => {
                      if (svc.healthStatus !== status) {
                        updateMutation.mutate({ id: svc.id, data: { healthStatus: status } });
                      }
                    }}
                    className={`px-2 py-1 rounded text-xs font-medium transition-colors ${svc.healthStatus === status ? healthBg(status) : "bg-muted/30 text-muted-foreground hover:bg-muted"}`}
                    data-testid={`button-set-status-${svc.id}-${status}`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" data-testid="modal-create-service">
          <div className="bg-card border border-border rounded-lg p-6 w-full max-w-md mx-4">
            <h2 className="text-lg font-semibold mb-4">Register Service</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Service name"
                  className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  data-testid="input-service-name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Team</label>
                <input
                  type="text"
                  value={form.team}
                  onChange={(e) => setForm({ ...form, team: e.target.value })}
                  placeholder="Owning team"
                  className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  data-testid="input-service-team"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Tier</label>
                <select
                  value={form.tier}
                  onChange={(e) => setForm({ ...form, tier: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  data-testid="select-service-tier"
                >
                  <option value="1">Tier 1 - Critical</option>
                  <option value="2">Tier 2 - Important</option>
                  <option value="3">Tier 3 - Supporting</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Cancel</button>
              <button
                onClick={() => {
                  if (!form.name) return;
                  createMutation.mutate({ data: { name: form.name, team: form.team || null, tier: parseInt(form.tier) } });
                }}
                disabled={createMutation.isPending || !form.name}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
                data-testid="button-submit-service"
              >
                {createMutation.isPending ? "Registering..." : "Register"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
