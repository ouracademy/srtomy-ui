"use client";

import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { es as dateFnsEs } from "date-fns/locale";
import React from "react";
import { SWRConfig } from "swr";
import { agentUrl } from "../(api)/assistant";
import { apiClient } from "../(api)/client";
import type { ApiRequestConfig } from "../(api)/errors";
import { SnackbarContext } from "../(components)/SnackbarContext";
import { AssistantProvider } from "./assistant/AssistantProvider";
import { PlanLimitDialog } from "./PlanLimitDialog";
import { RequireAuth } from "./RequireAuth";
import { useIsShownByPlanDialog } from "./useIsShownByPlanDialog";

export const PortalProviders = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  // Hidden until srtomy-agent is deployed (NEXT_PUBLIC_AGENT_URL).
  const Assistant = agentUrl ? AssistantProvider : React.Fragment;
  const alert = React.useContext(SnackbarContext);
  const isShownByPlanDialog = useIsShownByPlanDialog();

  const fetcher = async (key: string | [string, ApiRequestConfig]) => {
    const [url, config] = typeof key === "string" ? [key] : key;

    const res = await apiClient.get(url, config);
    return res.data;
  };

  return (
    <SWRConfig
      value={{
        fetcher,
        onError: (error: unknown) => {
          if (!isShownByPlanDialog(error))
            alert.showMessage("No se pudo cargar la información");
        },
      }}
    >
      <LocalizationProvider
        dateAdapter={AdapterDateFns}
        adapterLocale={dateFnsEs}
      >
        <RequireAuth>
          <Assistant>{children}</Assistant>
          <PlanLimitDialog />
        </RequireAuth>
      </LocalizationProvider>
    </SWRConfig>
  );
};
