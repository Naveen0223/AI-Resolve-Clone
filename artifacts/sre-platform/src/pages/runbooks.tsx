import { useState } from "react";
import { Link } from "wouter";
import { BookOpen, Sparkles, Search, Plus } from "lucide-react";
import {
  useListRunbooks,
  useCreateRunbook,
  useGenerateRunbook,
  getListRunbooksQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { timeAgo } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export default function Runbooks() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [showAiGenerate, setShowAiGenerate] = useState(false);
  const [form, setForm] = useState({ title: "", content: "", category: "", tags: "" });
  const [aiForm, setAiForm] = useState({ incidentType: "", context: "" });

  const params: Record<string, string> = {};
  if (category) params.category = category;

  const { data: runbooks, isLoading } = useListRunbooks(params, {
    query: { queryKey: getListRunbooksQueryKey(params) },
  });

  const createMutation = useCreateRunbook({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListRunbooksQueryKey() });
        setShowCreate(false);
        setForm({ title: "", content: "", category: "", tags: "" });
        toast({ title: "Runbook created" });
      },
    },
  });

  const generateMutation = useGenerateRunbook({
    mutation: {
      onSuccess: (generated) => {
        createMutation.mutate({
          data: {
            title: generated.title,
            content: generated.content,
            category: generated.category,
            tags: generated.tags,
            isAiGenerated: true,
          },
        });
        setShowAiGenerate(false);
        setAiForm({ incidentType: "", context: "" });
        toast({ title: "AI runbook generated and saved" });
      },
    },
  });

  const runbookList = Array.isArray(runbooks) ? runbooks : [];
  const filtered = runbookList.filter((r) =>
    !search || r.title.toLowerCase().includes(search.toLowerCase()) || (r.description ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const categories = [...new Set(runbookList.map((r) => r.category).filter(Boolean))] as string[];

  return (
    <div className="space-y-6" data-testid="runbooks-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Runbooks</h1>
          <p className="text-sm text-muted-foreground mt-1">{runbookList.length} runbooks</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAiGenerate(true)}
            className="flex items-center gap-2 px-4 py-2 bg-purple-500/10 text-purple-400 border border-purple-500/20 rounded-md text-sm font-medium hover:bg-purple-500/20 transition-colors"
            data-testid="button-ai-generate-runbook"
          >
            <Sparkles className="h-4 w-4" />
            AI Generate
          </button>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors"
            data-testid="button-create-runbook"
          >
            <Plus className="h-4 w-4" />
            New Runbook
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="search"
            placeholder="Search runbooks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 bg-card border border-border rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring w-64"
            data-testid="input-search-runbooks"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 bg-card border border-border rounded-md text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          data-testid="select-filter-category"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Runbook Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          <div className="col-span-3 text-center text-muted-foreground py-12 text-sm">Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="col-span-3 text-center py-12">
            <BookOpen className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
            <div className="text-sm text-muted-foreground">No runbooks found</div>
          </div>
        ) : (
          filtered.map((rb) => (
            <Link
              key={rb.id}
              href={`/runbooks/${rb.id}`}
              className="bg-card border border-border rounded-lg p-5 hover:border-primary/30 transition-colors block"
              data-testid={`runbook-card-${rb.id}`}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <h3 className="font-medium text-foreground text-sm">{rb.title}</h3>
                </div>
                {rb.isAiGenerated && (
                  <span className="flex-shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 bg-purple-500/10 text-purple-400 border border-purple-500/20 rounded text-xs font-medium">
                    <Sparkles className="h-2.5 w-2.5" />
                    AI
                  </span>
                )}
              </div>
              {rb.description && (
                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{rb.description}</p>
              )}
              <div className="flex items-center gap-2 mt-3 flex-wrap">
                {rb.category && (
                  <span className="px-2 py-0.5 bg-muted/50 rounded text-xs text-muted-foreground">{rb.category}</span>
                )}
                {rb.tags.slice(0, 2).map((tag) => (
                  <span key={tag} className="px-2 py-0.5 bg-muted/30 rounded text-xs text-muted-foreground">{tag}</span>
                ))}
              </div>
              <div className="text-xs text-muted-foreground mt-3">
                Updated {timeAgo(rb.updatedAt)}
              </div>
            </Link>
          ))
        )}
      </div>

      {/* AI Generate Modal */}
      {showAiGenerate && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" data-testid="modal-ai-generate-runbook">
          <div className="bg-card border border-border rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="h-5 w-5 text-purple-400" />
              <h2 className="text-lg font-semibold">AI Generate Runbook</h2>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Incident Type</label>
                <input
                  type="text"
                  value={aiForm.incidentType}
                  onChange={(e) => setAiForm({ ...aiForm, incidentType: e.target.value })}
                  placeholder="e.g. Database connection timeout, Memory leak, High CPU"
                  className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  data-testid="input-ai-incident-type"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Additional Context</label>
                <textarea
                  value={aiForm.context}
                  onChange={(e) => setAiForm({ ...aiForm, context: e.target.value })}
                  placeholder="Any additional context about your infrastructure..."
                  rows={3}
                  className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                  data-testid="input-ai-context"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowAiGenerate(false)} className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Cancel</button>
              <button
                onClick={() => {
                  if (!aiForm.incidentType) return;
                  generateMutation.mutate({ data: { incidentType: aiForm.incidentType, context: aiForm.context || null } });
                }}
                disabled={generateMutation.isPending || createMutation.isPending || !aiForm.incidentType}
                className="flex items-center gap-2 px-4 py-2 bg-purple-500/20 text-purple-400 border border-purple-500/30 rounded-md text-sm font-medium hover:bg-purple-500/30 disabled:opacity-50 transition-colors"
                data-testid="button-submit-ai-generate"
              >
                <Sparkles className="h-4 w-4" />
                {generateMutation.isPending ? "Generating..." : "Generate"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" data-testid="modal-create-runbook">
          <div className="bg-card border border-border rounded-lg p-6 w-full max-w-lg mx-4">
            <h2 className="text-lg font-semibold mb-4">Create Runbook</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Title</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Runbook title"
                  className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  data-testid="input-runbook-title"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Category</label>
                <input
                  type="text"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="e.g. Database, Networking, Application"
                  className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  data-testid="input-runbook-category"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Content (Markdown)</label>
                <textarea
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  placeholder="# Runbook Content&#10;&#10;## Steps&#10;1. ..."
                  rows={6}
                  className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-ring resize-none font-mono"
                  data-testid="input-runbook-content"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Cancel</button>
              <button
                onClick={() => {
                  if (!form.title || !form.content) return;
                  createMutation.mutate({ data: { title: form.title, content: form.content, category: form.category || null, tags: [] } });
                }}
                disabled={createMutation.isPending || !form.title || !form.content}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
                data-testid="button-submit-runbook"
              >
                {createMutation.isPending ? "Creating..." : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
