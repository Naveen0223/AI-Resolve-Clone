import { useState } from "react";
import { Link } from "wouter";
import { Plus, Search, Filter } from "lucide-react";
import {
  useListIncidents,
  useCreateIncident,
  getListIncidentsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { severityBg, statusBg, timeAgo } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export default function Incidents() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [severityFilter, setSeverityFilter] = useState<string>("");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", severity: "medium" });

  const params: Record<string, string | number> = {};
  if (statusFilter) params.status = statusFilter;
  if (severityFilter) params.severity = severityFilter;

  const { data, isLoading } = useListIncidents(params, {
    query: { queryKey: getListIncidentsQueryKey(params) },
  });

  const createMutation = useCreateIncident({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListIncidentsQueryKey() });
        setShowCreate(false);
        setForm({ title: "", description: "", severity: "medium" });
        toast({ title: "Incident created" });
      },
    },
  });

  const filtered = data?.incidents.filter((i) =>
    !search || i.title.toLowerCase().includes(search.toLowerCase()) || i.incidentNumber.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  return (
    <div className="space-y-6" data-testid="incidents-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Incidents</h1>
          <p className="text-sm text-muted-foreground mt-1">{data?.total ?? 0} total incidents</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors"
          data-testid="button-create-incident"
        >
          <Plus className="h-4 w-4" />
          New Incident
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="search"
            placeholder="Search incidents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 bg-card border border-border rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring w-64"
            data-testid="input-search-incidents"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 bg-card border border-border rounded-md text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          data-testid="select-filter-status"
        >
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="investigating">Investigating</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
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
        </select>
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              <th className="text-left px-6 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Incident</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Severity</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Service</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Assigned</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? (
              <tr><td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">Loading...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">No incidents found</td></tr>
            ) : (
              filtered.map((inc) => (
                <tr key={inc.id} className="hover:bg-muted/20 transition-colors" data-testid={`incident-row-${inc.id}`}>
                  <td className="px-6 py-3">
                    <Link href={`/incidents/${inc.id}`} className="hover:text-primary transition-colors">
                      <div className="font-medium text-foreground">{inc.title}</div>
                      <div className="text-xs text-muted-foreground font-mono">{inc.incidentNumber}</div>
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${severityBg(inc.severity)}`}>
                      {inc.severity}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${statusBg(inc.status)}`}>
                      {inc.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{inc.serviceName ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{inc.assignedTo ?? "Unassigned"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{timeAgo(inc.createdAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" data-testid="modal-create-incident">
          <div className="bg-card border border-border rounded-lg p-6 w-full max-w-md mx-4">
            <h2 className="text-lg font-semibold mb-4">Create Incident</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Title</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Brief incident description"
                  className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  data-testid="input-incident-title"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="What's happening?"
                  rows={3}
                  className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                  data-testid="input-incident-description"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Severity</label>
                <select
                  value={form.severity}
                  onChange={(e) => setForm({ ...form, severity: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  data-testid="select-incident-severity"
                >
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                data-testid="button-cancel-create"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (!form.title || !form.description) return;
                  createMutation.mutate({
                    data: { title: form.title, description: form.description, severity: form.severity as "critical" | "high" | "medium" | "low" },
                  });
                }}
                disabled={createMutation.isPending || !form.title || !form.description}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
                data-testid="button-submit-incident"
              >
                {createMutation.isPending ? "Creating..." : "Create Incident"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
