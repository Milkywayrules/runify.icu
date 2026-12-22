import { LinksEditor } from "../links-editor";
import type { StepProps } from "./use-edition-editor";

export const LinksStep = ({ editor: { form } }: StepProps) => (
  <LinksEditor
    links={form.values.links}
    errors={form.errors}
    onChange={(links) => form.setFieldValue("links", links)}
    description="A race needs at least one link, here or on a distance, before it can be listed."
  />
);
