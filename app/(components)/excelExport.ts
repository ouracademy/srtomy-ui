import { format } from "date-fns";

// API reads come in pages of at most this many rows.
const PAGE_SIZE = 100;

type Page<T> = Readonly<{ content?: T[]; totalPages?: number }>;

/** Every row of a paged API read, reading page 0, 1, ... until the last. */
export const allPages = async <T>(
  readPage: (page: number, size: number) => Promise<Page<T>>,
): Promise<T[]> => {
  const rows: T[] = [];
  for (let page = 0; ; page++) {
    const { content, totalPages } = await readPage(page, PAGE_SIZE);
    rows.push(...(content ?? []));
    if (page + 1 >= (totalPages ?? 0)) return rows;
  }
};

const slug = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * `<prefix>-<name>-<YYYY-MM-DD>.xlsx`: only the node's or event's name and the
 * day, never a person's data.
 */
export const exportFileName = (prefix: string, name: string, day: Date) =>
  [prefix, slug(name), format(day, "yyyy-MM-dd")].filter(Boolean).join("-") +
  ".xlsx";

/** Hands the browser a file to save; nothing leaves the device. */
export const downloadFile = (bytes: Uint8Array, fileName: string) => {
  const url = URL.createObjectURL(
    new Blob([bytes as BlobPart], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
};
