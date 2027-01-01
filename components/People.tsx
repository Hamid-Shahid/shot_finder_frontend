"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import page from "@/app/page.module.css";
import {
  faceUrl,
  forgetPerson,
  getPeople,
  isNot,
  isSame,
  namePerson,
  skipPerson,
  type Person,
} from "@/lib/api";
import { useLibrary } from "@/lib/useLibrary";
import { NamingBar } from "./Naming";
import styles from "./People.module.css";

const MORE = 24;

export function People() {
  const { steps, error: libraryError } = useLibrary();
  const [people, setPeople] = useState<Person[] | null>(null);
  const [error, setError] = useState("");
  const [limit, setLimit] = useState(MORE);
  const [othersLimit, setOthersLimit] = useState(0);
  /** The person to go to after an answer, so that many names can be typed one after another. */
  const next = useRef<number | null>(null);
  const newest = useRef(0);

  const refresh = useCallback(() => {
    // A slow older answer must not bring back somebody who has a name now.
    const mine = ++newest.current;
    return getPeople()
      .then((found) => {
        if (mine !== newest.current) return;
        setPeople(found);
        setError("");
      })
      .catch((e: Error) => {
        if (mine === newest.current) setError(e.message);
      });
  }, []);
  useEffect(() => {
    if (steps !== undefined) refresh();
  }, [steps, refresh]);

  useEffect(() => {
    const card = next.current && document.getElementById(`person-${next.current}`);
    next.current = null;
    // Not when the user is already somewhere else. And never on a button: somebody who goes on
    // typing would press "Yes" without wanting it.
    if (card && document.activeElement === document.body) {
      (card.querySelector("input") ?? card).focus();
    }
  }, [people]);

  const everybody = people ?? [];
  const main = everybody.filter((p) => p.main);
  const ask = everybody.filter((p) => p.ask);
  const named = everybody.filter((p) => p.name);
  const rest = everybody.filter((p) => !p.name && !p.ask);
  // Those with a question come first. The others only when the user wants to see them.
  const isQuestion = (p: Person) => p.maybe !== null && !p.skipped;
  const questions = rest.filter(isQuestion);
  const others = [...questions, ...rest.filter((p) => !isQuestion(p))];
  const visible = others.slice(0, questions.length + othersLimit);

  const card = (person: Person) => (
    <PersonCard key={person.id} person={person} people={everybody} refresh={refresh} />
  );

  return (
    <main className={page.page}>
      <Link href="/" className={styles.back}>
        ← Search
      </Link>
      <h1>People</h1>
      {(error || libraryError) && (
        <p className={page.error} role="alert">
          {error || libraryError}
        </p>
      )}
      {people?.length === 0 && (
        <p className={page.hint}>Nobody found yet. People appear here when a video has been read.</p>
      )}

      {ask.length > 0 && (
        <Group title="Who is this?">
          <div className={styles.progress}>
            <NamingBar people={main.length} done={main.length - ask.length} />
          </div>
          <p className={page.hint}>
            Names make your search better: you can ask for “Abdullah wearing a white t-shirt”. Name
            a person once, and the name counts for all videos, also new ones. If you skip somebody,
            we only ask again when they matter in a new video.
          </p>
          <ul className={styles.list}>
            {ask.slice(0, limit).map((person, i) => (
              <PersonCard
                key={person.id}
                person={person}
                people={everybody}
                refresh={refresh}
                onAnswer={(stays) => {
                  next.current = (stays ? person : (ask[i + 1] ?? ask[i - 1]))?.id ?? null;
                }}
              />
            ))}
          </ul>
          {ask.length > limit && (
            <button onClick={() => setLimit(limit + MORE)}>
              Show more people ({ask.length - limit} left)
            </button>
          )}
        </Group>
      )}
      {main.length > 0 && ask.length === 0 && (
        <p className={page.hint} role="status">
          All done. We ask again when a new video has new people in it.
        </p>
      )}

      {named.length > 0 && (
        <Group title="People with a name">
          <ul className={styles.list}>{named.map(card)}</ul>
        </Group>
      )}

      {others.length > 0 && (
        <Group title="Others">
          <p className={page.hint}>
            People who are only seen for a short time, or who you skipped. You can still name them.
          </p>
          {visible.length > 0 && <ul className={styles.list}>{visible.map(card)}</ul>}
          {others.length > visible.length && (
            <button onClick={() => setOthersLimit(othersLimit + MORE)}>
              Show more people ({others.length - visible.length} left)
            </button>
          )}
        </Group>
      )}
    </main>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.group} aria-label={title}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function PersonCard({
  person,
  people,
  refresh,
  onAnswer,
}: {
  person: Person;
  people: Person[];
  refresh: () => Promise<unknown>;
  /** Called after an answer. `stays` means that there is one more question about this person. */
  onAnswer?: (stays: boolean) => void;
}) {
  const [name, setName] = useState(person.name ?? "");
  const [forgetting, setForgetting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const typed = name.trim().replace(/\s+/g, " ");
  const changed = typed !== (person.name ?? "");
  const same = people.find(
    (p) => p.id !== person.id && p.name?.toLowerCase() === typed.toLowerCase(),
  );
  const maybe = people.find((p) => p.id === person.maybe && p.name);
  const label = person.name ?? "this person";

  async function run(action: () => Promise<unknown>, stays = false) {
    setBusy(true);
    setError("");
    try {
      await action();
      onAnswer?.(stays);
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function save(event: FormEvent) {
    event.preventDefault();
    if (changed && !busy) run(() => namePerson(person.id, typed));
  }

  return (
    <li className={styles.person} id={`person-${person.id}`} tabIndex={-1}>
      <Faces of={person} />
      <p className={styles.small}>
        in {person.videos} {person.videos === 1 ? "video" : "videos"}
      </p>
      {person.ask && person.skipped && (
        <p className={styles.small}>You skipped them before. Now they are in a new video.</p>
      )}

      {maybe ? (
        <div className={styles.question}>
          <p>
            Is this also <strong>{maybe.name}</strong>?
          </p>
          <Faces of={maybe} />
          <div className={styles.actions}>
            <button onClick={() => run(() => isSame(person.id, maybe.id))} disabled={busy}>
              Yes
            </button>
            <button onClick={() => run(() => isNot(person.id, maybe.id), true)} disabled={busy}>
              No
            </button>
          </div>
        </div>
      ) : (
        <form className={styles.name} onSubmit={save}>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label={`Name of ${label}`}
            placeholder="Who is this?"
            maxLength={80}
            autoComplete="off"
            spellCheck={false}
          />
          {changed && (
            <button disabled={busy}>{same && typed ? `Join with ${same.name}` : "Save"}</button>
          )}
        </form>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {forgetting ? (
        <div className={styles.actions}>
          <span>Delete all saved faces of {label}? Your videos stay.</span>
          <button onClick={() => run(() => forgetPerson(person.id))} disabled={busy}>
            Delete
          </button>
          <button onClick={() => setForgetting(false)}>Keep</button>
        </div>
      ) : (
        <div className={styles.actions}>
          {person.name && (
            <Link
              href={`/?${new URLSearchParams({ shown: person.name })}`}
              aria-label={`Show shots of ${label}`}
            >
              Show shots
            </Link>
          )}
          {(person.ask || (maybe && !person.skipped)) && (
            <button onClick={() => run(() => skipPerson(person.id))} disabled={busy}>
              Skip
            </button>
          )}
          <button onClick={() => setForgetting(true)} aria-label={`Forget ${label}`}>
            Forget
          </button>
        </div>
      )}
    </li>
  );
}

function Faces({ of }: { of: Person }) {
  return (
    <div className={styles.faces}>
      {of.faces.map((face) => (
        // Small and local, so next/image adds nothing.
        // eslint-disable-next-line @next/next/no-img-element
        <img key={face} src={faceUrl(face)} alt="" loading="lazy" />
      ))}
    </div>
  );
}
