import { bindThemeClock } from "./theme-clock.js";

export type Theme = "morning" | "afternoon" | "sunset" | "night";

/**
 * Returns the theme for the computer's local time.
 *
 * @param time the current local time
 * @returns the corresponding theme
 */
export function getTheme(time: Date): Theme {
	const hour = time.getHours();

	if (hour >= 6 && hour < 12) return "morning";
	if (hour >= 12 && hour < 17) return "afternoon";
	if (hour >= 17 && hour < 21) return "sunset";

	return "night";
}

/**
 * Calculates the progress of the daytime background transition.
 *
 * @param time the current local time
 * @returns transition percentage, or null outside daytime
 */
export function getBackgroundProgress(time: Date): number | null {
	const seconds = time.getHours() * 3600 + time.getMinutes() * 60 + time.getSeconds() + time.getMilliseconds() / 1000;

	const morning = 6 * 3600;
	const noon = 12 * 3600;
	const sunset = 17 * 3600;

	if (seconds >= morning && seconds < noon) {
		return ((seconds - morning) / (noon - morning)) * 100;
	}

	if (seconds >= noon && seconds < sunset) {
		return ((seconds - noon) / (sunset - noon)) * 100;
	}

	return null;
}

/**
 * Keeps the document theme and background in sync
 * with either local time or the experimental theme clock.
 */
export function startTheme(): void {
	function applyTheme(now: Date): void {
		const root = document.documentElement;
		const theme = getTheme(now);
		const progress = getBackgroundProgress(now);

		if (root.dataset.theme !== theme) {
			root.dataset.theme = theme;
		}

		if (progress === null) {
			root.style.removeProperty("--daylight-progress");
		} else {
			root.style.setProperty("--daylight-progress", `${progress}%`);
		}
	}

	const update = bindThemeClock(applyTheme);

	update();

	window.setInterval(update, 15000);
	window.addEventListener("focus", update);
}
