import type { EditionDetail } from "@runify/validation";
import Head from "next/head";
import { formatPlace } from "@/lib/format";
import { raceDateText } from "../dates";

export function describe(race: EditionDetail) {
  const text = race.description?.replace(/\s+/g, " ").trim();
  if (text) return text.length > 160 ? `${text.slice(0, 157)}...` : text;
  const where = formatPlace(race);
  return `${race.title}: ${raceDateText(race)}${where ? ` in ${where}` : ""}. Distances, fees and registration dates on runify.icu.`;
}

export function RaceMeta({ race, canonical }: { race: EditionDetail; canonical: string }) {
  const title = `${race.title} · runify.icu`;
  const description = describe(race);
  return (
    <Head>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonical} />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
    </Head>
  );
}
