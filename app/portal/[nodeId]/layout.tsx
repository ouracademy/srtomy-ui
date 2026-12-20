"use client";

import AccountTreeOutlinedIcon from "@mui/icons-material/AccountTreeOutlined";
import ContactsOutlinedIcon from "@mui/icons-material/ContactsOutlined";
import ChurchOutlinedIcon from "@mui/icons-material/ChurchOutlined";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import PersonOutlinedIcon from "@mui/icons-material/PersonOutlined";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import type { SvgIconComponent } from "@mui/icons-material";
import * as React from "react";
import MenuDrawer from "../MenuDrawer";
import { PortalMenu } from "../PortalMenu";
import { useGetOrganizationsById } from "@/app/(api)/generated";
import { usePermissions, type Permission } from "@/app/(hooks)/usePermissions";
import { useFlag } from "@/app/portal/flags/FlagsProvider";
import { nodeTypeLabels } from "@/app/(components)/organizationTree";
import { childrenLabels } from "@/app/(components)/childrenLabels";
import type { RouteProps } from "@/app/(components)/routeParams";

// `needs` hides an item unless the user holds one of those permissions on this
// node (so a plain member sees no administration); the API still rejects the
// requests if they navigate there anyway.
const isGroup = (type: string | undefined) =>
  type === "GROUP" || type === "MINISTRY";

type MenuItem = {
  label: string;
  path: string;
  Icon: SvgIconComponent;
  needs?: Permission[];
  only?: string;
  // Behind the flag of plans and payments.
  plansFlag?: boolean;
};

const menuItems = (type: string | undefined): MenuItem[] => [
  {
    label: "Resumen",
    path: "",
    Icon: DashboardOutlinedIcon,
    needs: ["members.read"] as Permission[],
  },
  {
    label: nodeTypeLabels[type ?? ""] ?? "Datos",
    path: "/location",
    Icon: ChurchOutlinedIcon,
  },
  {
    label: childrenLabels(type === "CHURCH", isGroup(type)).title,
    path: "/groups",
    Icon: AccountTreeOutlinedIcon,
    needs: ["members.read"] as Permission[],
  },
  {
    label: "Personas",
    path: "/person",
    Icon: PersonOutlinedIcon,
    needs: ["members.read"] as Permission[],
  },
  {
    label: "Eventos y cursos",
    path: "/event",
    Icon: EventOutlinedIcon,
    needs: ["events.read"] as Permission[],
  },
  {
    label: "Cargos y accesos",
    path: "/positions",
    Icon: BadgeOutlinedIcon,
    needs: [
      "members.read",
      "positions.manage",
      "iam.read",
      "iam.manage",
      "invitations.send",
    ] as Permission[],
  },
  { label: "Directorio", path: "/directory", Icon: ContactsOutlinedIcon },
  // Any member can link their own WhatsApp; connecting the church's is inside.
  { label: "WhatsApp", path: "/whatsapp", Icon: WhatsAppIcon },
  // The plan is the church's, so only its node offers it (behind the flag).
  {
    label: "Plan y pagos",
    path: "/billing",
    Icon: PaymentsOutlinedIcon,
    only: "CHURCH",
    plansFlag: true,
  },
];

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
  const plansOn = useFlag("release_plans_and_payments");

  const items = [
    { label: "Mi espacio", href: "/portal/me", Icon: HomeOutlinedIcon },
    ...menuItems(node?.type)
      .filter((item) => !item.needs || item.needs.some(can))
      .filter((item) => !item.only || item.only === node?.type)
      .filter((item) => !item.plansFlag || plansOn)
      .map(({ label, path, Icon }) => ({
        label,
        href: `/portal/${nodeId}${path}`,
        Icon,
      })),
  ];

  return (
    <MenuDrawer nodeId={nodeId} listDrawer={<PortalMenu items={items} />}>
      {children}
    </MenuDrawer>
  );
}
