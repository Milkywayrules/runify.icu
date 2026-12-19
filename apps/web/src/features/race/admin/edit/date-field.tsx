import { DateInput, type DateInputProps } from "@mantine/dates";

export const DateField = (props: DateInputProps) => (
  <DateInput placeholder="Pick a date" valueFormat="D MMM YYYY" clearable {...props} />
);
