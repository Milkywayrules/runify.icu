import {
  Alert,
  Anchor,
  Button,
  Group,
  List,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { useDebouncedValue } from "@mantine/hooks";
import { CreateEdition, type Sport } from "@runify/validation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/router";
import { api, RequestError, unwrap } from "@/lib/api";
import { formatDates } from "@/lib/format";
import { sportOptions } from "./edit/basics-step";
import { fieldErrors } from "./field-errors";
import { adminEditionKey, adminEditionListKey } from "./keys";

/** Same race, any year: the year is left out of the search. */
const searchable = (title: string) =>
  title
    .replace(/\b(19|20)\d{2}\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

function Similar({ title }: { title: string }) {
  const [q] = useDebouncedValue(searchable(title), 400);
  const found = useQuery({
    queryKey: [...adminEditionListKey, "similar", q],
    queryFn: () => unwrap(api.race.admin.editions.get({ query: { q, page: 1, pageSize: 3 } })),
    enabled: q.length >= 5,
  });
  if (q.length < 5 || !found.data?.items.length) return null;
  return (
    <Alert variant="light" color="gray" title="Is it already here?">
      <List size="sm">
        {found.data.items.map((race) => (
          <List.Item key={race.id}>
            <Anchor component={Link} href={`/admin/races/${race.id}`} inherit>
              {race.title}
            </Anchor>
            , {formatDates(race.startDate, race.endDate)}
          </List.Item>
        ))}
      </List>
    </Alert>
  );
}

export function EditionNewPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const form = useForm<{ title: string; sport: Sport }>({
    initialValues: { title: "", sport: "running" },
    validate: (values) => {
      const parsed = CreateEdition.safeParse(values);
      return parsed.success ? {} : fieldErrors(parsed.error);
    },
  });

  const create = useMutation({
    mutationFn: (values: typeof form.values) => unwrap(api.race.admin.editions.post(values)),
    onSuccess: async (detail) => {
      queryClient.setQueryData(adminEditionKey(detail.id), detail);
      void queryClient.invalidateQueries({ queryKey: adminEditionListKey });
      await router.push(`/admin/races/${detail.id}`);
    },
    onError: (error) => {
      if (error instanceof RequestError) form.setErrors(error.fields);
    },
  });

  return (
    <Stack gap="md" maw={560}>
      <Anchor component={Link} href="/admin/races" size="sm">
        All races
      </Anchor>
      <Title order={1} size="h2">
        Add a race
      </Title>
      <form onSubmit={form.onSubmit((values) => create.mutate(values))} noValidate>
        <Stack gap="md">
          <TextInput
            label="Title"
            description="Include the year, for example Jakarta Marathon 2027"
            required
            maxLength={160}
            {...form.getInputProps("title")}
          />
          <Similar title={form.values.title} />
          <Select
            label="Sport"
            required
            allowDeselect={false}
            data={sportOptions}
            {...form.getInputProps("sport")}
          />
          <Text size="sm" c="dimmed">
            It starts as a draft that only race admins see. Fill in the rest in any order, now or
            later.
          </Text>
          {create.error && (
            <Alert color="red" role="alert">
              {create.error.message}
            </Alert>
          )}
          <Group>
            <Button type="submit" loading={create.isPending}>
              Create draft
            </Button>
            <Button component={Link} href="/admin/races" variant="default">
              Cancel
            </Button>
          </Group>
        </Stack>
      </form>
    </Stack>
  );
}
