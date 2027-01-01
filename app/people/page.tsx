import type { Metadata } from "next";
import { People } from "@/components/People";

export const metadata: Metadata = { title: "People - ShotFinder" };

export default function PeoplePage() {
  return <People />;
}
