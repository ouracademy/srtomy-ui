"use client";

import FileDownloadOutlined from "@mui/icons-material/FileDownloadOutlined";
import { IconButton, Tooltip } from "@mui/material";
import { useContext, useId } from "react";
import useSWRMutation from "swr/mutation";
import { downloadFile } from "./excelExport";
import { SnackbarContext } from "./SnackbarContext";

type ExcelExportButtonProps = Readonly<{
  // Built when the export finishes, so the day is the day of the download.
  fileName: () => string;
  // Reads the screen's data and builds the .xlsx with it.
  file: () => Promise<Uint8Array>;
  // Whether something else already tells the person why it failed.
  isExplained?: (error: unknown) => boolean;
}>;

// «Exportar a Excel»: a download icon with its name in a tooltip. Builds the
// screen's file in the browser and downloads it. Busy and disabled while it
// runs, so one click is one file.
export const ExcelExportButton = ({
  fileName,
  file,
  isExplained,
}: ExcelExportButtonProps) => {
  const alert = useContext(SnackbarContext);
  // A key of its own: the mutation only gives `isMutating`, it caches nothing.
  const { trigger, isMutating } = useSWRMutation(useId(), async () =>
    downloadFile(await file(), fileName()),
  );

  const exportFile = async () => {
    try {
      await trigger();
    } catch (error) {
      if (!isExplained?.(error))
        alert.showMessage("No se pudo exportar. Intente de nuevo.");
    }
  };

  return (
    // The span keeps the tooltip working while the button is disabled.
    <Tooltip title="Exportar a Excel">
      <span>
        <IconButton
          aria-label="Exportar a Excel"
          color="primary"
          loading={isMutating}
          onClick={() => void exportFile()}
        >
          <FileDownloadOutlined />
        </IconButton>
      </span>
    </Tooltip>
  );
};
