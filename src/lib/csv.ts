/** RFC-4180 parser over the whole text: quoted fields, "" escapes, embedded commas/newlines, CRLF/LF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const endRow = () => {
    row.push(field);
    field = "";
    // Skip fully blank lines (including the one after a trailing newline).
    if (row.length > 1 || row[0].trim() !== "") rows.push(row);
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      endRow();
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length > 0) endRow();
  return rows;
}

/** Parse the CSV and return trimmed header names plus the data rows. */
export function readTable(csvText: string): { headers: string[]; rows: string[][] } {
  const [head = [], ...rows] = parseCsv(csvText.replace(/^\uFEFF/, ""));
  return { headers: head.map((h) => h.trim()), rows };
}
