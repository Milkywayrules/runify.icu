import { importJsonSchema } from "../packages/validation/src";

export const importSchemaText = () => `${JSON.stringify(importJsonSchema(), null, 2)}\n`;

if (import.meta.main) {
  await Bun.write(new URL("../docs/import/races.schema.json", import.meta.url), importSchemaText());
  process.stdout.write("docs/import/races.schema.json written\n");
}
