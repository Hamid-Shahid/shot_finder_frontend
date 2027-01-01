"use client";

import { useCallback, useEffect, useState } from "react";
import { getLibrary, type Library } from "./api";

/** The folders and videos, kept up to date while the page is open. */
export function useLibrary() {
  const [library, setLibrary] = useState<Library | null>(null);
  const [error, setError] = useState("");

  const refresh = useCallback(() => {
    getLibrary()
      .then((data) => {
        setLibrary(data);
        setError("");
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 3000);
    return () => clearInterval(timer);
  }, [refresh]);

  /** Changes when a video gets to its next step. New people only appear then. */
  const steps = library?.videos.map((v) => `${v.id} ${v.status} ${v.stage}`).join();

  return { library, steps, error, refresh };
}
