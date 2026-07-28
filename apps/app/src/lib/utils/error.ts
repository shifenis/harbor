import type { AppUserType } from "@repo/contracts";

export class ForbiddenError extends Error {
	status = 403;
	missedPermissions: string[];

	constructor(message: string, missedPermissions: string[]) {
		super(message);
		this.name = "ForbiddenError";
		this.missedPermissions = missedPermissions;
	}
}

export function assertSufficientRole(userType: AppUserType, requiredUserType: AppUserType): true {
	const hasRequiredPermission = requiredUserType === userType;

	if (!hasRequiredPermission) {
		throw new ForbiddenError(`Access denied. Missing required permissions: ${requiredUserType}`, [
			requiredUserType
		]);
	}
	return true;
}
