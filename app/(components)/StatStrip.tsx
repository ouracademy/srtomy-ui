import { Box, Typography } from "@mui/material";
import type { ReactNode } from "react";

export type Stat = Readonly<{
  label: string;
  value: ReactNode;
  // A line under the figure, such as the change against the period before.
  note?: ReactNode;
}>;

// A row of figures in one bordered card; two per row on a phone.
export const StatStrip = ({
  label,
  stats,
}: Readonly<{ label?: string; stats: readonly Stat[] }>) => (
  <Box
    component="dl"
    aria-label={label}
    sx={{
      display: "grid",
      gridTemplateColumns: {
        xs: "repeat(2, minmax(0, 1fr))",
        md: `repeat(${stats.length}, minmax(0, 1fr))`,
      },
      // The gap over a divider-colored background draws the lines between cells.
      gap: "1px",
      bgcolor: "divider",
      border: 1,
      borderColor: "divider",
      borderRadius: "16px",
      overflow: "hidden",
      m: 0,
    }}
  >
    {stats.map((stat) => (
      <Box
        key={stat.label}
        sx={{
          display: "flex",
          flexDirection: "column",
          bgcolor: "background.paper",
          px: { xs: 2, md: 3 },
          py: { xs: 2, md: 2.5 },
          "&:last-child:nth-of-type(odd)": {
            gridColumn: { xs: "span 2", md: "auto" },
          },
        }}
      >
        {/* The term comes first for screen readers, the figure for the eyes. */}
        <Typography
          component="dt"
          variant="body2"
          sx={{ order: 2, color: "text.secondary" }}
        >
          {stat.label}
        </Typography>
        <Typography
          component="dd"
          sx={{
            order: 1,
            m: 0,
            fontSize: { xs: 28, md: 34 },
            lineHeight: 1.1,
            fontWeight: 600,
            letterSpacing: "-0.03em",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {stat.value}
        </Typography>
        {stat.note && (
          <Typography
            component="dd"
            variant="body2"
            sx={{ order: 3, m: 0, mt: 0.5 }}
          >
            {stat.note}
          </Typography>
        )}
      </Box>
    ))}
  </Box>
);
