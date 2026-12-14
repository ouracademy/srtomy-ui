import { describe, expect, it } from "vitest";
import { xlsxFile } from "./xlsx";

// Reads the entries of a zip whose files are stored without compression, as
// xlsxFile writes them, checking each one's CRC-32.
const entries = (bytes: Uint8Array) => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const files = new Map<string, string>();
  let at = 0;
  while (view.getUint32(at, true) === 0x04034b50) {
    const crc = view.getUint32(at + 14, true);
    const size = view.getUint32(at + 18, true);
    const nameLength = view.getUint16(at + 26, true);
    const extraLength = view.getUint16(at + 28, true);
    const name = new TextDecoder().decode(
      bytes.subarray(at + 30, at + 30 + nameLength),
    );
    const start = at + 30 + nameLength + extraLength;
    const data = bytes.subarray(start, start + size);
    expect(crc32Of(data), `CRC of ${name}`).toBe(crc);
    files.set(name, new TextDecoder().decode(data));
    at = start + size;
  }
  expect(view.getUint32(at, true)).toBe(0x02014b50);
  return files;
};

const crc32Of = (data: Uint8Array) => {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++)
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
};

describe("xlsxFile", () => {
  it("writes a workbook with one sheet and the parts Excel needs", () => {
    const files = entries(xlsxFile("Personas", [["Nombre"], ["Ana"]]));

    expect([...files.keys()].sort()).toEqual([
      "[Content_Types].xml",
      "_rels/.rels",
      "xl/_rels/workbook.xml.rels",
      "xl/workbook.xml",
      "xl/worksheets/sheet1.xml",
    ]);
    expect(files.get("xl/workbook.xml")).toContain('<sheet name="Personas"');
  });

  it("writes each row and cell in order, as text", () => {
    const sheet = entries(
      xlsxFile("Hoja", [
        ["Nombre", "Correo"],
        ["Ana Díaz", "ana@example.com"],
      ]),
    ).get("xl/worksheets/sheet1.xml");

    expect(sheet).toContain(
      '<row r="1"><c r="A1" t="inlineStr"><is><t>Nombre</t></is></c><c r="B1" t="inlineStr"><is><t>Correo</t></is></c></row>',
    );
    expect(sheet).toContain('<c r="A2" t="inlineStr"><is><t>Ana Díaz</t></is>');
  });

  it("escapes XML and keeps a leading = as text, not a formula", () => {
    const sheet = entries(xlsxFile("Hoja", [['=1+1 <b> & "x"']])).get(
      "xl/worksheets/sheet1.xml",
    );

    expect(sheet).toContain("<t>=1+1 &lt;b&gt; &amp; &quot;x&quot;</t>");
    expect(sheet).not.toContain("<f>");
  });

  it("drops the characters XML 1.0 forbids, so the file still opens", () => {
    const file = entries(
      xlsxFile("Hoja\u0002 1", [
        ["Ana\u0001Díaz", "a\u0000b\u000bc\ufffe", "x\ty\nz"],
      ]),
    );

    expect(file.get("xl/worksheets/sheet1.xml")).toContain(
      '<t>AnaDíaz</t></is></c><c r="B1" t="inlineStr"><is><t>abc</t></is></c><c r="C1" t="inlineStr"><is><t>x\ty\nz</t>',
    );
    expect(file.get("xl/workbook.xml")).toContain('<sheet name="Hoja 1"');
  });

  it("names columns past Z like Excel does", () => {
    const row = Array.from({ length: 28 }, (_, index) => String(index));
    const sheet = entries(xlsxFile("Hoja", [row])).get(
      "xl/worksheets/sheet1.xml",
    );

    expect(sheet).toContain('<c r="Z1"');
    expect(sheet).toContain('<c r="AA1"');
    expect(sheet).toContain('<c r="AB1"');
  });

  it("cleans the sheet name of characters Excel refuses", () => {
    const workbook = entries(xlsxFile("Asistencia: culto/joven?", [["x"]])).get(
      "xl/workbook.xml",
    );

    expect(workbook).toContain('<sheet name="Asistencia culto joven"');
  });
});
