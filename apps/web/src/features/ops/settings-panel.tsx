import { Alert, Loader, Stack, Switch, Text, Title } from "@mantine/core";
import type { PlatformSettings } from "@runify/validation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorState } from "@/components/states";
import { api, unwrap } from "@/lib/api";
import { settingsKey } from "./keys";

const SWITCHES: { key: keyof PlatformSettings; label: string; description: string }[] = [
  {
    key: "signupsEnabled",
    label: "Allow new sign-ups",
    description:
      "When off, nobody can create a new account. People who already have an account can still sign in.",
  },
  {
    key: "suggestionsEnabled",
    label: "Accept race suggestions",
    description:
      "When off, runners cannot send new race suggestions. Suggestions already waiting stay in the review queue.",
  },
];

export function SettingsPanel() {
  const queryClient = useQueryClient();
  const settings = useQuery({
    queryKey: settingsKey,
    queryFn: () => unwrap(api.ops.settings.get()),
  });
  const save = useMutation({
    mutationFn: (next: PlatformSettings) => unwrap(api.ops.settings.put(next)),
    onSuccess: (next) => queryClient.setQueryData(settingsKey, next),
  });

  return (
    <Stack gap="sm" component="section" aria-labelledby="settings-title">
      <Title order={2} size="h3" id="settings-title">
        Platform settings
      </Title>
      {settings.error ? (
        <ErrorState error={settings.error} retry={() => settings.refetch()} />
      ) : !settings.data ? (
        <Loader size="sm" aria-label="Loading" />
      ) : (
        <>
          {SWITCHES.map(({ key, label, description }) => (
            <Switch
              key={key}
              label={label}
              description={description}
              checked={settings.data[key]}
              disabled={save.isPending}
              onChange={(e) => save.mutate({ ...settings.data, [key]: e.currentTarget.checked })}
            />
          ))}
          <Text size="sm" c="dimmed">
            Changes apply as soon as you flip a switch.
          </Text>
        </>
      )}
      {save.error && (
        <Alert color="red" role="alert">
          {save.error.message}
        </Alert>
      )}
    </Stack>
  );
}
