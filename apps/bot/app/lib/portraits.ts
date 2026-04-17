import type { TypeCode } from "~/lib/types";

const modules = import.meta.glob("../assets/portraits/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

const portraits = Object.fromEntries(
  Object.entries(modules).flatMap(([path, url]) => {
    const filename = path.split("/").pop();
    if (!filename) {
      return [];
    }

    return [[filename.replace(/\.webp$/u, ""), url]];
  }),
) as Partial<Record<TypeCode, string>>;

export function getPortrait(code: TypeCode): string | undefined {
  return portraits[code];
}
