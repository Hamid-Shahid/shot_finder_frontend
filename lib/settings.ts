"use client";

import { useSyncExternalStore } from "react";

export type Settings = {
  /** Shots that match less than this many percent are hidden. */
  minimum: number;
  /** How many of the best shots to show. */
  count: number;
};

export const MAX_MINIMUM = 90;
export const COUNTS = [5, 10, 20, 50];
const DEFAULTS: Settings = { minimum: 40, count: 20 };
const KEY = "shotfinder.settings";

let current = DEFAULTS;
let loaded = false;
const listeners = new Set<() => void>();

export function readSettings(): Settings {
  if (!loaded) {
    loaded = true;
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
      current = {
        minimum:
          Number.isFinite(saved.minimum) && saved.minimum >= 0 && saved.minimum <= MAX_MINIMUM
            ? saved.minimum
            : DEFAULTS.minimum,
        count: COUNTS.includes(saved.count) ? saved.count : DEFAULTS.count,
      };
    } catch {
      // Storage is blocked or holds something else. The defaults are fine.
    }
  }
  return current;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function changeSettings(change: Partial<Settings>) {
  current = { ...readSettings(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Not saved for next time, but it still works now.
  }
  listeners.forEach((listener) => listener());
}

/** The user's search settings, remembered in this browser. */
export const useSettings = () => useSyncExternalStore(subscribe, readSettings, () => DEFAULTS);
