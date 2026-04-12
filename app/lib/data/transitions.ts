import source from "../../../WHISPER-TRANSITIONS.md?raw";

import type { TypeCode } from "~/lib/types";
import { splitTableRow, stripEmphasis } from "~/lib/parsers/markdown";

const exact: Partial<Record<`${TypeCode}->${TypeCode}`, string>> = {};

for (const line of source.split(/\r?\n/)) {
  if (!line.startsWith("|")) {
    continue;
  }

  const cells = splitTableRow(line);
  if (cells.length < 2) {
    continue;
  }

  const match = cells[0].match(/^([A-Z]{4})\s*→\s*([A-Z]{4})$/);
  if (!match) {
    continue;
  }

  exact[`${match[1]}->${match[2]}` as `${TypeCode}->${TypeCode}`] = stripEmphasis(
    cells[1],
  );
}

export const exactTransitionLines = exact;
