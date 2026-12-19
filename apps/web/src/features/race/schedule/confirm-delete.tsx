import { Text } from "@mantine/core";
import { modals } from "@mantine/modals";

/** The small dialog before something is gone for good. It also has to lie on top of a sheet. */
export const confirmDelete = (title: string, text: string, confirm: string, run: () => void) =>
  modals.openConfirmModal({
    title,
    zIndex: 320,
    children: (
      <Text size="sm" style={{ overflowWrap: "anywhere" }}>
        {text}
      </Text>
    ),
    labels: { confirm, cancel: "Keep it" },
    confirmProps: { color: "red" },
    onConfirm: run,
  });
