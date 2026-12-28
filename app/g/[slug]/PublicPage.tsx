"use client";

import { Box, Button, Container, Link, Stack, Typography } from "@mui/material";
import NextLink from "next/link";
import type {
  OrgChartNode,
  PublicPageResponse,
} from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { NameChips } from "@/app/(components)/directory/PeopleList";
import { ListCard, ListRow } from "@/app/(components)/ListCard";
import { PageHeader } from "@/app/(components)/PageHeader";
import { socialLinkFields } from "@/app/(components)/SocialLinks";
import { StatusTag } from "@/app/(components)/StatusTag";
import { publicPagePath } from "@/app/(components)/visibility";
import { nodeTypeLabels } from "@/app/(components)/organizationTree";

const cardSx = {
  border: 1,
  borderColor: "divider",
  borderRadius: "16px",
  p: 2.5,
} as const;

// The public page of a node: what it is, when it meets, who runs it and, for
// a church or location, its ministerial positions and org chart. The API only
// names adults, so everything here can be shown as it comes.
export const PublicPage = ({ page }: { page: PublicPageResponse }) => {
  const team = page.team ?? [];
  const links = socialLinkFields.flatMap(({ name, label }) => {
    const url = page.socialLinks?.[name as keyof typeof page.socialLinks];
    return url ? [{ label, url }] : [];
  });

  return (
    <Container component="main" maxWidth="md" sx={{ py: { xs: 2, sm: 5 } }}>
      <StatusTag>{nodeTypeLabels[page.type ?? ""] ?? page.type}</StatusTag>
      <Box sx={{ mt: 1 }}>
        <PageHeader title={page.name} subtitle={page.description} />
      </Box>
      <Stack spacing={3.5}>
        {(page.schedule || page.address || page.phoneNumber) && (
          <Box sx={cardSx}>
            {page.schedule && <Typography>Horario: {page.schedule}</Typography>}
            {page.address && <Typography>Dirección: {page.address}</Typography>}
            {page.phoneNumber && (
              <Typography>Teléfono: {page.phoneNumber}</Typography>
            )}
          </Box>
        )}
        {links.length > 0 && (
          <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
            {links.map((link) => (
              <Button
                key={link.url}
                variant="outlined"
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {link.label}
              </Button>
            ))}
          </Stack>
        )}
        {page.locations && page.locations.length > 0 && (
          <Section title="Sedes">
            <ListCard label="Sedes">
              {page.locations.map((location) => (
                <ListRow
                  key={location.slug}
                  primary={
                    location.slug ? (
                      <Link
                        component={NextLink}
                        href={publicPagePath(location.slug)}
                        sx={{ display: "inline-block", py: 1.25 }}
                      >
                        {location.name}
                      </Link>
                    ) : (
                      location.name
                    )
                  }
                  secondary={
                    [location.address, location.schedule]
                      .filter(Boolean)
                      .join(" · ") || undefined
                  }
                />
              ))}
            </ListCard>
          </Section>
        )}
        {team.length > 0 && (
          <Section title="Equipo">
            <NameChips names={team} label="Equipo" />
          </Section>
        )}
        {(page.positions ?? []).length > 0 && (
          <Section title="Cargos">
            <ListCard label="Cargos">
              {(page.positions ?? []).map((position) => (
                <ListRow
                  key={position.position}
                  primary={position.position}
                  secondary={(position.people ?? []).join(", ")}
                />
              ))}
            </ListCard>
          </Section>
        )}
        {page.members && page.members.length > 0 && (
          <Section title="Miembros">
            <NameChips names={page.members} label="Miembros" />
          </Section>
        )}
        {page.orgChart && (
          <Section title="Organigrama">
            <Box sx={{ ...cardSx, overflowX: "auto" }}>
              <OrgChart node={page.orgChart} />
            </Box>
          </Section>
        )}
      </Stack>
    </Container>
  );
};

const Section = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <Box component="section">
    <Typography variant="h6" component="h2" gutterBottom>
      {title}
    </Typography>
    {children}
  </Box>
);

// The nodes below, nested; a node with a public page of its own links to it.
const OrgChart = ({
  node,
  root = true,
}: {
  node: OrgChartNode;
  root?: boolean;
}) => (
  <Box
    component="ul"
    aria-label={root ? "Organigrama" : undefined}
    sx={{ listStyle: "none", m: 0, pl: root ? 0 : 3 }}
  >
    <li>
      {node.slug && !root ? (
        <Link
          component={NextLink}
          href={publicPagePath(node.slug)}
          sx={{ display: "inline-block", py: 1.25 }}
        >
          {node.name}
        </Link>
      ) : (
        <Typography component="strong" sx={{ fontWeight: 600 }}>
          {node.name}
        </Typography>
      )}
      {(node.team ?? []).length > 0 && (
        <Typography
          component="span"
          variant="body2"
          sx={{
            color: "text.secondary",
          }}
        >
          {" "}
          — {(node.team ?? []).join(", ")}
        </Typography>
      )}
      {(node.children ?? []).map((child, index) => (
        <OrgChart key={`${child.name}-${index}`} node={child} root={false} />
      ))}
    </li>
  </Box>
);
