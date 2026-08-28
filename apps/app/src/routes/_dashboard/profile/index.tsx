import { meQuery } from "#/lib/queries/auth";
import { getMe } from "#/server/session";
import { TriangleAlertIcon } from "@animateicons/react/lucide";
import { Button } from "@repo/ui";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { UserInformationCard } from "./-components/UserInformation";

export const Route = createFileRoute("/_dashboard/profile/")({
	component: ProfileComponent,
	staticData: {
		sectionTitle: "Profilo"
	},
	beforeLoad: async () => {
		const session = await getMe();
		return { session };
	}
});

function ProfileComponent() {
	const { data: session } = useSuspenseQuery(meQuery());

	if (!session) return;

	return (
		<div className="h-full flex flex-col gap-8">
			<UserInformationCard />
			{!session.emailVerified && (
				<div className="border border-warning p-4 rounded-lg flex flex-row justify-between items-center text-warning">
					<div className="flex flex-row gap-2 items-center">
						<TriangleAlertIcon />
						<p className="text-base">Email not verified</p>
					</div>
					<Button
            color="warning"
						size="sm"
					>
						Verify Email
					</Button>
				</div>
			)}
			<div className="flex flex-col p-4 gap-4 border border-border rounded-lg bg-background-muted">
        <h2 className="text-xl font-semibold">Critical actions</h2>
      </div>
		</div>
	);
}
