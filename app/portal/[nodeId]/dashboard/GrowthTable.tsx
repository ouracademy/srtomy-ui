"use client";

import {
  Box,
  Button,
  Card,
  Collapse,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from "@mui/material";
import React from "react";
import type { BucketResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { bucketLongLabel } from "./growth";

// The numbers behind the charts, in text.
export const GrowthTable = ({
  buckets,
}: Readonly<{ buckets: readonly BucketResponse[] }>) => {
  const [showTable, setShowTable] = React.useState(false);

  return (
    <Box>
      <Button
        variant="outlined"
        aria-expanded={showTable}
        aria-controls="growth-table"
        onClick={() => setShowTable((shown) => !shown)}
      >
        {showTable ? "Ocultar tabla" : "Ver tabla"}
      </Button>
      <Collapse in={showTable} id="growth-table" unmountOnExit>
        <Card sx={{ mt: 2 }}>
          <Box sx={{ overflowX: "auto" }}>
            <Table size="small" aria-label="Detalle por período">
              <TableHead>
                <TableRow>
                  <TableCell>Período</TableCell>
                  <TableCell align="right">Nuevos</TableCell>
                  <TableCell align="right">Pasaron a asistente</TableCell>
                  <TableCell align="right">Pasaron a miembro</TableCell>
                  <TableCell align="right">Salieron</TableCell>
                  <TableCell align="right">Personas</TableCell>
                  <TableCell align="right">Miembros</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {buckets.map((bucket) => (
                  <TableRow key={bucket.periodStart}>
                    <TableCell component="th" scope="row">
                      {bucketLongLabel(bucket.label)}
                    </TableCell>
                    <TableCell align="right">{bucket.joined}</TableCell>
                    <TableCell align="right">{bucket.becameAttendee}</TableCell>
                    <TableCell align="right">{bucket.becameMember}</TableCell>
                    <TableCell align="right">{bucket.left}</TableCell>
                    <TableCell align="right">{bucket.peopleAtEnd}</TableCell>
                    <TableCell align="right">{bucket.membersAtEnd}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        </Card>
      </Collapse>
    </Box>
  );
};
