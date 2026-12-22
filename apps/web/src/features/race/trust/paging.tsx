import { Group, Pagination } from "@mantine/core";

interface Props {
  page: number;
  onChange: (page: number) => void;
  total: number;
  pageSize: number;
}

export function Paging({ page, onChange, total, pageSize }: Props) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <Group justify="center">
      <Pagination value={page} onChange={onChange} total={pages} size="sm" siblings={0} />
    </Group>
  );
}
