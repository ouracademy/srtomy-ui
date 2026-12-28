import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { palette } from "@/app/src/palette";
import { Band, BandTitle } from "./Band";
import { steps } from "./content";

export function Steps() {
  return (
    <Band sx={{ bgcolor: palette.mist }}>
      <BandTitle>Empieza en cuatro pasos</BandTitle>
      <Box
        component="ol"
        sx={{
          listStyle: "none",
          m: 0,
          mt: 6,
          p: 0,
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(230px, 100%), 1fr))",
          gap: 2.5,
        }}
      >
        {steps.map(({ title, description }, index) => (
          <Box
            component="li"
            key={title}
            sx={{ borderTop: `3px solid ${palette.ink}`, pt: 2.25 }}
          >
            <Typography
              component="span"
              sx={{
                display: "block",
                fontSize: 34,
                fontWeight: 600,
                lineHeight: 1,
              }}
            >
              {index + 1}
            </Typography>
            <Typography
              component="h3"
              sx={{ mt: 2.75, fontSize: 20, fontWeight: 600 }}
            >
              {title}
            </Typography>
            <Typography sx={{ mt: 0.75, color: palette.inkSoft }}>
              {description}
            </Typography>
          </Box>
        ))}
      </Box>
    </Band>
  );
}
