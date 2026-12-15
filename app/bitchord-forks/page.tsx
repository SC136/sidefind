import type { Metadata } from "next";
import Directory from "../directory";
import { getAllApps } from "../../lib/catalog";

const title = "BitChord Forks · Sidefind";
const description = "Explore open-source community forks, desktop ports, and experimental spins built from BitChord.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/bitchord-forks" },
  openGraph: {
    title,
    description,
    url: "/bitchord-forks",
  },
  twitter: {
    title,
    description,
  },
};

export default function BitChordForksPage() {
  return <Directory apps={getAllApps()} mode="bitchord-forks" />;
}
