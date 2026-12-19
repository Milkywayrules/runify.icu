import { Alert, Button, FileButton, Group, Stack, Text, TextInput, Title } from "@mantine/core";
import { modals } from "@mantine/modals";
import {
  type EditionDetail,
  MAX_GALLERY_PHOTOS,
  type RacePhoto,
  RacePhotoUpload,
} from "@runify/validation";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { api, RequestError, unwrap } from "@/lib/api";
import { shrinkImage } from "@/lib/shrink-image";
import { fieldErrors } from "../field-errors";
import classes from "./editor.module.css";
import type { StepProps } from "./use-edition-editor";

const TYPES = "image/jpeg,image/png,image/webp";

export function PhotosSection({ edition, editor }: StepProps) {
  const picture = edition.photos.find((photo) => photo.kind === "picture");
  const gallery = edition.photos.filter((photo) => photo.kind === "gallery");
  const props = { edition, apply: editor.apply };
  return (
    <>
      <Stack gap="sm" component="section" aria-labelledby="picture-title">
        <Title order={3} size="h4" id="picture-title">
          The race's own picture
        </Title>
        <Text size="sm" c="dimmed">
          Takes the place of the banner. Pictures are saved as soon as you add them.
        </Text>
        {picture && (
          <ul className={classes.photos}>
            <Photo {...props} photo={picture} />
          </ul>
        )}
        <AddPhoto {...props} kind="picture" label={picture ? "Replace it" : "Choose a picture"} />
      </Stack>
      <Stack gap="sm" component="section" aria-labelledby="photos-title">
        <Title order={3} size="h4" id="photos-title">
          Photos
        </Title>
        <Text size="sm" c="dimmed">
          {gallery.length} of {MAX_GALLERY_PHOTOS}, shown on the race page with their source.
        </Text>
        {gallery.length > 0 && (
          <ul className={classes.photos}>
            {gallery.map((photo) => (
              <Photo key={photo.id} {...props} photo={photo} />
            ))}
          </ul>
        )}
        {gallery.length < MAX_GALLERY_PHOTOS && (
          <AddPhoto {...props} kind="gallery" label="Choose a photo" />
        )}
      </Stack>
    </>
  );
}

interface Shared {
  edition: EditionDetail;
  apply: StepProps["editor"]["apply"];
}

const reload = (id: string) => unwrap(api.race.admin.editions({ id }).get());

function Photo({ edition, apply, photo }: Shared & { photo: RacePhoto }) {
  const remove = useMutation({
    mutationFn: () =>
      apply(async () => {
        await unwrap(api.race.admin.photos({ id: photo.id }).delete());
        return reload(edition.id);
      }),
  });
  const ask = () =>
    modals.openConfirmModal({
      title: "Delete this picture?",
      children: <Text size="sm">It is removed from the race. This cannot be undone.</Text>,
      labels: { confirm: "Delete picture", cancel: "Keep it" },
      confirmProps: { color: "red" },
      onConfirm: () => remove.mutate(),
    });
  return (
    <li>
      {/* biome-ignore lint/performance/noImgElement: comes from our own server, already sized */}
      <img src={photo.url} alt={`From ${photo.source}`} className={classes.photo} loading="lazy" />
      <Text size="sm" style={{ overflowWrap: "anywhere" }}>
        {photo.source}
      </Text>
      <Button
        size="compact-sm"
        variant="subtle"
        color="red"
        loading={remove.isPending}
        onClick={ask}
      >
        Delete
      </Button>
      {remove.error && (
        <Text size="sm" c="red" role="alert">
          {remove.error.message}
        </Text>
      )}
    </li>
  );
}

function AddPhoto({
  edition,
  apply,
  kind,
  label,
}: Shared & { kind: RacePhoto["kind"]; label: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [source, setSource] = useState("");
  const [sourceError, setSourceError] = useState<string | null>(null);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => {
      URL.revokeObjectURL(url);
      setPreview(null);
    };
  }, [file]);

  const upload = useMutation({
    mutationFn: async (chosen: File) => {
      const small = await shrinkImage(chosen);
      await apply(async () => {
        await unwrap(
          api.race.admin.editions({ id: edition.id }).photos.post({
            kind,
            source: source.trim(),
            file: small,
          }),
        );
        return reload(edition.id);
      });
    },
    onSuccess: () => {
      setFile(null);
      setSource("");
    },
    onError: (error) => {
      if (error instanceof RequestError) setSourceError(error.fields.source ?? null);
    },
  });

  const choose = (
    <FileButton accept={TYPES} onChange={setFile}>
      {(props) => (
        <Button {...props} variant="default" w="fit-content" disabled={upload.isPending}>
          {file ? "Choose another" : label}
        </Button>
      )}
    </FileButton>
  );
  if (!file) return choose;

  const submit = () => {
    const parsed = RacePhotoUpload.safeParse({ kind, source });
    setSourceError(parsed.success ? null : (fieldErrors(parsed.error).source ?? null));
    if (parsed.success) upload.mutate(file);
  };
  return (
    <Stack gap="sm" maw={360}>
      {preview && (
        // biome-ignore lint/performance/noImgElement: a file that is still on this computer
        <img src={preview} alt="The chosen file" className={classes.photo} />
      )}
      <TextInput
        label="Source"
        description="Who made it or where it comes from, for example Instagram @ombakpagi"
        required
        maxLength={160}
        value={source}
        error={sourceError}
        onChange={(event) => {
          setSource(event.currentTarget.value);
          setSourceError(null);
        }}
      />
      {upload.error && !sourceError && (
        <Alert color="red" role="alert" p="xs">
          {upload.error.message}
        </Alert>
      )}
      <Group gap="xs">
        <Button loading={upload.isPending} onClick={submit}>
          {kind === "picture" ? "Use this picture" : "Add this photo"}
        </Button>
        {choose}
        <Button variant="subtle" disabled={upload.isPending} onClick={() => setFile(null)}>
          Cancel
        </Button>
      </Group>
    </Stack>
  );
}
