import { cn } from "@repo/ui";
import { Check, ChevronRight, MoreVertical } from "lucide-react";
import { DropdownMenu as RadixMenu } from "radix-ui";
import type { ComponentPropsWithoutRef, ComponentType, ReactNode } from "react";

/* -------------------------------------------------------------------------- */
/*  Popover (surface)                                                          */
/* -------------------------------------------------------------------------- */

type PopoverProps = ComponentPropsWithoutRef<typeof RadixMenu.Content>;

/**
 * Contenitore fluttuante del menu. Rende Portal + Content di Radix con la
 * superficie stilizzata (bordo, ombra, animazioni di entrata/uscita).
 */
const DropdownPopover = ({ className, sideOffset = 6, align = "end", ...props }: PopoverProps) => {
	return (
		<RadixMenu.Portal>
			<RadixMenu.Content
				sideOffset={sideOffset}
				align={align}
				className={cn(
					"z-50 min-w-62 origin-(--radix-dropdown-menu-content-transform-origin)",
					"overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-lg",
					"outline-hidden select-none",
					"data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
					"data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
					"data-[side=bottom]:slide-in-from-top-1 data-[side=top]:slide-in-from-bottom-1",
					"data-[side=left]:slide-in-from-right-1 data-[side=right]:slide-in-from-left-1",
					className
				)}
				{...props}
			/>
		</RadixMenu.Portal>
	);
};

/* -------------------------------------------------------------------------- */
/*  Menu (lista scrollabile)                                                   */
/* -------------------------------------------------------------------------- */

type MenuProps = ComponentPropsWithoutRef<"div">;

/** Wrapper opzionale per raggruppare le voci con spaziatura verticale. */
const DropdownMenu = ({ className, ...props }: MenuProps) => {
	return <div className={cn("flex flex-col gap-0.5", className)} {...props} />;
};

/* -------------------------------------------------------------------------- */
/*  Section + SectionHeader                                                    */
/* -------------------------------------------------------------------------- */

type SectionProps = ComponentPropsWithoutRef<typeof RadixMenu.Group>;

const DropdownSection = ({ className, ...props }: SectionProps) => {
	return <RadixMenu.Group className={cn("flex flex-col gap-0.5", className)} {...props} />;
};

type SectionHeaderProps = ComponentPropsWithoutRef<typeof RadixMenu.Label>;

const DropdownSectionHeader = ({ className, ...props }: SectionHeaderProps) => {
	return (
		<RadixMenu.Label
			className={cn(
				"px-2.5 py-1.5 text-2sm font-semibold text-foreground-muted select-none",
				className
			)}
			{...props}
		/>
	);
};

/* -------------------------------------------------------------------------- */
/*  Selection indicators                                                       */
/* -------------------------------------------------------------------------- */

type SelectionIndicator = "checkmark" | "checkbox" | "radio" | "toggle" | "none";

/**
 * Indicatore di selezione mostrato a sinistra (o destra) della voce.
 * Lo stato "checked" è pilotato da Radix via `data-state` sull'elemento voce
 * (che ha la classe `group`), quindi qui leggiamo `group-data-[state=checked]`.
 */
const IndicatorVisual = ({
	variant,
	className
}: {
	variant: Exclude<SelectionIndicator, "none">;
	className?: string;
}) => {
	if (variant === "checkmark") {
		return (
			<Check
				aria-hidden="true"
				className={cn(
					"size-4 shrink-0 text-primary opacity-0 transition-opacity",
					"group-data-[state=checked]:opacity-100",
					className
				)}
			/>
		);
	}

	if (variant === "checkbox") {
		return (
			<span
				aria-hidden="true"
				className={cn(
					"grid size-4 shrink-0 place-items-center rounded-md border border-strong bg-input transition-colors",
					"group-data-[state=checked]:border-primary group-data-[state=checked]:bg-primary",
					className
				)}
			>
				<Check className="size-3 text-primary-foreground opacity-0 group-data-[state=checked]:opacity-100" />
			</span>
		);
	}

	if (variant === "radio") {
		return (
			<span
				aria-hidden="true"
				className={cn(
					"grid size-4 shrink-0 place-items-center rounded-full border border-strong bg-input transition-colors",
					"group-data-[state=checked]:border-primary",
					className
				)}
			>
				<span className="size-2 rounded-full bg-primary opacity-0 transition-opacity group-data-[state=checked]:opacity-100" />
			</span>
		);
	}

	// toggle
	return (
		<span
			aria-hidden="true"
			className={cn(
				"relative h-4 w-7 shrink-0 rounded-full bg-strong transition-colors",
				"group-data-[state=checked]:bg-primary",
				className
			)}
		>
			<span className="absolute top-0.5 left-0.5 size-3 rounded-full bg-white transition-transform group-data-[state=checked]:translate-x-3" />
		</span>
	);
};

/* -------------------------------------------------------------------------- */
/*  Avatar minimale (nessun componente Avatar nel progetto)                    */
/* -------------------------------------------------------------------------- */

const ItemAvatar = ({ src, alt }: { src: string; alt?: string }) => {
	const initial = (alt?.trim()?.[0] ?? "?").toUpperCase();
	return (
		<span className="mr-2 grid size-5 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-[10px] font-semibold text-foreground-secondary">
			{src ? (
				<img src={src} alt={alt ?? ""} className="size-full object-cover" />
			) : (
				initial
			)}
		</span>
	);
};

/* -------------------------------------------------------------------------- */
/*  Layout interno condiviso della voce                                        */
/* -------------------------------------------------------------------------- */

const itemClasses = cn(
	"group relative flex cursor-pointer items-center rounded-md px-2.5 py-2 text-sm font-semibold text-foreground-secondary",
	"outline-hidden transition-all duration-150 ease-in-out",
	"data-[highlighted]:bg-muted data-[highlighted]:text-foreground",
	"data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
);

type ItemContentProps = {
	label?: string;
	addon?: string;
	icon?: React.ReactNode | ComponentType<{ className?: string }>;
	avatarUrl?: string;
	selectionIndicator?: SelectionIndicator;
	hasSubmenu?: boolean;
	children?: ReactNode;
};

const ItemContent = ({
	label,
	addon,
	icon: Icon,
	avatarUrl,
	selectionIndicator = "none",
	hasSubmenu,
	children
}: ItemContentProps) => {
	const showLeadingIndicator = selectionIndicator !== "none" && !avatarUrl && !Icon;
	const showTrailingIndicator = selectionIndicator !== "none" && (!!avatarUrl || !!Icon);

	return (
		<>
			{showLeadingIndicator && (
				<IndicatorVisual variant={selectionIndicator} className="mr-2" />
			)}

			{avatarUrl && <ItemAvatar src={avatarUrl} alt={label} />}

			{Icon && (typeof Icon === "function" ? <Icon className="mr-2 size-4 shrink-0 text-foreground-muted" /> : Icon)}

			<span className="grow truncate">{label ?? children}</span>

			{addon && (
				<span className="ml-3 shrink-0 text-2sm font-medium text-foreground-muted">
					{addon}
				</span>
			)}

			{showTrailingIndicator && (
				<IndicatorVisual variant={selectionIndicator} className="ml-2" />
			)}

			{hasSubmenu && (
				<ChevronRight className="ml-auto size-4 shrink-0 text-foreground-muted" />
			)}
		</>
	);
};

/* -------------------------------------------------------------------------- */
/*  Item                                                                       */
/* -------------------------------------------------------------------------- */

type BaseItemProps = ItemContentProps & { className?: string };

type ActionItemProps = BaseItemProps &
	Omit<ComponentPropsWithoutRef<typeof RadixMenu.Item>, "children"> & {
		selectionIndicator?: "none";
	};

type CheckItemProps = BaseItemProps &
	Omit<ComponentPropsWithoutRef<typeof RadixMenu.CheckboxItem>, "children"> & {
		selectionIndicator: "checkmark" | "checkbox" | "toggle";
	};

type RadioItemProps = BaseItemProps &
	Omit<ComponentPropsWithoutRef<typeof RadixMenu.RadioItem>, "children"> & {
		selectionIndicator: "radio";
	};

type DropdownItemProps = ActionItemProps | CheckItemProps | RadioItemProps;

/**
 * Voce del menu. In base a `selectionIndicator` rende l'elemento Radix corretto:
 * - "none"                      → Item (azione)
 * - "checkmark"|"checkbox"|"toggle" → CheckboxItem
 * - "radio"                     → RadioItem (dentro Dropdown.RadioGroup)
 */
const DropdownItem = (props: DropdownItemProps) => {
	const { label, addon, icon, avatarUrl, selectionIndicator = "none", className, ...rest } = props;

	const content = (
		<ItemContent
			label={label}
			addon={addon}
			icon={icon}
			avatarUrl={avatarUrl}
			selectionIndicator={selectionIndicator}
		>
			{props.children}
		</ItemContent>
	);

	if (selectionIndicator === "radio") {
		return (
			<RadixMenu.RadioItem
				className={cn(itemClasses, className)}
				{...(rest as ComponentPropsWithoutRef<typeof RadixMenu.RadioItem>)}
			>
				{content}
			</RadixMenu.RadioItem>
		);
	}

	if (selectionIndicator !== "none") {
		return (
			<RadixMenu.CheckboxItem
				className={cn(itemClasses, className)}
				{...(rest as ComponentPropsWithoutRef<typeof RadixMenu.CheckboxItem>)}
			>
				{content}
			</RadixMenu.CheckboxItem>
		);
	}

	return (
		<RadixMenu.Item
			className={cn(itemClasses, className)}
			{...(rest as ComponentPropsWithoutRef<typeof RadixMenu.Item>)}
		>
			{content}
		</RadixMenu.Item>
	);
};

/* -------------------------------------------------------------------------- */
/*  Separator                                                                  */
/* -------------------------------------------------------------------------- */

type SeparatorProps = ComponentPropsWithoutRef<typeof RadixMenu.Separator>;

const DropdownSeparator = ({ className, ...props }: SeparatorProps) => {
	return <RadixMenu.Separator className={cn("my-1 h-px bg-border", className)} {...props} />;
};

/* -------------------------------------------------------------------------- */
/*  Submenu                                                                    */
/* -------------------------------------------------------------------------- */

type SubTriggerProps = BaseItemProps &
	Omit<ComponentPropsWithoutRef<typeof RadixMenu.SubTrigger>, "children">;

const DropdownSubTrigger = ({
	label,
	icon,
	avatarUrl,
	className,
	...props
}: SubTriggerProps) => {
	return (
		<RadixMenu.SubTrigger className={cn(itemClasses, "pr-1.5", className)} {...props}>
			<ItemContent label={label} icon={icon} avatarUrl={avatarUrl} hasSubmenu />
		</RadixMenu.SubTrigger>
	);
};

type SubPopoverProps = ComponentPropsWithoutRef<typeof RadixMenu.SubContent>;

const DropdownSubPopover = ({ className, sideOffset = -4, ...props }: SubPopoverProps) => {
	return (
		<RadixMenu.Portal>
			<RadixMenu.SubContent
				sideOffset={sideOffset}
				className={cn(
					"z-50 min-w-52 origin-(--radix-dropdown-menu-content-transform-origin)",
					"overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-lg",
					"outline-hidden select-none",
					"data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
					"data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
					className
				)}
				{...props}
			/>
		</RadixMenu.Portal>
	);
};

/* -------------------------------------------------------------------------- */
/*  DotsButton (trigger a tre punti)                                           */
/* -------------------------------------------------------------------------- */

type DotsButtonProps = ComponentPropsWithoutRef<"button">;

const DropdownDotsButton = ({ className, ...props }: DotsButtonProps) => {
	return (
		<RadixMenu.Trigger asChild>
			<button
				type="button"
				aria-label="Apri menu"
				className={cn(
					"grid size-8 cursor-pointer place-items-center rounded-md text-foreground-muted",
					"outline-ring transition-colors duration-100 hover:text-foreground-secondary",
					"focus-visible:outline-2 focus-visible:outline-offset-2",
					"data-[state=open]:text-foreground-secondary",
					className
				)}
				{...props}
			>
				<MoreVertical className="size-5" />
			</button>
		</RadixMenu.Trigger>
	);
};

/* -------------------------------------------------------------------------- */
/*  API composta (mirror di Untitled UI)                                       */
/* -------------------------------------------------------------------------- */

export const Dropdown = {
	Root: RadixMenu.Root,
	Trigger: RadixMenu.Trigger,
	Popover: DropdownPopover,
	Menu: DropdownMenu,
	Section: DropdownSection,
	SectionHeader: DropdownSectionHeader,
	Item: DropdownItem,
	Separator: DropdownSeparator,
	RadioGroup: RadixMenu.RadioGroup,
	Sub: RadixMenu.Sub,
	SubTrigger: DropdownSubTrigger,
	SubPopover: DropdownSubPopover,
	DotsButton: DropdownDotsButton
};
