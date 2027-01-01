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

export type Person = {
  id: number;
  /** Given by the user. */
  name: string | null;
  videos: number;
  /** A few typical pictures of the face. */
  faces: number[];
  /** Matters in at least one video. */
  main: boolean;
  /** The user has not said yet who this is. */
  ask: boolean;
  /** The user did not want to name them in some video. */
  skipped: boolean;
  /** The id of somebody with a name who can be the same person. */
  maybe: number | null;
};

/** The main people, and how many of them have a name or were skipped. */
export type Naming = { people: number; done: number };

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

export const getPeople = () => call<Person[]>("/api/people");

/** Somebody else with this name becomes the same person. */
export const namePerson = (id: number, name: string) =>
  call<{ id: number }>(`/api/people/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });

export const getNaming = () => call<Naming>("/api/people/naming");

/** Do not ask who this is, until they matter in a new video. */
export const skipPerson = (id: number) => call(`/api/people/${id}/skip`, { method: "POST" });

/** The first one becomes a part of the other one. */
export const isSame = (id: number, other: number) =>
  call(`/api/people/${id}/is/${other}`, { method: "POST" });

/** These are two people. */
export const isNot = (id: number, other: number) =>
  call(`/api/people/${id}/is-not/${other}`, { method: "POST" });

export const forgetPerson = (id: number) => call(`/api/people/${id}`, { method: "DELETE" });

export const faceUrl = (id: number) => `/api/faces/${id}`;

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
