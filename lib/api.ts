export type Moment = {
  video_id: number;
  filename: string;
  available: boolean;
  start: number;
  end: number;
  /** How well it matches, in percent. For both boxes: the lower of the two below. */
  match: number;
  said_match: number | null;
  shown_match: number | null;
  /** How the video belongs to the name in the search. */
  why: string | null;
  said: string | null;
  frame_id: number | null;
};

export type Video = {
  id: number;
  source_id: number;
  filename: string;
  size_bytes: number;
  duration_s: number | null;
  status: "waiting" | "processing" | "done" | "failed" | "duplicate" | "missing";
  stage: string | null;
  progress: number;
  error: string | null;
};

export type Library = {
  sources: { id: number; kind: string; location: string }[];
  videos: Video[];
};

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, init);
  } catch {
    throw new Error("Cannot reach ShotFinder. Is it running?");
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const detail = typeof body?.detail === "string" ? body.detail : null;
    throw new Error(detail ?? "Something went wrong. Is the backend running?");
  }
  return response.json();
}

export const getLibrary = () => call<Library>("/api/library");

export const addFolder = (folder: string) =>
  call("/api/sources", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ folder }),
  });

export const scanFolder = (id: number) =>
  call(`/api/sources/${id}/scan`, { method: "POST" });

export const removeFolder = (id: number) =>
  call(`/api/sources/${id}`, { method: "DELETE" });

export const indexAgain = (id: number) =>
  call(`/api/videos/${id}/index`, { method: "POST" });

/** The best shots, best first. Weak ones too: the page decides what to hide. */
export const search = (said: string, shown: string, limit: number) =>
  call<{ results: Moment[]; note: string | null }>(
    `/api/search?${new URLSearchParams({ said, shown, limit: String(limit) })}`,
  );

export const frameUrl = (id: number) => `/api/frames/${id}`;

export const clipUrl = (videoId: number, start: number) =>
  `/api/videos/${videoId}/clip?start=${start.toFixed(1)}`;

export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const parts = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60];
  if (parts[0] === 0) parts.shift();
  return parts
    .map((n, i) => (i === 0 ? String(n) : String(n).padStart(2, "0")))
    .join(":");
}
