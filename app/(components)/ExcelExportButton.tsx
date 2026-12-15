"use client";

import FileDownloadOutlined from "@mui/icons-material/FileDownloadOutlined";
import { Button } from "@mui/material";
import { useContext, useId } from "react";
import useSWRMutation from "swr/mutation";
import { downloadFile } from "./excelExport";
import { SnackbarContext } from "./SnackbarContext";

type ExcelExportButtonProps = Readonly<{
  // Built when the export finishes, so the day is the day of the download.
  fileName: () => string;
  // Reads the screen's data and builds the .xlsx with it.
  file: () => Promise<Uint8Array>;
}>;

// «Exportar a Excel»: builds the screen's file in the browser and downloads
// it. Busy and disabled while it runs, so one click is one file.
export const ExcelExportButton = ({
  fileName,
  file,
}: ExcelExportButtonProps) => {
  const alert = useContext(SnackbarContext);
  // A key of its own: the mutation only gives `isMutating`, it caches nothing.
  const { trigger, isMutating } = useSWRMutation(useId(), async () =>
    downloadFile(await file(), fileName()),
  );

  const exportFile = async () => {
    try {
      await trigger();
    } catch {
      alert.showMessage("No se pudo exportar. Intente de nuevo.");
    }
  };

  return (
    <Button
      variant="outlined"
      startIcon={<FileDownloadOutlined />}
      loading={isMutating}
      onClick={() => void exportFile()}
      sx={{ borderRadius: "999px", width: { xs: "100%", sm: "auto" } }}
    >
      Exportar a Excel
    </Button>
  );
};
