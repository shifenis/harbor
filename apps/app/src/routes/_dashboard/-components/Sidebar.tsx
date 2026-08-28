import { TenantSwitcher } from "#/components/TenantSwitcher";
import { meQuery } from "#/lib/queries/auth";
import { useSideBar } from "#/lib/queries/providers/sidebar-provider";
import { useTenant } from "#/lib/queries/providers/tenant-provider";
import type { AppUserType } from "@repo/contracts";
import { cn, Logo } from "@repo/ui";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, useRouter, type LinkProps, type RegisteredRouter } from "@tanstack/react-router";
import { HomeIcon, Users } from "lucide-react";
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
	icon: HomeIcon
};

const sidebarLinksByType: Record<AppUserType, Array<SidebarElement>> = {
	consulee: [
		overviewLink,
		{
			label: "Clienti",
			to: "/clients",
			icon: Users
		}
	],
	client: [overviewLink]
};

export const Sidebar = () => {
	const { isCollapsed } = useSideBar();
	const { data: me } = useSuspenseQuery(meQuery());
	const { currentTenant } = useTenant();

	const links = sidebarLinksByType[me.type];

	return (
		<aside
			className={cn(
				`flex flex-col border-r border-border bg-background-secondary transition-[width] duration-200 overflow-hidden ${isCollapsed ? "w-14" : "w-64"}`
			)}
		>
			<div
				className={cn(
					"flex h-16 shrink-0 items-center border-b border-border",
					isCollapsed ? "justify-center px-2" : "px-5"
				)}
			>
				<Link to={"/"}>
					<Logo variant="dark" showText={!isCollapsed} />
				</Link>
			</div>
			<nav className="flex-1 space-y-0.5 overflow-y-auto px-2 pt-4 gap-1 flex flex-col">
				{links.map((link) => (
					<SidebarItem key={link.to} label={link.label} to={link.to} icon={link.icon} />
				))}
			</nav>
			{currentTenant && (
				<div
					className={cn(
						"flex min-w-0 shrink-0 border-t border-border p-2",
						isCollapsed ? "justify-center" : ""
					)}
				>
					<TenantSwitcher />
				</div>
			)}
		</aside>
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
				isCollapsed && "justify-center px-0"
			)}
		>
			{IconComponent && <IconComponent size={20} weight={isActive ? "fill" : "regular"} />}
			<span
				className={cn(
					"whitespace-nowrap transition-opacity duration-150",
					isCollapsed ? "w-0 overflow-hidden opacity-0" : "opacity-100 delay-150"
				)}
			>
				{label}
			</span>
		</Link>
	);
};
