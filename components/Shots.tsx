import { clock, frameUrl, type Moment } from "@/lib/api";
import styles from "./Shots.module.css";

type Props = {
  shots: Moment[];
  isDone: (shot: Moment) => boolean;
  onPlay: (shot: Moment) => void;
};

export function Shots({ shots, isDone, onPlay }: Props) {
  return (
    <ol className={styles.shots}>
      {shots.map((shot) => (
        <li key={`${shot.video_id}-${shot.start}`}>
          <button className={styles.shot} onClick={() => onPlay(shot)} disabled={!shot.available}>
            <span className={styles.picture}>
              {shot.frame_id !== null && (
                // Thumbnails are already small and local, so next/image adds nothing.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={frameUrl(shot.frame_id)} alt="" loading="lazy" />
              )}
              <span className={styles.match}>{shot.match}% match</span>
              <span className={styles.time}>{clock(shot.start)}</span>
            </span>
            <span className={styles.said}>
              {shot.said ?? (isDone(shot) ? "No speech here" : "Speech not ready yet")}
            </span>
            {shot.said_match !== null && shot.shown_match !== null && (
              <span className={styles.detail}>
                Said {shot.said_match}% · Shown {shot.shown_match}%
              </span>
            )}
            {shot.why && <span className={styles.detail}>{shot.why}</span>}
            <span className={styles.file}>
              {shot.available ? shot.filename : "Original video not found"}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
