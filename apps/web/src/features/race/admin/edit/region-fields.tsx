import { Select, SimpleGrid, Text, TextInput } from "@mantine/core";
import type { UseFormReturnType } from "@mantine/form";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { type City, citiesOf } from "../places/options";
import type { EditionValues } from "./edition-values";

const keyOf = (city: Pick<City, "name" | "province">) => `${city.province}|${city.name}`;

export function RegionFields({ form }: { form: UseFormReturnType<EditionValues> }) {
  return form.values.country === "ID" ? (
    <IndonesiaFields form={form} />
  ) : (
    <SimpleGrid cols={{ base: 1, xs: 2 }}>
      <TextInput label="State or province" maxLength={80} {...form.getInputProps("province")} />
      <TextInput label="City" maxLength={80} {...form.getInputProps("city")} />
    </SimpleGrid>
  );
}

function IndonesiaFields({ form }: { form: UseFormReturnType<EditionValues> }) {
  const { province, city } = form.values;
  const places = useQuery({
    queryKey: ["places", "indonesia"],
    queryFn: async () => (await import("../places/indonesia")).PROVINCES,
    staleTime: Number.POSITIVE_INFINITY,
  });
  const { provinces, byKey } = useMemo(() => {
    const list = places.data ?? [];
    return {
      provinces: list.map((p) => p.name),
      byKey: new Map(list.flatMap(citiesOf).map((c) => [keyOf(c), c])),
    };
  }, [places.data]);

  const inProvince = [...byKey.values()].filter((c) => !province || c.province === province);
  const known = inProvince.find((c) => c.name === city);
  // A value from before the list, or one the list does not have, can stay as it is.
  const cityOptions = [
    ...(city && !known ? [{ value: city, label: city }] : []),
    ...inProvince.map((c) => ({ value: keyOf(c), label: c.name })),
  ];

  return (
    <SimpleGrid cols={{ base: 1, xs: 2 }}>
      <Select
        label="Province"
        placeholder="Pick a province"
        searchable
        clearable
        nothingFoundMessage="No province with this name"
        data={province && !provinces.includes(province) ? [province, ...provinces] : provinces}
        value={province || null}
        error={form.errors.province}
        onChange={(value) => {
          form.setFieldValue("province", value ?? "");
          if (known && value && known.province !== value) form.setFieldValue("city", "");
        }}
      />
      <Select
        label="City or regency"
        placeholder={province ? "Pick a city" : "Type a name, the province follows"}
        searchable
        clearable
        limit={60}
        nothingFoundMessage="No city or regency with this name"
        data={cityOptions}
        filter={({ search, limit }) => {
          const typed = search.trim().toLowerCase();
          const words = typed.split(/\s+/);
          const starts = (label: string) => Number(label.toLowerCase().startsWith(typed));
          return cityOptions
            .filter(({ value, label }) => {
              const text = `${byKey.get(value)?.kind ?? ""} ${label}`.toLowerCase();
              return words.every((word) => text.includes(word));
            })
            .sort((a, b) => starts(b.label) - starts(a.label))
            .slice(0, limit);
        }}
        renderOption={({ option }) => {
          const found = byKey.get(option.value);
          return (
            <div>
              {option.label}
              {found && (
                <Text size="xs" c="dimmed">
                  {province ? found.kind : `${found.kind}, ${found.province}`}
                </Text>
              )}
            </div>
          );
        }}
        value={city ? (known ? keyOf(known) : city) : null}
        error={form.errors.city}
        onChange={(value) => {
          const found = value ? byKey.get(value) : undefined;
          form.setFieldValue("city", found?.name ?? value ?? "");
          if (found) form.setFieldValue("province", found.province);
        }}
      />
    </SimpleGrid>
  );
}
