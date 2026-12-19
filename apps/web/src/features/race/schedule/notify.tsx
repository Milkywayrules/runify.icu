import { Button, Group, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";

export const say = (message: string) => notifications.show({ message, color: "course" });

export const sayError = (error: Error) =>
  notifications.show({ message: error.message, color: "red" });

export function sayWithUndo(message: string, undo: () => void) {
  const id = notifications.show({
    color: "course",
    autoClose: 10_000,
    message: (
      <Group justify="space-between" wrap="nowrap" gap="sm">
        <Text size="sm">{message}</Text>
        <Button
          variant="light"
          size="xs"
          flex="none"
          onClick={() => {
            notifications.hide(id);
            undo();
          }}
        >
          Undo
        </Button>
      </Group>
    ),
  });
}
