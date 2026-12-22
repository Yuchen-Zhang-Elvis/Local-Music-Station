const DAY_MINUTES = 24 * 60;

function wrapMinutes(minutes: number): number {
	return ((minutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
}

/** Converts a position relative to the dial center into a 24-hour time. */
export function minutesFromPoint(dx: number, dy: number): number | null {
	if (Math.hypot(dx, dy) < 6) return null;

	const angle = Math.atan2(dx, -dy);

	return wrapMinutes(Math.round((angle / (2 * Math.PI)) * DAY_MINUTES));
}

/** Tracks virtual time independently of the system clock. */
export class ThemeClock {
	private anchor: { time: number; tick: number } | null = null;

	public open(local: Date, tick: number): void {
		this.anchor = { time: local.getTime(), tick };
	}

	public close(): void {
		this.anchor = null;
	}

	public read(local: Date, tick: number): Date {
		return this.anchor ? new Date(this.anchor.time + tick - this.anchor.tick) : local;
	}

	public seek(minutes: number, tick: number): void {
		if (!this.anchor) return;

		const date = new Date(this.anchor.time + tick - this.anchor.tick);

		date.setHours(0, wrapMinutes(minutes), 0, 0);

		this.anchor = { time: date.getTime(), tick };
	}
}

function required<T extends Element>(id: string): T {
	const node = document.querySelector<T>(`#${id}`);

	if (!node) throw new Error(`Missing element: ${id}`);

	return node;
}

/** Connects the preview clock to the existing theme update function. */
export function bindThemeClock(applyTheme: (time: Date) => void): () => void {
	const toggle = required<HTMLButtonElement>("theme-clock-toggle");
	const popup = required<HTMLElement>("theme-clock-popup");
	const close = required<HTMLButtonElement>("theme-clock-close");
	const dial = required<SVGSVGElement>("theme-clock-dial");
	const hand = required<SVGLineElement>("theme-clock-hand");
	const display = required<HTMLElement>("theme-clock-time");

	const clock = new ThemeClock();

	let timer: number | undefined;

	function refresh(): void {
		const time = clock.read(new Date(), performance.now());

		applyTheme(time);

		const minutes = time.getHours() * 60 + time.getMinutes();

		const label = `${String(time.getHours()).padStart(2, "0")}:` + `${String(time.getMinutes()).padStart(2, "0")}`;

		hand.setAttribute("transform", `rotate(${(minutes + time.getSeconds() / 60) / 4} 60 60)`);

		display.textContent = label;

		dial.setAttribute("aria-valuenow", String(minutes));
		dial.setAttribute("aria-valuetext", label);
	}

	function hide(): void {
		window.clearInterval(timer);
		timer = undefined;

		clock.close();

		popup.hidden = true;
		toggle.setAttribute("aria-expanded", "false");

		refresh();
		toggle.focus();
	}

	toggle.addEventListener("click", () => {
		if (!popup.hidden) {
			hide();
			return;
		}

		clock.open(new Date(), performance.now());

		popup.hidden = false;
		toggle.setAttribute("aria-expanded", "true");

		refresh();

		timer = window.setInterval(refresh, 1000);

		dial.focus();
	});

	close.addEventListener("click", hide);

	popup.addEventListener("keydown", (event) => {
		if (event.key === "Escape") hide();
	});

	function seekPointer(event: PointerEvent): void {
		const rect = dial.getBoundingClientRect();

		const minutes = minutesFromPoint(
			event.clientX - rect.left - rect.width / 2,
			event.clientY - rect.top - rect.height / 2,
		);

		if (minutes === null) return;

		clock.seek(minutes, performance.now());
		refresh();
	}

	dial.addEventListener("pointerdown", (event) => {
		if (!event.isPrimary || event.button !== 0) return;

		dial.setPointerCapture(event.pointerId);
		seekPointer(event);
	});

	dial.addEventListener("pointermove", (event) => {
		if (dial.hasPointerCapture(event.pointerId)) {
			seekPointer(event);
		}
	});

	dial.addEventListener("pointerup", (event) => {
		if (dial.hasPointerCapture(event.pointerId)) {
			seekPointer(event);
		}
	});

	dial.addEventListener("keydown", (event) => {
		const delta =
			event.key === "ArrowRight" || event.key === "ArrowUp"
				? 15
				: event.key === "ArrowLeft" || event.key === "ArrowDown"
					? -15
					: 0;

		if (!delta) return;

		event.preventDefault();

		const time = clock.read(new Date(), performance.now());

		clock.seek(time.getHours() * 60 + time.getMinutes() + delta, performance.now());

		refresh();
	});

	return refresh;
}
