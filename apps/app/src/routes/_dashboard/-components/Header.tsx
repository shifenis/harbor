import { Dropdown } from "#/components/Dropdown";
import { ImageProfile } from "#/components/ImageProfile";
import { ThemeSwitcher } from "#/components/ThemeSwitcher";
import { useCurrentSectionTitle } from "#/hooks";
import { useLogout } from "#/lib/queries/auth";
import { useSideBar } from "#/lib/queries/providers/sidebar-provider";
import { Button, Expand } from "@repo/ui";
import { useNavigate } from "@tanstack/react-router";
import { HamburgerIcon, LogOut, Settings } from "lucide-react";

export const Header = () => {
	const { toggle, isCollapsed } = useSideBar();
	const sectionTitle = useCurrentSectionTitle();

	return (
		<header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-background-secondary px-6">
			<div className="flex items-center gap-3">
				<Button
					color="ghost"
					className="grid size-9 place-items-center rounded-btn text-text-secondary transition-colors hover:bg-surface-2 hover:text-text-primary lg:hidden"
					aria-label="Apri menu laterale"
					onClick={toggle}
				>
					<HamburgerIcon />
				</Button>
				<Button
					color="ghost"
					className="hidden lg:grid size-9 place-items-center rounded-btn text-text-secondary transition-colors hover:bg-surface-2 hover:text-text-primary"
					aria-label="Comprimi sidebar"
					onClick={toggle}
				>
					<Expand className={isCollapsed ? "" : "rotate-180"} />
				</Button>
				<h1 className="text-[24px] font-semibold tracking-[-0.01em] text-text-primary">
					{sectionTitle}
				</h1>
			</div>
			<div className="flex items-center gap-2">
				<ThemeSwitcher />

				<button
					className="grid size-9 place-items-center rounded-btn text-text-secondary transition-colors hover:bg-surface-2 hover:text-text-primary"
					aria-label="Notifiche"
				>
					<svg
						xmlns="http://www.w3.org/2000/svg"
						width="18"
						height="18"
						fill="currentColor"
						viewBox="0 0 256 256"
					>
						<path d="M221.8,175.94C216.25,166.38,208,139.33,208,104a80,80,0,1,0-160,0c0,35.34-8.26,62.38-13.81,71.94A16,16,0,0,0,48,200H88.81a40,40,0,0,0,78.38,0H208a16,16,0,0,0,13.8-24.06ZM128,216a24,24,0,0,1-22.62-16h45.24A24,24,0,0,1,128,216ZM48,184c7.7-13.24,16-43.92,16-80a64,64,0,1,1,128,0c0,36.05,8.28,66.73,16,80Z"></path>
					</svg>
				</button>
				<SettingsMenu />
			</div>
		</header>
	);
};

const SettingsMenu = () => {
	const navigate = useNavigate();
	const { mutate: signOut, isPending } = useLogout();

	return (
		<Dropdown.Root>
			<Dropdown.Trigger asChild>
				<button className="cursor-pointer rounded-full focus-visible:outline-none">
					<ImageProfile />
				</button>
			</Dropdown.Trigger>

			<Dropdown.Popover align="end" side="top">
				<Dropdown.Menu>
					<Dropdown.SectionHeader>Impostazioni</Dropdown.SectionHeader>
					<Dropdown.Item
						icon={<Settings />}
						label="Preferenze"
						onSelect={() => navigate({ to: "/profile" })}
					/>
					<Dropdown.Separator />
					<Dropdown.Item icon={<LogOut />} label="Esci" onSelect={() => signOut()} />
				</Dropdown.Menu>
			</Dropdown.Popover>
		</Dropdown.Root>
	);
};
