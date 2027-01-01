"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useEffectEvent, useRef, useState, type FormEvent } from "react";
import { Library } from "@/components/Library";
import { MatchSettings } from "@/components/MatchSettings";
import { NamingLink } from "@/components/Naming";
import { Player } from "@/components/Player";
import { Shots } from "@/components/Shots";
import { search, type Moment } from "@/lib/api";
import { changeSettings, readSettings, useSettings } from "@/lib/settings";
import { useLibrary } from "@/lib/useLibrary";
import styles from "./page.module.css";

// Below this a shot has nothing to do with the search, so it is not even offered as weaker.
const WEAKEST = 10;
// At least 30, to have weaker shots to offer. One more than shown, to know if there are more.
const toFetch = (count: number) => Math.max(30, count + 1);

type Asked = { said: string; shown: string; limit: number };
type Found = { shots: Moment[]; note: string | null };

export default function HomePage() {
  return (
    <Suspense>
      <Home />
    </Suspense>
  );
}

function Home() {
  // The search is in the address, so that other pages can link to it and "Back" brings it back.
  const address = useSearchParams();
  const [said, setSaid] = useState(address.get("said") ?? "");
  const [shown, setShown] = useState(address.get("shown") ?? "");
  const [found, setFound] = useState<Found | null>(null);
  const [weakerOpen, setWeakerOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState<Moment | null>(null);
  const { library, steps, error: libraryError, refresh } = useLibrary();
  const settings = useSettings();
  // The newest search. Answers to older ones are ignored.
  const asked = useRef<Asked | null>(null);

  const start = useEffectEvent(() => {
    if (said.trim() || shown.trim()) run(said, shown, readSettings().count);
  });
  useEffect(() => start(), []);

  async function run(said: string, shown: string, count: number) {
    const mine = { said, shown, limit: toFetch(count) };
    asked.current = mine;
    window.history.replaceState(null, "", `/?${new URLSearchParams({ said, shown })}`);
    setBusy(true);
    setError("");
    try {
      const { results, note } = await search(said, shown, mine.limit);
      if (asked.current === mine) setFound({ shots: results, note });
    } catch (e) {
      if (asked.current === mine) setError((e as Error).message);
    } finally {
      if (asked.current === mine) setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setWeakerOpen(false);
    run(said, shown, settings.count);
  }

  function changeCount(count: number) {
    changeSettings({ count });
    const last = asked.current;
    if (last && toFetch(count) > last.limit) run(last.said, last.shown, count);
  }

  const matching = found?.shots.filter((s) => s.match >= settings.minimum) ?? [];
  const shots = matching.slice(0, settings.count);
  const weaker =
    found?.shots
      .filter((s) => s.match < settings.minimum && s.match >= WEAKEST)
      .slice(0, settings.count) ?? [];
  const ready = library?.videos.filter((v) => v.status === "done").length ?? 0;

  const isDone = (shot: Moment) =>
    library?.videos.some((v) => v.id === shot.video_id && v.status === "done") ?? false;

  return (
    <main className={styles.page}>
      <header className={styles.top}>
        <h1>ShotFinder</h1>
        <NamingLink steps={steps} />
      </header>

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
        or Roman Hindi/Urdu. You can also say who: “Max Amini talking about hypnosis”. For people
        you have named, also what they wear: “Abdullah wearing a white t-shirt”.
      </p>
      <MatchSettings settings={settings} onCount={changeCount} />
      {(error || libraryError) && (
        <p className={styles.error} role="alert">
          {error || libraryError}
        </p>
      )}

      {found && (
        <>
          <div className={styles.summary} role="status">
            <p>
              {matching.length > shots.length
                ? `The best ${shots.length} shots. More shots match ${settings.minimum}% or more.`
                : shots.length > 0
                  ? `${shots.length} ${shots.length === 1 ? "shot matches" : "shots match"} ${settings.minimum}% or more.`
                  : `No shot matches ${settings.minimum}% or more.`}
              {shots.length === 0 && weaker.length === 0 && ready > 0 && " Try other words."}
              {ready === 0 && " No video is ready to search yet."}
            </p>
            {weaker.length > 0 && (
              <button onClick={() => setWeakerOpen(!weakerOpen)} aria-expanded={weakerOpen}>
                {weakerOpen ? "Hide" : "Show"} {weaker.length} weaker{" "}
                {weaker.length === 1 ? "match" : "matches"}
              </button>
            )}
          </div>
          {found.note && <p className={styles.hint}>{found.note}</p>}
          <Shots shots={shots} isDone={isDone} onPlay={setPlaying} />
          {weakerOpen && weaker.length > 0 && (
            <>
              <h2>Weaker matches</h2>
              <Shots shots={weaker} isDone={isDone} onPlay={setPlaying} />
            </>
          )}
        </>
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
