import { Anchor, Button, Group, Text, Title } from "@mantine/core";
import { FILE_LIMITS, type ScheduleEntry } from "@runify/validation";
import { IconPlus } from "@tabler/icons-react";
import { type ReactNode, useState } from "react";
import { IconLabel } from "@/components/icon-label";
import { MEANING } from "@/components/meanings";
import { useToday } from "@/components/use-today";
import { daysRace, isRaceDayOrLater } from "./after-race";
import { confirmDelete } from "./confirm-delete";
import { isImage } from "./file-rules";
import { isText, type MemoryKind, MemorySheet } from "./memory-sheet";
import classes from "./my-stuff.module.css";
import { PhotoViewer, type Picture } from "./photo-viewer";
import { useRemoveFile } from "./use-upload";

const OFFERS: { kind: MemoryKind; label: string }[] = [
  { kind: "photo", label: "Photos" },
  { kind: "medal", label: "Medal" },
  { kind: "certificate", label: "Certificate" },
  { kind: "story", label: "Your story" },
  { kind: "resultsUrl", label: "Official results" },
  { kind: "photosUrl", label: "Photo album" },
];

/** What stays of a race: kept for good, seen by nobody else. */
export function Memories({ entry }: { entry: ScheduleEntry }) {
  const today = useToday();
  const remove = useRemoveFile(entry.id);
  const [adding, setAdding] = useState<MemoryKind | null>(null);
  const [shown, setShown] = useState<string | null>(null);

  const filesOf = (kind: MemoryKind) => entry.files.filter((file) => file.kind === kind);
  const photos = filesOf("photo");
  const [medal] = filesOf("medal");
  const [certificate] = filesOf("certificate");
  const pictures: Picture[] = [
    ...(medal ? [{ ...medal, label: "Medal" }] : []),
    ...(certificate && isImage(certificate) ? [{ ...certificate, label: "Certificate" }] : []),
    ...photos.map((file, i) => ({ ...file, label: `Photo ${i + 1} of ${photos.length}` })),
  ];
  const has = (kind: MemoryKind) =>
    isText(kind) ? entry[kind] !== null : filesOf(kind).length > 0;

  const some = OFFERS.some(({ kind }) => has(kind));
  const raced = isRaceDayOrLater(daysRace(entry), today) && entry.runnerStatus !== "skipped";
  if (!some && !raced) return null;
  const missing = raced ? OFFERS.filter(({ kind }) => !has(kind)) : [];

  const askDelete = (file: ScheduleEntry["files"][number]) =>
    confirmDelete(
      `Delete this ${file.kind}?`,
      `${file.name} will be gone for good.`,
      `Delete ${file.kind}`,
      () => {
        setShown(null);
        remove.mutate(file);
      },
    );

  return (
    <>
      <div className={classes.part}>
        <div>
          <Title order={4}>
            <IconLabel icon={MEANING.memories}>Memories</IconLabel>
          </Title>
          <Text size="sm" c="dimmed">
            {some ? "" : "What do you want to keep from this race? "}Only you can see them, and they
            stay until you delete them.
          </Text>
        </div>
        {entry.story && (
          <div>
            <Text className={classes.story}>{entry.story}</Text>
            <Button variant="subtle" px={0} onClick={() => setAdding("story")}>
              Edit story
            </Button>
          </div>
        )}
        {pictures.length > 0 && (
          <ul className={classes.pictures} aria-label="Pictures">
            {pictures.map((picture) => (
              <li key={picture.id}>
                <button
                  type="button"
                  className={classes.picture}
                  aria-label={`Open ${picture.label.toLowerCase()}`}
                  onClick={() => setShown(picture.id)}
                >
                  {/* biome-ignore lint/performance/noImgElement: a private file from our own server */}
                  <img src={picture.url} alt="" loading="lazy" decoding="async" />
                </button>
                {picture.kind !== "photo" && (
                  <Text size="sm" ta="center">
                    {picture.label}
                  </Text>
                )}
              </li>
            ))}
          </ul>
        )}
        {photos.length > 0 && photos.length < FILE_LIMITS.photo && (
          <Button variant="light" w="fit-content" onClick={() => setAdding("photo")}>
            Add photos
          </Button>
        )}
        {certificate && !isImage(certificate) && (
          <Line label="Certificate" href={certificate.url} change={() => setAdding("certificate")}>
            <Button
              variant="subtle"
              color="red"
              px="sm"
              aria-label="Delete certificate"
              onClick={() => askDelete(certificate)}
            >
              Delete
            </Button>
          </Line>
        )}
        {entry.resultsUrl && (
          <Line
            label="Official results"
            href={entry.resultsUrl}
            change={() => setAdding("resultsUrl")}
          />
        )}
        {entry.photosUrl && (
          <Line label="Photo album" href={entry.photosUrl} change={() => setAdding("photosUrl")} />
        )}
        {missing.length > 0 && (
          <Group gap="xs">
            {missing.map(({ kind, label }) => (
              <Button
                key={kind}
                variant="light"
                leftSection={<IconPlus size={18} aria-hidden />}
                onClick={() => setAdding(kind)}
              >
                {label}
              </Button>
            ))}
          </Group>
        )}
      </div>
      <MemorySheet entry={entry} kind={adding} onClose={() => setAdding(null)} />
      <PhotoViewer pictures={pictures} shown={shown} onShow={setShown} onDelete={askDelete} />
    </>
  );
}

interface LineProps {
  label: string;
  href: string;
  change: () => void;
  children?: ReactNode;
}
function Line({ label, href, change, children }: LineProps) {
  return (
    <Group justify="space-between" gap="xs">
      <Anchor
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        fw={600}
        className={classes.link}
      >
        {label}
      </Anchor>
      <Group gap={0}>
        <Button
          variant="subtle"
          px="sm"
          onClick={change}
          aria-label={`Change ${label.toLowerCase()}`}
        >
          Change
        </Button>
        {children}
      </Group>
    </Group>
  );
}
