"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Library } from "@/components/Library";
import { Player } from "@/components/Player";
import {
  clock,
  frameUrl,
  getLibrary,
  search,
  type Library as LibraryData,
  type Moment,
} from "@/lib/api";
import styles from "./page.module.css";

export default function Home() {
  const [said, setSaid] = useState("");
  const [shown, setShown] = useState("");
  const [results, setResults] = useState<Moment[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState<Moment | null>(null);
  const [library, setLibrary] = useState<LibraryData | null>(null);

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

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      setResults(await search(said, shown));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const ready = library?.videos.filter((v) => v.status === "done").length ?? 0;

  const isDone = (moment: Moment) =>
    library?.videos.some((v) => v.id === moment.video_id && v.status === "done");

  return (
    <main className={styles.page}>
      <h1>ShotFinder</h1>

      <form className={styles.search} onSubmit={submit}>
        <div>
          <label htmlFor="said">Said</label>
          <input
            id="said"
            value={said}
            onChange={(e) => setSaid(e.target.value)}
            placeholder="paise kahan hain, or: where is the money"
            maxLength={300}
            autoFocus
          />
        </div>
        <div>
          <label htmlFor="shown">Shown</label>
          <input
            id="shown"
            value={shown}
            onChange={(e) => setShown(e.target.value)}
            placeholder="man in a blue shirt"
            maxLength={300}
          />
        </div>
        <button className={styles.go} disabled={busy || (!said.trim() && !shown.trim())}>
          {busy ? "Searching…" : "Search"}
        </button>
      </form>
      <p className={styles.hint}>
        Fill in one box, or both to find moments where the two happen together. Search in English
        or Roman Hindi/Urdu.
      </p>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {results?.length === 0 && (
        <p className={styles.empty}>
          Nothing found. Try other words{said.trim() && shown.trim() ? ", or only one box" : ""}.
          {ready === 0 && " No video is ready to search yet."}
        </p>
      )}
      {results && results.length > 0 && (
        <ol className={styles.results}>
          {results.map((moment) => (
            <li key={`${moment.video_id}-${moment.start}`}>
              <button
                className={styles.result}
                onClick={() => setPlaying(moment)}
                disabled={!moment.available}
              >
                <span className={styles.picture}>
                  {moment.frame_id !== null && (
                    // Thumbnails are already small and local, so next/image adds nothing.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={frameUrl(moment.frame_id)} alt="" loading="lazy" />
                  )}
                  <span className={styles.time}>{clock(moment.start)}</span>
                </span>
                <span className={styles.said}>{moment.said ?? (isDone(moment) ? "No speech here" : "Speech not ready yet")}</span>
                <span className={styles.file}>
                  {moment.available ? moment.filename : "Original video not found"}
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}

      {library && <Library data={library} refresh={refresh} />}
      {playing && (
        <Player
          key={`${playing.video_id}-${playing.start}`}
          moment={playing}
          onClose={() => setPlaying(null)}
        />
      )}
    </main>
  );
}
