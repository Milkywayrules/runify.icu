export const adminEditionsKey = ["admin", "editions"] as const;
export const adminEditionListKey = [...adminEditionsKey, "list"] as const;
export const adminEditionKey = (id: string) => [...adminEditionsKey, "detail", id] as const;
