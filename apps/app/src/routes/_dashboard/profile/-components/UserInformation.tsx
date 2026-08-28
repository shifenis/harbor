import { ImageProfile } from "#/components/ImageProfile";
import { meQuery, useUpdateAvatar } from "#/lib/queries/auth";
import { getOrganizationsQuery } from "#/lib/queries/organizations";
import { Chip, Spinner } from "@repo/ui";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useRef } from "react";

const ClientCard = () => {
	const { data: organizations, isLoading } = useQuery(getOrganizationsQuery());
	if (isLoading) return <Spinner />;

	return (
		<div className="flex flex-col border border-primary bg-primary/10 rounded-lg px-4 py-2 gap-1.5">
			<span className="text-foreground-secondary">Clienti assegnati</span>
			<span className="text-3xl font-semibold text-center text-foreground">{organizations?.length}</span>
		</div>
	);
};

export const UserInformationCard = () => {
	const { data: session } = useSuspenseQuery(meQuery());
	const fileInputRef = useRef<HTMLInputElement | null>(null);

	const updateAvatar = useUpdateAvatar();
	const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		event.target.value = ""; // allow re-selecting the same file
		if (!file) return;
		updateAvatar.mutate(file);
	};

	if (!session) return;

	return (
		<>
			<div className="flex flex-col gap-6 items-start p-4 border rounded-lg border-border bg-background-muted">
        <h2 className="text-xl font-semibold">Le tue informazioni</h2>
				<Chip color="primary">{session.type === "consulee" ? "Profilo interno" : "Cliente"}</Chip>
				<div className="flex flex-row gap-4 items-center">
					<ImageProfile onImageClicked={() => fileInputRef.current?.click()} />
					<input
						type="file"
						accept="image/*"
						className="hidden"
						ref={fileInputRef}
						onChange={handleFileChange}
						disabled={updateAvatar.isPending}
					/>

					<div className="flex flex-col">
						<h2 className="text-lg font-bold tracking-tight sm:text-2xl capitalize">
							{session.name}
						</h2>
						<span className="text-base text-muted-foreground">{session.email}</span>
					</div>
				</div>
        <ClientCard />
				{updateAvatar.isError && (
					<div className="rounded-md bg-red-50 p-4 text-sm text-red-800">
						{updateAvatar.error instanceof Error
							? updateAvatar.error.message
							: "Caricamento immagine fallito"}
					</div>
				)}
			</div>
		</>
	);
};
