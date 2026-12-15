import { inflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { xlsxFile } from "./xlsx";

// Reads the zip's entries through its central directory.
const unzip = (bytes: Uint8Array) => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (view.getUint32(end, true) !== 0x06054b50) end--;
  const files = new Map<string, string>();
  let at = view.getUint32(end + 16, true);
  for (let n = view.getUint16(end + 10, true); n > 0; n--) {
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const skip =
      nameLength +
      view.getUint16(at + 30, true) +
      view.getUint16(at + 32, true);
    const name = new TextDecoder().decode(
      bytes.subarray(at + 46, at + 46 + nameLength),
    );
    const local = view.getUint32(at + 42, true);
    const start =
      local +
      30 +
      view.getUint16(local + 26, true) +
      view.getUint16(local + 28, true);
    const data = bytes.subarray(start, start + size);
    files.set(
      name,
      new TextDecoder().decode(method === 8 ? inflateRawSync(data) : data),
    );
    at += 46 + skip;
  }
  return files;
};

// Parses an XML part as a strict parser would, the way Excel refuses a bad one.
const xml = (text: string | undefined) => {
  const document = new DOMParser().parseFromString(
    text ?? "",
    "application/xml",
  );
  expect(document.querySelector("parsererror")).toBeNull();
  return document;
};

const columnIndex = (reference: string) =>
  [...reference.replace(/\d+$/, "")].reduce(
    (index, letter) => index * 26 + letter.charCodeAt(0) - 64,
    0,
  ) - 1;

// The sheet as rows of text, the way Excel shows it.
const readSheet = (bytes: Uint8Array) => {
  const files = unzip(bytes);
  const shared = files.has("xl/sharedStrings.xml")
    ? [
        ...xml(files.get("xl/sharedStrings.xml")).getElementsByTagName("si"),
      ].map((si) => si.textContent ?? "")
    : [];
  const sheet = xml(files.get("xl/worksheets/sheet1.xml"));
  const rows = [...sheet.getElementsByTagName("row")].map((row) => {
    const cells: string[] = [];
    for (const cell of row.getElementsByTagName("c")) {
      const value = cell.getElementsByTagName("v")[0]?.textContent ?? "";
      const text =
        cell.getAttribute("t") === "s"
          ? shared[Number(value)]
          : cell.getAttribute("t") === "inlineStr"
            ? (cell.getElementsByTagName("is")[0]?.textContent ?? "")
            : value;
      cells[columnIndex(cell.getAttribute("r") ?? "A1")] = text ?? "";
    }
    return Array.from(cells, (text) => text ?? "");
  });
  return { files, sheet, rows };
};

describe("xlsxFile", () => {
  it("writes one sheet with its name and the rows in order", async () => {
    const { files, rows } = readSheet(
      await xlsxFile("Personas", [
        ["Nombre", "Correo"],
        ["Ana Díaz", "ana@iglesia.pe"],
        ["José 🙏 Ñahui", "jose@iglesia.pe"],
      ]),
    );

    expect(
      xml(files.get("xl/workbook.xml"))
        .querySelector("sheet")
        ?.getAttribute("name"),
    ).toBe("Personas");
    expect(rows).toEqual([
      ["Nombre", "Correo"],
      ["Ana Díaz", "ana@iglesia.pe"],
      ["José 🙏 Ñahui", "jose@iglesia.pe"],
    ]);
  });

  it("keeps a value that starts with = as text, not a formula", async () => {
    const { sheet, rows } = readSheet(
      await xlsxFile("Hoja", [['=1+1 <b> & "x"', '=HYPERLINK("http://x")']]),
    );

    expect(rows).toEqual([['=1+1 <b> & "x"', '=HYPERLINK("http://x")']]);
    expect(sheet.getElementsByTagName("f")).toHaveLength(0);
  });

  it("drops the characters XML forbids, so the file still opens", async () => {
    const { rows } = readSheet(
      await xlsxFile("Hoja", [["Ana\u0001Díaz", "a\u0000b\u000bc"]]),
    );

    expect(rows).toEqual([["AnaDíaz", "abc"]]);
  });

  it("keeps an empty cell in its column", async () => {
    const { rows } = readSheet(
      await xlsxFile("Hoja", [["Ana", "", "Miembro"]]),
    );

    expect(rows).toEqual([["Ana", "", "Miembro"]]);
  });

  it("writes thousands of rows", async () => {
    const people = Array.from({ length: 5000 }, (_, index) => [
      `Persona ${index + 1}`,
    ]);

    const { rows } = readSheet(await xlsxFile("Personas", people));

    expect(rows).toHaveLength(5000);
    expect(rows.at(-1)).toEqual(["Persona 5000"]);
  });
});
