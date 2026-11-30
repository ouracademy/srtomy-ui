// What kind of operation a tool is. The words of a confirmation come from the
// server (approval.requestReason).

// The agent names each operation `<method>_<path>`.
export const isWrite = (toolName: string) =>
  !toolName.toLowerCase().startsWith("get_");

export const isDeletion = (toolName: string) =>
  toolName.toLowerCase().startsWith("delete_");
