"use client";

import AccountTreeOutlinedIcon from "@mui/icons-material/AccountTreeOutlined";
import ContactsOutlinedIcon from "@mui/icons-material/ContactsOutlined";
import ChurchOutlinedIcon from "@mui/icons-material/ChurchOutlined";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import * as React from "react";
import MenuDrawer from "../MenuDrawer";
import { useSoleLocation } from "../useSoleLocation";
import { useRedirectToSoleLocation } from "./useRedirectToSoleLocation";
import type { PortalMenuItem } from "../PortalMenu";
import { useGetOrganizationsById } from "@/app/(api)/generated";
import { usePermissions, type Permission } from "@/app/(hooks)/usePermissions";
import { nodeTypeLabels } from "@/app/(components)/organizationTree";
import { childrenLabels } from "@/app/(components)/childrenLabels";
import type { RouteProps } from "@/app/(components)/routeParams";

const isGroup = (type: string | undefined) =>
  type === "GROUP" || type === "MINISTRY";

// `needs` hides an item unless the user holds one of those permissions on this
// node (so a plain member sees no administration); the API still rejects the
// requests if they navigate there anyway.
type NodeMenuItem = PortalMenuItem & Readonly<{ needs?: Permission[] }>;

// The data of a node is called after its type, as is the group of the menu.
const dataLabel = (type: string | undefined) => {
  const name = nodeTypeLabels[type ?? ""];
  if (!name) return "Datos";
  const article = type === "GROUP" || type === "MINISTRY" ? "del" : "de la";
  return `Datos ${article} ${name.toLowerCase()}`;
};

const menuItems = (
  nodeId: string,
  type: string | undefined,
  // The only location of a church: its data are the church's.
  sole: boolean,
): NodeMenuItem[] => {
  const base = `/portal/${nodeId}`;
  return [
    {
      label: "Inicio",
      href: base,
      Icon: HomeOutlinedIcon,
      exact: true,
      tab: { label: "Inicio", position: 1 },
      needs: ["members.read"],
    },
    {
      label: "Personas",
      href: `${base}/person`,
      Icon: PeopleAltOutlinedIcon,
      tab: { label: "Personas", position: 2 },
      needs: ["members.read"],
    },
    {
      label: childrenLabels(type === "CHURCH", isGroup(type)).title,
      href: `${base}/groups`,
      also: [`${base}/location/groups`, `${base}/location/new`],
      Icon: AccountTreeOutlinedIcon,
      tab: { label: type === "CHURCH" ? "Sedes" : "Grupos", position: 4 },
      needs: ["members.read"],
    },
    {
      label: "Eventos y cursos",
      href: `${base}/event`,
      Icon: EventOutlinedIcon,
      tab: { label: "Eventos", position: 3 },
      needs: ["events.read"],
    },
    {
      label: "Directorio",
      href: `${base}/directory`,
      Icon: ContactsOutlinedIcon,
    },
    {
      label: dataLabel(sole ? "CHURCH" : type),
      href: `${base}/location`,
      Icon: ChurchOutlinedIcon,
      admin: true,
    },
    {
      label: "Cargos y accesos",
      href: `${base}/positions`,
      Icon: BadgeOutlinedIcon,
      admin: true,
      needs: [
        "members.read",
        "positions.manage",
        "iam.read",
        "iam.manage",
        "invitations.send",
      ],
    },
    // Any member can link their own WhatsApp; connecting the church's is inside.
    {
      label: "WhatsApp",
      href: `${base}/whatsapp`,
      Icon: WhatsAppIcon,
      admin: true,
    },
  ];
};

export default function NodeLayout(
  props: Readonly<
    RouteProps<"nodeId"> & Readonly<{ children: React.ReactNode }>
  >,
) {
  const children = props.children;
  const params = React.use(props.params);
  const nodeId = params.nodeId;

  const { data: node } = useGetOrganizationsById(nodeId);
  const { can } = usePermissions(nodeId);

  const { atSole } = useSoleLocation();
  const leaving = useRedirectToSoleLocation(nodeId);
  // Nothing is painted before knowing whether this node is the one to show.
  if (leaving) return null;

  const items = menuItems(nodeId, node?.type, atSole(nodeId)).filter(
    (item) => !item.needs || item.needs.some(can),
  );

  return (
    <MenuDrawer nodeId={nodeId} items={items}>
      {children}
    </MenuDrawer>
  );
}
