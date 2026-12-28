"use client";

import { useState, type FormEvent } from "react";
import {
  addFolder,
  clock,
  indexAgain,
  removeFolder,
  scanFolder,
  type Library as LibraryData,
  type Video,
} from "@/lib/api";
import styles from "./Library.module.css";

const STATUS: Record<Video["status"], string> = {
  waiting: "Waiting",
  processing: "Working",
  done: "Ready",
  failed: "Failed",
  duplicate: "Copy of another video, skipped",
  missing: "File not found",
};

export function Library({ data, refresh }: { data: LibraryData; refresh: () => void }) {
  const [folder, setFolder] = useState("");
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState<number | null>(null);

  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
      refresh();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (await run(() => addFolder(folder))) setFolder("");
  }

  return (
    <section className={styles.library} aria-labelledby="library-title">
      <h2 id="library-title">Library</h2>
      <form className={styles.add} onSubmit={submit}>
        <label htmlFor="folder">Folder with videos</label>
        <div className={styles.row}>
          <input
            id="folder"
            value={folder}
            onChange={(e) => setFolder(e.target.value)}
            placeholder="/home/you/Videos"
            spellCheck={false}
          />
          <button disabled={!folder.trim()}>Add folder</button>
        </div>
      </form>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {data.sources.map((source) => (
        <div key={source.id} className={styles.source}>
          <div className={styles.sourceHead}>
            <code title={source.location}>{source.location}</code>
            {removing === source.id ? (
              <span className={styles.actions}>
                <span>Remove from ShotFinder? Your videos stay.</span>
                <button onClick={() => run(() => removeFolder(source.id))}>Remove</button>
                <button onClick={() => setRemoving(null)}>Keep</button>
              </span>
            ) : (
              <span className={styles.actions}>
                <button onClick={() => run(() => scanFolder(source.id))}>Check for new videos</button>
                <button onClick={() => setRemoving(source.id)}>Remove</button>
              </span>
            )}
          </div>
          <ul className={styles.videos}>
            {data.videos
              .filter((v) => v.source_id === source.id)
              .map((video) => (
                <li key={video.id}>
                  <span className={styles.name} title={video.filename}>
                    {video.filename}
                  </span>
                  <span className={styles.length}>
                    {video.duration_s ? clock(video.duration_s) : ""}
                  </span>
                  <span className={styles.status} data-status={video.status}>
                    {video.status === "processing" && video.stage
                      ? `${video.stage} ${Math.round(video.progress * 100)}%`
                      : STATUS[video.status]}
                  </span>
                  {video.status === "processing" && <progress value={video.progress} />}
                  {video.error && (
                    <p className={styles.error}>
                      {video.error}{" "}
                      {video.status === "failed" && (
                        <button onClick={() => run(() => indexAgain(video.id))}>Try again</button>
                      )}
                    </p>
                  )}
                </li>
              ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
