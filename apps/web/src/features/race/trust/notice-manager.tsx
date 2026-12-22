import { Alert, Button, Group, Popover, Stack, Text, Textarea } from "@mantine/core";
import { useForm } from "@mantine/form";
import { type EditionDetail, PostNotice } from "@runify/validation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useState } from "react";
import { adminEditionKey } from "@/features/race/admin";
import { api, RequestError, unwrap } from "@/lib/api";

const MAX = 500;

function useAccept(edition: EditionDetail) {
  const queryClient = useQueryClient();
  return (next: EditionDetail) => {
    queryClient.setQueryData(adminEditionKey(edition.id), next);
    return queryClient.invalidateQueries({ queryKey: ["admin", "checks"] });
  };
}

export function StillCorrectButton({ edition }: { edition: EditionDetail }) {
  const accept = useAccept(edition);
  const mark = useMutation({
    mutationFn: () => unwrap(api.race.admin.editions({ id: edition.id }).checked.put()),
    onSuccess: accept,
  });
  return (
    <Stack gap={4} align="flex-start">
      <Button variant="default" size="xs" loading={mark.isPending} onClick={() => mark.mutate()}>
        Still correct
      </Button>
      <Text size="xs" c="dimmed">
        {edition.checkedAt
          ? `Last checked ${dayjs(edition.checkedAt).format("D MMM YYYY")}`
          : "Never checked"}
      </Text>
      {mark.error && (
        <Text size="xs" c="red" role="alert">
          {mark.error.message}
        </Text>
      )}
    </Stack>
  );
}

function TakeDown({ edition, id }: { edition: EditionDetail; id: string }) {
  const accept = useAccept(edition);
  const [open, setOpen] = useState(false);
  const remove = useMutation({
    mutationFn: () => unwrap(api.race.admin.notices({ id }).delete()),
    onSuccess: (next) => {
      setOpen(false);
      return accept(next);
    },
  });
  return (
    <Popover opened={open} onChange={setOpen} withArrow position="bottom-end">
      <Popover.Target>
        <Button
          variant="subtle"
          color="red"
          size="compact-xs"
          style={{ flexShrink: 0 }}
          onClick={() => setOpen(!open)}
        >
          Take down
        </Button>
      </Popover.Target>
      <Popover.Dropdown>
        <Stack gap="xs" maw={240}>
          <Text size="sm">Take this notice down? Runners will no longer see it.</Text>
          {remove.error && (
            <Text size="xs" c="red" role="alert">
              {remove.error.message}
            </Text>
          )}
          <Group gap="xs">
            <Button
              size="xs"
              color="red"
              loading={remove.isPending}
              onClick={() => remove.mutate()}
            >
              Take down
            </Button>
            <Button size="xs" variant="default" onClick={() => setOpen(false)}>
              Keep it
            </Button>
          </Group>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );
}

export function NoticeManager({ edition }: { edition: EditionDetail }) {
  const accept = useAccept(edition);
  const listed = edition.publishStatus === "published";
  const form = useForm({
    initialValues: { text: "" },
    validate: (values) =>
      PostNotice.safeParse(values).success ? {} : { text: "Write at least 3 characters" },
  });
  const post = useMutation({
    mutationFn: (values: { text: string }) =>
      unwrap(api.race.admin.editions({ id: edition.id }).notices.post(values)),
    onSuccess: (next) => {
      form.reset();
      return accept(next);
    },
    onError: (error) => {
      if (error instanceof RequestError) form.setErrors(error.fields);
    },
  });
  const told = edition.saves === 1 ? "1 runner" : `${edition.saves} runners`;

  return (
    <Stack gap="sm" component="section" aria-labelledby="notices-title">
      <Text id="notices-title" fw={600}>
        Notices
      </Text>
      {edition.notices.length === 0 ? (
        <Text size="sm" c="dimmed">
          No notices yet.
        </Text>
      ) : (
        <Stack gap="xs" component="ul" p={0} m={0} style={{ listStyle: "none" }}>
          {edition.notices.map((notice) => (
            <li key={notice.id}>
              <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
                <div style={{ minWidth: 0 }}>
                  <Text size="xs" c="dimmed">
                    {dayjs(notice.postedAt).format("D MMM YYYY")}
                  </Text>
                  <Text size="sm" style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
                    {notice.text}
                  </Text>
                </div>
                <TakeDown edition={edition} id={notice.id} />
              </Group>
            </li>
          ))}
        </Stack>
      )}
      {listed ? (
        <form onSubmit={form.onSubmit((values) => post.mutate(values))} noValidate>
          <Stack gap="xs">
            <Textarea
              label="New notice"
              autosize
              minRows={2}
              maxRows={6}
              maxLength={MAX}
              {...form.getInputProps("text")}
            />
            <Text size="sm" c="dimmed">
              {told} will be told in their inbox. A notice cannot be unsent.
            </Text>
            {post.error && !form.errors.text && (
              <Alert color="red" role="alert">
                {post.error.message}
              </Alert>
            )}
            <Button type="submit" loading={post.isPending} w="fit-content">
              Post notice
            </Button>
          </Stack>
        </form>
      ) : (
        <Text size="sm" c="dimmed">
          Publish the race first. Only a listed race can carry a notice.
        </Text>
      )}
    </Stack>
  );
}
