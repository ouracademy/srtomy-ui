import { Chip } from "@mui/material";
import type { ReactNode } from "react";

const tones = {
  neutral: { bgcolor: "mist", color: "text.primary" },
  success: { bgcolor: "success.soft", color: "success.main" },
  info: { bgcolor: "info.soft", color: "info.main" },
  warning: { bgcolor: "warning.soft", color: "warning.main" },
  error: { bgcolor: "error.soft", color: "error.main" },
  brand: { bgcolor: "yellow.soft", color: "yellow.text" },
} as const;

export type StatusTone = keyof typeof tones;

// The state of something in a word or two. The text says it; the color helps.
export const StatusTag = ({
  tone = "neutral",
  children,
}: Readonly<{ tone?: StatusTone; children: ReactNode }>) => (
  <Chip size="small" label={children} sx={tones[tone]} />
);
