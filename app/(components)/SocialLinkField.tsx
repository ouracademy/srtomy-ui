"use client";

import FacebookIcon from "@mui/icons-material/Facebook";
import InstagramIcon from "@mui/icons-material/Instagram";
import LanguageIcon from "@mui/icons-material/Language";
import MusicNoteIcon from "@mui/icons-material/MusicNote";
import YouTubeIcon from "@mui/icons-material/YouTube";
import { InputAdornment } from "@mui/material";
import type { ComponentType } from "react";
import { TextFieldElement } from "react-hook-form-mui";
import type { socialLinkFields } from "./SocialLinks";

type SocialLinkName = (typeof socialLinkFields)[number]["name"];

// What marks each network. MUI has no TikTok icon, so a musical note stands in.
const icons: Record<
  SocialLinkName,
  ComponentType<{ "aria-hidden"?: boolean }>
> = {
  website: LanguageIcon,
  facebookUrl: FacebookIcon,
  instagramUrl: InstagramIcon,
  youtubeUrl: YouTubeIcon,
  tiktokUrl: MusicNoteIcon,
};

type SocialLinkFieldProps = Readonly<{
  // The path of the link in the form values.
  path: string;
  name: SocialLinkName;
  label: string;
  placeholder: string;
  disabled?: boolean;
}>;

// One optional link of a church, location, group or ministry, with the icon of
// its network before the text. The label still names the field: the icon only
// helps to tell them apart at a glance.
export const SocialLinkField = ({
  path,
  name,
  label,
  placeholder,
  disabled = false,
}: SocialLinkFieldProps) => {
  const Icon = icons[name];
  return (
    <TextFieldElement
      name={path}
      label={label}
      placeholder={placeholder}
      fullWidth
      disabled={disabled}
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <Icon aria-hidden />
            </InputAdornment>
          ),
        },
      }}
    />
  );
};
