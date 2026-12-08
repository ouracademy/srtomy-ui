"use client";

import React from "react";
import { useFlag } from "./FlagsProvider";

/** Shows its children only while the flag is on. */
export const FlagGate = ({
  flag,
  children,
}: Readonly<{ flag: string; children: React.ReactNode }>) =>
  useFlag(flag) ? <>{children}</> : null;
