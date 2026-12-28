import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { palette } from "@/app/src/palette";
import { Band, BandTitle } from "./Band";
import { roles } from "./content";

export function Roles() {
  return (
    <Band>
      <BandTitle>Cada persona ve lo que le corresponde</BandTitle>
      <Box
        sx={{
          mt: 5,
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(280px, 100%), 1fr))",
          gap: 2.5,
        }}
      >
        {roles.map(({ title, description }) => (
          <Box component="article" key={title}>
            <Typography component="h3" sx={{ fontSize: 20, fontWeight: 600 }}>
              {title}
            </Typography>
            <Typography sx={{ mt: 1, color: palette.inkSoft }}>
              {description}
            </Typography>
          </Box>
        ))}
      </Box>
    </Band>
  );
}
