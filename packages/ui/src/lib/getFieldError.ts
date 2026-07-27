import { getTranslatedErrorMessage } from "./getTranslatedMessage";

export function getFieldError(errors: unknown[]): string | undefined {
	if (!errors.length) return undefined;

	return errors.map(getTranslatedErrorMessage).filter(Boolean).join(", ");
}
