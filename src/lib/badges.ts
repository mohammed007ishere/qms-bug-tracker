export const typeColors: Record<string, string> = {
  bug: "bg-red-500/15 text-red-400 border-red-500/30",
  enhancement: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
};

export const severityColors: Record<string, string> = {
  critical: "bg-red-500/15 text-red-400 border-red-500/30",
  high: "bg-orange-500/15 text-orange-400 border-orange-500/30",
  medium: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  low: "bg-slate-500/15 text-slate-300 border-slate-500/30",
};

export const statusColors: Record<string, string> = {
  open: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  in_progress: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30",
  in_review: "bg-purple-500/15 text-purple-400 border-purple-500/30",
  resolved: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  closed: "bg-slate-500/15 text-slate-400 border-slate-500/30",
  reopened: "bg-rose-500/15 text-rose-400 border-rose-500/30",
};

export function formatStatus(status: string) {
  return status.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
