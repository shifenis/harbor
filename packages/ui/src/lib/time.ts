// export const TimeFormatter = new Intl.DateTimeFormat("en-US", {
// 	year: "numeric",
// 	month: "short",
// 	day: "numeric",
// 	hour: "numeric",
// 	minute: "numeric",
// 	second: "numeric",
// 	hour12: false
// });

type FormatterOptions = {
	hour12?: boolean;
	showHour?: boolean;
	showMinute?: boolean;
	showSecond?: boolean;
};
export const createTimeFormatter = ({
	hour12,
	showHour,
	showMinute,
	showSecond
}: FormatterOptions) =>
	new Intl.DateTimeFormat("en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
		hour12: hour12,
		hour: showHour ? "numeric" : undefined,
		minute: showMinute ? "numeric" : undefined,
		second: showSecond ? "numeric" : undefined
	});
