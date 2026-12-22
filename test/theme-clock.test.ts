import { describe, expect, test } from "vitest";
import { minutesFromPoint, ThemeClock } from "../src/renderer/theme-clock.js";

describe("Theme clock", () => {
	test("converts dial positions into a 24-hour time", () => {
		expect(minutesFromPoint(0, -50)).toBe(0);
		expect(minutesFromPoint(50, 0)).toBe(360);
		expect(minutesFromPoint(0, 50)).toBe(720);
		expect(minutesFromPoint(-50, 0)).toBe(1080);
	});

	test("ignores positions near the dial center", () => {
		expect(minutesFromPoint(0, 0)).toBeNull();
		expect(minutesFromPoint(1, 1)).toBeNull();
	});

	test("initializes the virtual clock from local time", () => {
		const clock = new ThemeClock();
		const local = new Date(2026, 0, 1, 13, 0);

		clock.open(local, 100);

		expect(clock.read(local, 100)).toEqual(local);
	});

	test("continues advancing after manually seeking", () => {
		const clock = new ThemeClock();
		const local = new Date(2026, 0, 1, 13, 0);

		clock.open(local, 100);
		clock.seek(16 * 60 + 59, 200);

		const result = clock.read(local, 60200);

		expect(result.getHours()).toBe(17);
		expect(result.getMinutes()).toBe(0);
	});

	test("continues advancing across midnight", () => {
		const clock = new ThemeClock();
		const local = new Date(2026, 0, 1, 13, 0);

		clock.open(local, 0);
		clock.seek(23 * 60 + 59, 0);

		const result = clock.read(local, 60000);

		expect(result.getHours()).toBe(0);
		expect(result.getMinutes()).toBe(0);
		expect(result.getDate()).toBe(2);
	});

	test("returns to local time when the preview closes", () => {
		const clock = new ThemeClock();
		const local = new Date(2026, 0, 1, 13, 0);

		clock.open(local, 0);
		clock.seek(9 * 60, 0);
		clock.close();

		expect(clock.read(local, 1000)).toEqual(local);
	});
});
