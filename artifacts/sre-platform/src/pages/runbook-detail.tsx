import { useParams, useLocation } from "wouter";
import { ArrowLeft, BookOpen, Sparkles, Calendar } from "lucide-react";
import {
  useGetRunbook,
  getGetRunbookQueryKey,
} from "@workspace/api-client-react";
import { timeAgo } from "@/lib/utils";

export default function RunbookDetail() {
  const { id } = useParams<{ id: string }>();
  const runbookId = parseInt(id, 10);
  const [, setLocation] = useLocation();

  const { data: runbook, isLoading } = useGetRunbook(runbookId, {
    query: { enabled: !!runbookId, queryKey: getGetRunbookQueryKey(runbookId) },
  });

  if (isLoading) {
    return <div className="text-muted-foreground text-sm">Loading runbook...</div>;
  }

  if (!runbook) {
    return <div className="text-muted-foreground text-sm">Runbook not found</div>;
  }

  // Simple markdown-to-HTML renderer
  function renderMarkdown(text: string): string {
    return text
      .replace(/^### (.+)$/gm, '<h3 class="text-base font-semibold text-foreground mt-5 mb-2">$1</h3>')
      .replace(/^## (.+)$/gm, '<h2 class="text-lg font-semibold text-foreground mt-6 mb-3">$1</h2>')
      .replace(/^# (.+)$/gm, '<h1 class="text-xl font-bold text-foreground mt-4 mb-4">$1</h1>')
      .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-foreground">$1</strong>')
      .replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 bg-muted/50 text-green-400 rounded font-mono text-sm">$1</code>')
      .replace(/^(\d+)\. (.+)$/gm, '<div class="flex gap-2 my-1"><span class="text-muted-foreground font-mono text-sm min-w-[1.5rem]">$1.</span><span>$2</span></div>')
      .replace(/^- (.+)$/gm, '<div class="flex gap-2 my-1"><span class="text-muted-foreground">•</span><span>$1</span></div>')
      .replace(/\n\n/g, '<div class="mb-3"></div>')
      .replace(/\n/g, '<br />');
  }

  return (
    <div className="max-w-3xl space-y-6" data-testid="runbook-detail-page">
      <div className="flex items-center gap-3">
        <button onClick={() => setLocation("/runbooks")} className="p-1 rounded hover:bg-muted transition-colors text-muted-foreground" data-testid="button-back">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-muted-foreground" />
            {runbook.category && (
              <span className="text-xs text-muted-foreground">{runbook.category}</span>
            )}
            {runbook.isAiGenerated && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-purple-500/10 text-purple-400 border border-purple-500/20 rounded text-xs font-medium">
                <Sparkles className="h-2.5 w-2.5" />
                AI Generated
              </span>
            )}
          </div>
          <h1 className="text-xl font-bold text-foreground mt-1">{runbook.title}</h1>
        </div>
      </div>

      {/* Meta */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        {runbook.serviceName && (
          <span>Service: <span className="text-foreground">{runbook.serviceName}</span></span>
        )}
        <div className="flex items-center gap-1">
          <Calendar className="h-3 w-3" />
          Updated {timeAgo(runbook.updatedAt)}
        </div>
        {runbook.lastUsedAt && (
          <span>Last used: {timeAgo(runbook.lastUsedAt)}</span>
        )}
      </div>

      {runbook.description && (
        <p className="text-sm text-muted-foreground">{runbook.description}</p>
      )}

      {runbook.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {runbook.tags.map((tag) => (
            <span key={tag} className="px-2 py-0.5 bg-muted/50 rounded text-xs text-muted-foreground">{tag}</span>
          ))}
        </div>
      )}

      {/* Content */}
      <div className="bg-card border border-border rounded-lg p-6">
        <div
          className="text-sm text-foreground/90 leading-relaxed"
          dangerouslySetInnerHTML={{ __html: renderMarkdown(runbook.content) }}
          data-testid="runbook-content"
        />
      </div>
    </div>
  );
}
