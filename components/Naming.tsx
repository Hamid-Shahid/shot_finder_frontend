"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getNaming, type Naming } from "@/lib/api";
import styles from "./Naming.module.css";

/** How many of the main people have a name, or were skipped. */
export function NamingBar({ people, done }: Naming) {
  return (
    <span className={styles.bar}>
      <span>
        Name people: {done} of {people} done
      </span>
      <progress value={done} max={people} aria-hidden="true" />
    </span>
  );
}

/** The way to the People page. It reminds the user when there are people to name. */
export function NamingLink({ steps }: { steps: string | undefined }) {
  const [naming, setNaming] = useState<Naming | null>(null);

  useEffect(() => {
    // It is only a reminder, so an error needs no message here.
    if (steps !== undefined) getNaming().then(setNaming, () => {});
  }, [steps]);

  if (!naming || naming.done >= naming.people) {
    return (
      <Link href="/people" className={styles.link}>
        People
      </Link>
    );
  }
  return (
    <Link href="/people" className={styles.reminder}>
      <NamingBar {...naming} />
      <span className={styles.why}>Names make your search better</span>
    </Link>
  );
}
