import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function severityColor(severity: string): string {
  switch (severity) {
    case "critical": return "text-red-400";
    case "high": return "text-orange-400";
    case "medium": return "text-yellow-400";
    case "low": return "text-blue-400";
    case "info": return "text-slate-400";
    default: return "text-slate-400";
  }
}

export function severityBg(severity: string): string {
  switch (severity) {
    case "critical": return "bg-red-500/10 text-red-400 border border-red-500/20";
    case "high": return "bg-orange-500/10 text-orange-400 border border-orange-500/20";
    case "medium": return "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20";
    case "low": return "bg-blue-500/10 text-blue-400 border border-blue-500/20";
    case "info": return "bg-slate-500/10 text-slate-400 border border-slate-500/20";
    default: return "bg-slate-500/10 text-slate-400 border border-slate-500/20";
  }
}

export function statusBg(status: string): string {
  switch (status) {
    case "open": return "bg-red-500/10 text-red-400 border border-red-500/20";
    case "investigating": return "bg-orange-500/10 text-orange-400 border border-orange-500/20";
    case "resolved": return "bg-green-500/10 text-green-400 border border-green-500/20";
    case "closed": return "bg-slate-500/10 text-slate-400 border border-slate-500/20";
    case "firing": return "bg-red-500/10 text-red-400 border border-red-500/20";
    case "silenced": return "bg-slate-500/10 text-slate-400 border border-slate-500/20";
    default: return "bg-slate-500/10 text-slate-400 border border-slate-500/20";
  }
}

export function healthBg(status: string): string {
  switch (status) {
    case "healthy": return "bg-green-500/10 text-green-400 border border-green-500/20";
    case "degraded": return "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20";
    case "down": return "bg-red-500/10 text-red-400 border border-red-500/20";
    default: return "bg-slate-500/10 text-slate-400 border border-slate-500/20";
  }
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function timeAgo(date: string | Date): string {
  const now = new Date();
  const then = new Date(date);
  const diff = (now.getTime() - then.getTime()) / 1000;
  if (diff < 60) return `${Math.floor(diff)}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}
