import { Settings01Icon as SettingsIcon } from "@animateicons/react/huge";
import { Button, Logo } from "@repo/ui";
import { Link } from "@tanstack/react-router";
export const Sidebar = () => {
	return (
		<aside className="flex flex-col border-r border-border bg-background-muted transition-[width] duration-200 w-64">
			<div className="flex h-16 shrink-0 items-center border-b border-border px-5">
				<Logo variant="dark" />
			</div>
			<nav className="flex-1 space-y-0.5 overflow-y-auto px-2 pt-4">
				<Link className="text-sm text-slate-700 hover:text-slate-900" to={"/team"}>
					Organizzazioni
				</Link>
			</nav>
			<div className="flex flex-row items-center gap-2 border-t border-border p-3 justify-end">
				<Button color="ghost" aria-label="Impostazioni">
					<SettingsIcon className="text-foreground size-8" />
				</Button>
			</div>
		</aside>
	);
};
