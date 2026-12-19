import { Stack, Text, Title } from "@mantine/core";
import { SuggestForm } from "./suggest-form";
import { SuggestHistory } from "./suggest-history";

export function SuggestPage() {
  return (
    <Stack gap="xl" maw={560} mx="auto">
      <Stack gap="xs">
        <Title order={1} size="h2">
          Suggest a race
        </Title>
        <Text c="dimmed">
          Know a race that is missing? Send us the name and a link. A race admin checks it and adds
          it to the catalog if it fits. You can have up to 10 suggestions waiting at a time.
        </Text>
      </Stack>
      <SuggestForm />
      <SuggestHistory />
    </Stack>
  );
}
