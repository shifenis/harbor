import { useSideBar } from "#/lib/queries/providers/sidebar-provider";
import { Settings01Icon } from "@animateicons/react/huge";
import { Button, cn, Logo } from "@repo/ui";
import { Link, useRouter, type LinkProps, type RegisteredRouter } from "@tanstack/react-router";
import { Users } from "lucide-react";
import type { ComponentType } from "react";

type SidebarElement = {
	label: string;
	to: NonNullable<LinkProps<RegisteredRouter>["to"]>;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	icon?: ComponentType<any>;
};

export const Sidebar = () => {
	const { isCollapsed } = useSideBar();

	const consuleeLinks: Array<SidebarElement> = [
		{
			label: "Panoramica",
			to: "/",
			icon: Settings01Icon
		},
		{
			label: "Clienti",
			to: "/clients",
			icon: Users
		}
	];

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
				{consuleeLinks.map((link) => (
					<SidebarItem key={link.to} label={link.label} to={link.to} icon={link.icon} />
				))}
			</nav>
			<div className="flex flex-row items-center gap-2 border-t border-border p-3 justify-end">
				<Button color="ghost" aria-label="Impostazioni">
					<Settings01Icon className="text-foreground size-8" />
				</Button>
			</div>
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
					isCollapsed
						? "w-0 overflow-hidden opacity-0"
						: "opacity-100 delay-150"
				)}
			>
				{label}
			</span>
		</Link>
	);
};
