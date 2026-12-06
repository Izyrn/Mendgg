import type { Project } from "./types";

const KEY = "mendgg.projects.v1";
const EXPORTS = "mendgg.exports.v1";

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try { return JSON.parse(localStorage.getItem(key) || "") as T; } catch { return fallback; }
}

export const listProjects = (): Project[] => read<Project[]>(KEY, []).sort((a, b) => b.updatedAt - a.updatedAt);
export const getProject = (id: string) => listProjects().find((p) => p.id === id);

/** Returns false when the browser storage quota is exceeded (large uploaded assets). */
export function saveProject(p: Project): boolean {
  const all = listProjects().filter((x) => x.id !== p.id);
  try {
    localStorage.setItem(KEY, JSON.stringify([p, ...all]));
    return true;
  } catch {
    return false;
  }
}
export function deleteProject(id: string) {
  localStorage.setItem(KEY, JSON.stringify(listProjects().filter((p) => p.id !== id)));
}

export interface ExportRecord { id: string; project: string; format: string; resolution: string; fps: number; at: number; }
export const listExports = () => read<ExportRecord[]>(EXPORTS, []);
export function recordExport(r: Omit<ExportRecord, "id" | "at">) {
  const all = [{ ...r, id: Math.random().toString(36).slice(2), at: Date.now() }, ...listExports()].slice(0, 30);
  localStorage.setItem(EXPORTS, JSON.stringify(all));
}
