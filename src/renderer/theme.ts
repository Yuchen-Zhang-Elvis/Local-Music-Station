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
 * Keeps the document theme in sync with the local clock.
 */
export function startTheme(): void {
    function update(): void {
        const theme = getTheme(new Date());

        if (document.documentElement.dataset.theme !== theme) {
            document.documentElement.dataset.theme = theme;
        }
    }

    update();
    window.setInterval(update, 15000);
    window.addEventListener("focus", update);
}