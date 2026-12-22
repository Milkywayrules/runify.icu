import { Button, FileButton, Stack, Text } from "@mantine/core";
import type { FileKind } from "@runify/validation";
import { useRef } from "react";
import { typesFor } from "./file-rules";
import classes from "./my-stuff.module.css";
import type { UploadProblem, useUpload } from "./use-upload";

interface Props extends ReturnType<typeof useUpload> {
  kind: FileKind;
  label: string;
  multiple?: boolean;
  disabled?: boolean;
  variant?: string;
  onDone?: () => void;
}

/** Opens the file chooser of the phone or computer, and shows how the upload goes. */
export function UploadButton(props: Props) {
  const {
    upload,
    busy,
    problems,
    kind,
    label,
    multiple = false,
    disabled,
    variant,
    onDone,
  } = props;
  const reset = useRef<() => void>(null);
  const send = async (chosen: File | File[] | null) => {
    const files = chosen ? [chosen].flat() : [];
    // Lets the same file be chosen again after a problem.
    reset.current?.();
    if (await upload(files)) onDone?.();
  };
  return (
    <Stack gap="xs" align="flex-start">
      <FileButton
        onChange={send}
        accept={typesFor(kind).join(",")}
        multiple={multiple}
        resetRef={reset}
      >
        {(button) => (
          <Button {...button} variant={variant} disabled={disabled} loading={busy !== null}>
            {label}
          </Button>
        )}
      </FileButton>
      <Text size="sm" c="dimmed" role="status" className={classes.status}>
        {busy &&
          (busy.total > 1
            ? `Adding ${busy.number} of ${busy.total}: ${busy.name}`
            : `Adding ${busy.name}`)}
      </Text>
      {problems.length > 0 && <Problems problems={problems} />}
    </Stack>
  );
}

function Problems({ problems }: { problems: UploadProblem[] }) {
  return (
    <div role="alert" className={classes.problems}>
      <Text size="sm" fw={600}>
        {problems.length === 1 ? "This file was not added" : "These files were not added"}
      </Text>
      <ul>
        {problems.map((problem, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: two files can have the same name
          <li key={index}>
            {problem.name}: {problem.message}
          </li>
        ))}
      </ul>
    </div>
  );
}
