import { describe, test, expect } from "vitest";
import { getTheme } from "../src/renderer/theme.js";

/**
 * Creates a date with the specified local time.
 *
 * @param hour local hour
 * @param minute local minute
 * @returns date used for theme testing
 */
function time(hour: number, minute = 0): Date {
    return new Date(2026, 0, 1, hour, minute);
}

describe("Theme selection", () => {
    test("selects the morning theme from 06:00 to 11:59", () => {
        expect(getTheme(time(6))).toBe("morning");
        expect(getTheme(time(9))).toBe("morning");
        expect(getTheme(time(11, 59))).toBe("morning");
    });

    test("selects the afternoon theme from 12:00 to 16:59", () => {
        expect(getTheme(time(12))).toBe("afternoon");
        expect(getTheme(time(14))).toBe("afternoon");
        expect(getTheme(time(16, 59))).toBe("afternoon");
    });

    test("selects the sunset theme from 17:00 to 20:59", () => {
        expect(getTheme(time(17))).toBe("sunset");
        expect(getTheme(time(19))).toBe("sunset");
        expect(getTheme(time(20, 59))).toBe("sunset");
    });

    test("selects the night theme across midnight", () => {
        expect(getTheme(time(21))).toBe("night");
        expect(getTheme(time(23, 59))).toBe("night");
        expect(getTheme(time(0))).toBe("night");
        expect(getTheme(time(5, 59))).toBe("night");
    });
});