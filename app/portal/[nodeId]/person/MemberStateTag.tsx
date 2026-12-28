import {
  memberStateLabels,
  type MemberState,
} from "@/app/(components)/memberState";
import { StatusTag } from "@/app/(components)/StatusTag";

const tones = {
  VISITOR: "neutral",
  MEMBERSHIP_IN_PROGRESS: "info",
  MEMBER: "success",
} as const;

export const MemberStateTag = ({
  state,
  // Words after the state, such as where it is changed.
  note,
}: Readonly<{ state: MemberState; note?: string }>) => (
  <StatusTag tone={tones[state]}>
    {note ? `${memberStateLabels[state]} · ${note}` : memberStateLabels[state]}
  </StatusTag>
);
