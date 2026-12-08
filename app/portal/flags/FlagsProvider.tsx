"use client";

import React from "react";
import type { FlagValues } from "./flagValues";

// The Flags SDK evaluates on the server only: the layout passes the resolved
// values down here, so client components just read them.
const FlagsContext = React.createContext<FlagValues>({});

export const FlagsProvider = ({
  values,
  children,
}: Readonly<{ values: FlagValues; children: React.ReactNode }>) => (
  <FlagsContext.Provider value={values}>{children}</FlagsContext.Provider>
);

/** A flag that is not in the registry (or no provider) is off. */
export const useFlag = (key: string): boolean =>
  React.useContext(FlagsContext)[key] ?? false;
