import { Box, ButtonBase, Typography } from "@mui/material";
import NextLink from "next/link";
import type { ReactNode } from "react";

// A bordered card with a list of rows inside.
export const ListCard = ({
  label,
  children,
}: Readonly<{ label?: string; children: ReactNode }>) => (
  <Box
    component="ul"
    aria-label={label}
    sx={{
      listStyle: "none",
      m: 0,
      p: 0,
      border: 1,
      borderColor: "divider",
      borderRadius: "16px",
      overflow: "hidden",
      "& > li + li": { borderTop: 1, borderColor: "divider" },
    }}
  >
    {children}
  </Box>
);

// The square behind an icon at the start of a row.
export const IconTile = ({ children }: Readonly<{ children: ReactNode }>) => (
  <Box
    aria-hidden="true"
    sx={{
      width: 40,
      height: 40,
      flexShrink: 0,
      borderRadius: "10px",
      bgcolor: "mist",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    {children}
  </Box>
);

type ListRowProps = Readonly<{
  // An `IconTile` or an avatar.
  leading?: ReactNode;
  primary: ReactNode;
  secondary?: ReactNode;
  // A tag, a figure or buttons; it stays outside the row's link.
  trailing?: ReactNode;
  // A link when the row opens a page, a button when it acts in place.
  href?: string;
  onClick?: () => void;
}>;

const contentSx = {
  display: "flex",
  alignItems: "center",
  justifyContent: "flex-start",
  textAlign: "left",
  fontSize: 16,
  gap: 1.75,
  flex: 1,
  minWidth: 0,
  minHeight: 64,
  px: { xs: 1.75, sm: 2.5 },
  py: 1.5,
} as const;

// Inside the clipped card an outer focus ring would be cut off.
const actionSx = {
  ...contentSx,
  "&:hover": { bgcolor: "mist" },
  "&.Mui-focusVisible": {
    outlineColor: "text.primary",
    outlineOffset: -3,
    boxShadow: "none",
  },
} as const;

export const ListRow = ({
  leading,
  primary,
  secondary,
  trailing,
  href,
  onClick,
}: ListRowProps) => {
  const content = (
    <>
      {leading}
      <Box
        component="span"
        sx={{ minWidth: 0, flex: 1, overflowWrap: "anywhere" }}
      >
        <Typography component="span" sx={{ display: "block", fontWeight: 600 }}>
          {primary}
        </Typography>
        {secondary && (
          <Typography
            component="span"
            variant="body2"
            sx={{ display: "block", color: "text.secondary" }}
          >
            {secondary}
          </Typography>
        )}
      </Box>
    </>
  );

  let main = <Box sx={contentSx}>{content}</Box>;
  if (href !== undefined) {
    main = (
      <ButtonBase
        component={NextLink}
        href={href}
        onClick={onClick}
        sx={actionSx}
      >
        {content}
      </ButtonBase>
    );
  } else if (onClick) {
    main = (
      <ButtonBase onClick={onClick} sx={actionSx}>
        {content}
      </ButtonBase>
    );
  }

  return (
    <Box component="li" sx={{ display: "flex", alignItems: "center" }}>
      {main}
      {trailing && (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            flexShrink: 0,
            pr: { xs: 1.75, sm: 2.5 },
          }}
        >
          {trailing}
        </Box>
      )}
    </Box>
  );
};
