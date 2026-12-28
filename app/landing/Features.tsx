import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { palette } from "@/app/src/palette";
import { Band, BandTitle } from "./Band";
import { features } from "./content";
import { PhonePreview } from "./ProductPreview";

// The first feature gets a dark band of its own, with the phone; the rest are
// listed together.
export function Features() {
  const [featured, ...others] = features;
  return (
    <>
      {featured && (
        <Band sx={{ bgcolor: palette.night, color: palette.paper }}>
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 8,
            }}
          >
            <Box sx={{ flex: "1 1 340px", minWidth: 0 }}>
              <BandTitle>{featured.title}</BandTitle>
              <Typography
                sx={{
                  mt: 2.75,
                  maxWidth: "30em",
                  fontSize: { xs: 17, md: 19 },
                  color: palette.nightSoft,
                }}
              >
                {featured.description}
              </Typography>
            </Box>
            <Box sx={{ flex: "0 1 340px", minWidth: 0, mx: "auto" }}>
              <PhonePreview />
            </Box>
          </Box>
        </Band>
      )}
      <Band id="funciones">
        <BandTitle>Todo lo que tu iglesia necesita, conectado</BandTitle>
        <Box
          sx={{
            mt: 6,
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(460px, 100%), 1fr))",
            columnGap: 8,
          }}
        >
          {others.map(({ title, description, Icon }) => (
            <Box
              component="article"
              key={title}
              sx={{
                display: "flex",
                gap: 2.5,
                py: 3.5,
                borderTop: `1px solid ${palette.line}`,
              }}
            >
              <Icon aria-hidden="true" sx={{ fontSize: 30 }} />
              <Box>
                <Typography
                  component="h3"
                  sx={{
                    fontSize: 21,
                    fontWeight: 600,
                    letterSpacing: "-0.015em",
                  }}
                >
                  {title}
                </Typography>
                <Typography sx={{ mt: 0.75, color: palette.inkSoft }}>
                  {description}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>
      </Band>
    </>
  );
}
