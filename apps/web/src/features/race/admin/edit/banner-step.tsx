import { Button, Group, Input, Stack, Switch, Text } from "@mantine/core";
import { BANNER_SCENES, type Banner } from "@runify/validation";
import { PALETTES, RaceBanner } from "@/components/race-banner";
import classes from "./editor.module.css";
import { PhotosSection } from "./photos-section";
import type { StepProps } from "./use-edition-editor";

const SCENE_LABELS: Record<(typeof BANNER_SCENES)[number], string> = {
  road: "Road",
  city: "City",
  track: "Track",
  hills: "Hills",
  coast: "Coast",
};
/** In the order of PALETTES. */
const COLOUR_NAMES = ["Dusk", "Sky", "Forest", "Night", "Sun", "Lagoon", "Orchid", "Cobalt"];
const automatic: Banner = { variant: 0, scene: null, palette: null, showName: true };

export function BannerStep({ edition, editor }: StepProps) {
  const { form } = editor;
  const { title, sport, banner } = form.values;
  const now = banner ?? automatic;
  const change = (patch: Partial<Banner>) => form.setFieldValue("banner", { ...now, ...patch });
  const picture = edition.photos.find((photo) => photo.kind === "picture");

  return (
    <Stack gap="xl">
      <Stack gap="md">
        <RaceBanner name={title} sport={sport} banner={banner} size="wide" />
        {picture && (
          <Text size="sm" c="dimmed">
            Runners see the picture below instead of this banner.
          </Text>
        )}
        <Group gap="xs">
          <Button variant="default" onClick={() => change({ variant: (now.variant + 1) % 10_000 })}>
            Make another
          </Button>
          <Button
            variant="subtle"
            disabled={banner === null}
            onClick={() => form.setFieldValue("banner", null)}
          >
            Back to automatic
          </Button>
        </Group>
        <Input.Wrapper
          label="Scene"
          labelElement="div"
          description="Press the chosen one again to let runify pick"
        >
          <Group gap="xs" mt={6} role="group" aria-label="Scene">
            {BANNER_SCENES.map((scene) => (
              <Button
                key={scene}
                variant={now.scene === scene ? "filled" : "default"}
                aria-pressed={now.scene === scene}
                onClick={() => change({ scene: now.scene === scene ? null : scene })}
              >
                {SCENE_LABELS[scene]}
              </Button>
            ))}
          </Group>
        </Input.Wrapper>
        <Input.Wrapper label="Colours" labelElement="div">
          <Group gap="sm" mt={6} role="group" aria-label="Colours">
            {PALETTES.map(({ sky, far, mid, near }, index) => (
              <button
                key={COLOUR_NAMES[index]}
                type="button"
                className={classes.swatch}
                aria-label={COLOUR_NAMES[index]}
                title={COLOUR_NAMES[index]}
                aria-pressed={now.palette === index}
                style={{
                  background: `linear-gradient(${sky} 0 40%, ${far} 40% 60%, ${mid} 60% 80%, ${near} 80%)`,
                }}
                onClick={() => change({ palette: now.palette === index ? null : index })}
              />
            ))}
          </Group>
        </Input.Wrapper>
        <Switch
          label="Show the race name"
          checked={now.showName}
          onChange={(event) => change({ showName: event.currentTarget.checked })}
        />
      </Stack>
      <PhotosSection edition={edition} editor={editor} />
    </Stack>
  );
}
