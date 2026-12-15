// A one-sheet .xlsx of text cells, written by write-excel-file
// (docs/adr/0003-xlsx-con-write-excel-file.md). The library is imported when a
// file is asked for, so it only loads when someone exports. Every cell is
// text: a value that starts with "=" stays text, never a formula.

export type SheetRows = readonly (readonly string[])[];

// `sheetName` follows Excel's rules (at most 31 characters, none of []:*?/\);
// the library throws on a name that breaks them.
export async function xlsxFile(
  sheetName: string,
  rows: SheetRows,
): Promise<Uint8Array> {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const data = rows.map((row) => row.map((value) => ({ value, type: String })));
  // Without workers: an export is a few thousand rows at most, and a worker
  // would need the page to allow blob: workers.
  const file = writeXlsxFile(data, { sheet: sheetName }, { worker: false });
  return new Uint8Array(await file.toArrayBuffer());
}
