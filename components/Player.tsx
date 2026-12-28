"use client";

import { useEffect, useRef, useState } from "react";
import { clipUrl, clock, type Moment } from "@/lib/api";
import styles from "./Player.module.css";

const CLIP_SECONDS = 30;
const LEAD_IN = 2;

export function Player({ moment, onClose }: { moment: Moment; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [start, setStart] = useState(Math.max(0, moment.start - LEAD_IN));
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  function move(by: number) {
    setState("loading");
    setStart((s) => Math.max(0, s + by));
  }

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && dialog.current?.close()}
    >
      <div className={styles.body}>
        <header className={styles.header}>
          <div>
            <h2 className={styles.title}>{moment.filename}</h2>
            <p className={styles.time}>
              Playing {clock(start)} to {clock(start + CLIP_SECONDS)}
            </p>
          </div>
          <button onClick={() => dialog.current?.close()}>Close</button>
        </header>
        <div className={styles.screen}>
          {state !== "failed" && (
            <video
              key={start}
              src={clipUrl(moment.video_id, start)}
              controls
              autoPlay
              onLoadedData={() => setState("ready")}
              onError={() => setState("failed")}
            />
          )}
          {state === "loading" && <p className={styles.note}>Preparing the clip…</p>}
          {state === "failed" && (
            <p className={styles.note}>
              This clip can’t be played. Check that the original video is still in its folder.
            </p>
          )}
        </div>
        <footer className={styles.footer}>
          <button onClick={() => move(-CLIP_SECONDS)} disabled={start === 0}>
            Earlier
          </button>
          {moment.said && <p className={styles.said}>{moment.said}</p>}
          <button onClick={() => move(CLIP_SECONDS)}>Later</button>
        </footer>
      </div>
    </dialog>
  );
}
