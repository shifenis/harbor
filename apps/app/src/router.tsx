import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import type { StaticDataRouteOption } from "@tanstack/router-core";
import { routeTree } from "./routeTree.gen";

import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { getContext } from "./integrations/tanstack-query/root-provider";

// `StaticDataRouteOption` è dichiarata in `@tanstack/router-core` e solo
// ri-esportata da `@tanstack/react-router`: l'augmentation va fatta sul modulo
// che la dichiara, altrimenti i campi non vengono uniti.
// Dichiarandoli qui, ogni route può usare `staticData` tipizzato senza
// annotare i singoli file con `satisfies`.
declare module "@tanstack/router-core" {
	interface StaticDataRouteOption {
		/** Titolo human-readable della sezione, ereditato dalle route figlie che non lo definiscono. */
		sectionTitle?: string;
	}
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof getRouter>;
	}
}

/** Metadata dichiarati dalle route tramite `staticData`. */
export type AppRouteStaticData = StaticDataRouteOption;

export function getRouter() {
	const context = getContext();

	const router = createTanStackRouter({
		routeTree,
		context,
		scrollRestoration: true,
		defaultPreload: "intent",
		defaultPreloadStaleTime: 0
	});

	setupRouterSsrQueryIntegration({ router, queryClient: context.queryClient });
	return router;
}
