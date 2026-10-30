// @polsia:user-owned — user-facing CSV output compatibility for accountant exports.

import { type CsvDelimiter, RESERVED_COLUMNS } from '@/modules/csv-export/contracts';

const reservedHeader = (delimiter: CsvDelimiter) =>
  `${RESERVED_COLUMNS.map((column) => `"${column}"`).join(delimiter)}${delimiter}`;

function recordEnd(csv: string, start: number): number {
  let quoted = false;
  for (let index = start; index < csv.length; index += 1) {
    const character = csv[index];
    if (character !== '"') {
      if (!quoted && character === '\r' && csv[index + 1] === '\n') return index;
      continue;
    }
    if (quoted && csv[index + 1] === '"') {
      index += 1;
      continue;
    }
    quoted = !quoted;
  }
  return csv.length;
}

function visibleRecord(record: string, delimiter: CsvDelimiter): string | null {
  let cursor = 0;
  for (let column = 0; column < RESERVED_COLUMNS.length; column += 1) {
    if (record[cursor] !== '"') return null;
    cursor += 1;
    let closed = false;
    while (cursor < record.length) {
      if (record[cursor] !== '"') {
        cursor += 1;
        continue;
      }
      if (record[cursor + 1] === '"') {
        cursor += 2;
        continue;
      }
      cursor += 1;
      closed = true;
      break;
    }
    if (!closed) return null;
    if (record[cursor] !== delimiter) return null;
    cursor += 1;
  }
  return record.slice(cursor);
}

/** Remove the module's six transport columns while preserving its CSV cells verbatim. */
export function stripReservedCsvColumns(csv: string, delimiter: CsvDelimiter): string {
  const bom = csv.startsWith('\uFEFF') ? '\uFEFF' : '';
  const content = csv.slice(bom.length);
  if (!content.startsWith(reservedHeader(delimiter))) return csv;

  const output: string[] = [bom];
  let start = 0;
  while (start < content.length) {
    const end = recordEnd(content, start);
    const visible = visibleRecord(content.slice(start, end), delimiter);
    if (visible === null) return csv;
    output.push(visible);
    if (end === content.length) break;
    output.push('\r\n');
    start = end + 2;
  }
  return output.join('');
}
