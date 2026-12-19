import {
  Alert,
  Anchor,
  Button,
  FileButton,
  Group,
  List,
  Stack,
  Text,
  Textarea,
  Title,
} from "@mantine/core";
import { useClipboard } from "@mantine/hooks";
import type { ImportCheck } from "@runify/validation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { api, unwrap } from "@/lib/api";
import { adminEditionsKey } from "../keys";
import { ImportList } from "./import-list";
import { AGENT_PROMPT, EXAMPLE_FILE, MAX_FILE_BYTES, readRaces } from "./import-text";

function download() {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(EXAMPLE_FILE, null, 2)], { type: "application/json" }),
  );
  const link = Object.assign(document.createElement("a"), {
    href: url,
    download: "races-example.json",
  });
  link.click();
  URL.revokeObjectURL(url);
}

export function ImportPage() {
  const queryClient = useQueryClient();
  const clipboard = useClipboard({ timeout: 2000 });
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [races, setRaces] = useState<unknown[]>([]);
  const [checks, setChecks] = useState<ImportCheck[] | null>(null);
  const [chosen, setChosen] = useState<Set<number>>(new Set());

  const check = useMutation({
    mutationFn: (list: unknown[]) => unwrap(api.race.admin.import.check.post({ races: list })),
    onSuccess: (result, list) => {
      setRaces(list);
      setChecks(result);
      setChosen(new Set(result.filter((c) => c.state === "ready").map((c) => c.index)));
    },
  });
  const create = useMutation({
    mutationFn: () =>
      unwrap(api.race.admin.import.post({ races, chosen: [...chosen].sort((a, b) => a - b) })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminEditionsKey }),
  });

  function start(source: string) {
    create.reset();
    setChecks(null);
    const read = readRaces(source);
    setProblem("error" in read ? read.error : null);
    if ("races" in read) check.mutate(read.races);
  }
  async function load(file: File | null) {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) return setProblem("This file is larger than 2 MB.");
    const content = await file.text();
    setText(content);
    start(content);
  }

  const error = problem ?? check.error?.message ?? null;
  const count = chosen.size;

  return (
    <Stack gap="md" maw={720}>
      <Anchor component={Link} href="/admin/races" size="sm">
        All races
      </Anchor>
      <Title order={1} size="h2">
        Import from a file
      </Title>

      {create.data ? (
        <Stack gap="xs">
          <Alert color="green" title={`${create.data.created.length} drafts created`}>
            Nothing is published. Open each draft, check it and publish it when it is ready.
          </Alert>
          <List listStyleType="none" spacing={4}>
            {create.data.created.map((c) => (
              <List.Item key={c.id}>
                <Anchor component={Link} href={`/admin/races/${c.id}`}>
                  {c.title}
                </Anchor>
              </List.Item>
            ))}
          </List>
          <Button component={Link} href="/admin/races" variant="default" w="fit-content">
            Back to all races
          </Button>
        </Stack>
      ) : (
        <>
          <Stack gap="xs">
            <Text>
              A JSON file with a list of races, prepared by an AI agent or by a person. Each race
              needs a title, a sport and the source link. Races are created as drafts, and the page
              checks every race before anything is created.
            </Text>
            <Group gap="xs">
              <Button variant="default" size="xs" onClick={() => clipboard.copy(AGENT_PROMPT)}>
                {clipboard.copied ? "Copied" : "Copy the AI prompt"}
              </Button>
              <Button variant="default" size="xs" onClick={download}>
                Download an example
              </Button>
            </Group>
          </Stack>

          <Stack gap="xs">
            <FileButton onChange={load} accept="application/json,.json">
              {(props) => (
                <Button {...props} variant="default" w="fit-content">
                  Choose a file
                </Button>
              )}
            </FileButton>
            <Textarea
              label="Or paste the text"
              value={text}
              onChange={(e) => setText(e.currentTarget.value)}
              onDrop={(e) => {
                e.preventDefault();
                load(e.dataTransfer.files[0] ?? null);
              }}
              onDragOver={(e) => e.preventDefault()}
              autosize
              minRows={4}
              maxRows={12}
              styles={{ input: { fontFamily: "var(--mantine-font-family-monospace)" } }}
            />
            <Button
              w="fit-content"
              disabled={!text.trim()}
              loading={check.isPending}
              onClick={() => start(text)}
            >
              Check the races
            </Button>
          </Stack>

          {error && (
            <Alert color="red" role="alert">
              {error}
            </Alert>
          )}

          {checks && (
            <Stack gap="sm">
              <Text>
                {checks.filter((c) => c.state === "ready").length} ready,{" "}
                {checks.filter((c) => c.state === "duplicate").length} possible duplicates,{" "}
                {checks.filter((c) => c.state === "wrong").length} wrong. Tick the races to create.
              </Text>
              <ImportList
                checks={checks}
                chosen={chosen}
                onToggle={(index, on) =>
                  setChosen((prev) => {
                    const next = new Set(prev);
                    if (on) next.add(index);
                    else next.delete(index);
                    return next;
                  })
                }
              />
              {create.error && (
                <Alert color="red" role="alert">
                  {create.error.message}
                </Alert>
              )}
              <Button
                w="fit-content"
                disabled={count === 0}
                loading={create.isPending}
                onClick={() => create.mutate()}
              >
                {count === 1 ? "Create 1 draft" : `Create ${count} drafts`}
              </Button>
            </Stack>
          )}
        </>
      )}
    </Stack>
  );
}
