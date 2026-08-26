import { Dropdown } from "#/components/Dropdown";
import { meQuery, useLogout } from "#/lib/queries/auth";
import { useSideBar } from "#/lib/queries/providers/sidebar-provider";
import { Settings01Icon } from "@animateicons/react/huge";
import type { AppUserType } from "@repo/contracts";
import { cn, Logo } from "@repo/ui";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  Link,
  useNavigate,
  useRouter,
  type LinkProps,
  type RegisteredRouter,
} from "@tanstack/react-router";
import { HomeIcon, LogOut, Settings, Users } from "lucide-react";
import type { ComponentType } from "react";

type SidebarElement = {
  label: string;
  to: NonNullable<LinkProps<RegisteredRouter>["to"]>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  icon?: ComponentType<any>;
};

const overviewLink: SidebarElement = {
  label: "Panoramica",
  to: "/",
  icon: HomeIcon,
};

const sidebarLinksByType: Record<AppUserType, Array<SidebarElement>> = {
  consulee: [
    overviewLink,
    {
      label: "Clienti",
      to: "/clients",
      icon: Users,
    },
  ],
  client: [overviewLink],
};

export const Sidebar = () => {
  const { isCollapsed } = useSideBar();
  const { data: me } = useSuspenseQuery(meQuery());

  const links = sidebarLinksByType[me.type];

  return (
    <aside
      className={cn(
        `flex flex-col border-r border-border bg-background-secondary transition-[width] duration-200 overflow-hidden ${isCollapsed ? "w-14" : "w-64"}`,
      )}
    >
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-border",
          isCollapsed ? "justify-center px-2" : "px-5",
        )}
      >
        <Link to={"/"}>
          <Logo variant="dark" showText={!isCollapsed} />
        </Link>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 pt-4 gap-1 flex flex-col">
        {links.map((link) => (
          <SidebarItem
            key={link.to}
            label={link.label}
            to={link.to}
            icon={link.icon}
          />
        ))}
      </nav>
      <div className="flex flex-row items-center gap-2 border-t border-border p-3 justify-end">
        <SettingsMenu />
      </div>
    </aside>
  );
};

const SettingsMenu = () => {
  const navigate = useNavigate();
  const { mutate: signOut, isPending } = useLogout();

  return (
    <Dropdown.Root>
      <Dropdown.Trigger asChild>
        <button
          type="button"
          aria-label="Impostazioni"
          disabled={isPending}
          className={cn(
            "grid size-8 cursor-pointer place-items-center rounded-md text-foreground",
            "outline-ring transition-colors duration-100 hover:bg-muted",
            "focus-visible:outline-2 focus-visible:outline-offset-2",
            "data-[state=open]:bg-muted",
          )}
        >
          <Settings01Icon className="size-5" />
        </button>
      </Dropdown.Trigger>

      <Dropdown.Popover align="end" side="top">
        <Dropdown.Menu>
          <Dropdown.SectionHeader>Impostazioni</Dropdown.SectionHeader>
          <Dropdown.Item
            icon={<Settings />}
            label="Preferenze"
            onSelect={() => navigate({ to: "/" })}
          />
          <Dropdown.Separator />
          <Dropdown.Item
            icon={<LogOut />}
            label="Esci"
            onSelect={() => signOut()}
          />
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown.Root>
  );
};

type SidebarItemProps = SidebarElement & {};
const SidebarItem = ({ label, to, icon }: SidebarItemProps) => {
  const { matchRoute } = useRouter();
  const isActive = matchRoute(to!);
  const { isCollapsed } = useSideBar();

  const IconComponent = icon ? icon : null;

  return (
    <Link
      activeProps={{ className: "border-primary bg-primary/8 text-primary" }}
      to={to}
      className={cn(
        "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
        "border-l-2 border-transparent text-text-secondary hover:bg-surface-2 hover:text-primary",
        isCollapsed && "justify-center px-0",
      )}
    >
      {IconComponent && (
        <IconComponent size={20} weight={isActive ? "fill" : "regular"} />
      )}
      <span
        className={cn(
          "whitespace-nowrap transition-opacity duration-150",
          isCollapsed
            ? "w-0 overflow-hidden opacity-0"
            : "opacity-100 delay-150",
        )}
      >
        {label}
      </span>
    </Link>
  );
};
