import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { extname } from "node:path";
import { Readable } from "node:stream";
import { audioTypes } from "./scanner.js";

export interface ByteRange {
	start: number;
	end: number;
}

/** Parses a single HTTP byte range, including suffix and open-ended ranges. */
export function parseRange(header: string, size: number): ByteRange | undefined {
	const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
	if (!match || size <= 0 || (!match[1] && !match[2])) return undefined;
	const first = match[1] ? Number(match[1]) : null;
	const last = match[2] ? Number(match[2]) : null;
	if ((first !== null && !Number.isSafeInteger(first)) || (last !== null && !Number.isSafeInteger(last)))
		return undefined;
	if (first === null) {
		if (last === null || last === 0) return undefined;
		return { start: Math.max(0, size - last), end: size - 1 };
	}
	const end = Math.min(last ?? size - 1, size - 1);
	return first <= end ? { start: first, end } : undefined;
}

/** Streams an approved local file. Range responses allow seeking without loading the whole track. */
export async function serveAudio(request: Request, paths: ReadonlyMap<string, string>): Promise<Response> {
	const url = new URL(request.url);
	const path = url.hostname === "track" ? paths.get(url.pathname.slice(1)) : undefined;
	if (!path) return new Response(null, { status: 404 });
	if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405 });
	try {
		const info = await stat(path);
		if (!info.isFile()) return new Response(null, { status: 404 });
		const headers = new Headers({
			"Content-Type": audioTypes[extname(path).toLowerCase()] ?? "application/octet-stream",
			"Accept-Ranges": "bytes",
			"Cache-Control": "no-store",
		});
		const header = request.headers.get("range");
		const range = header ? parseRange(header, info.size) : undefined;
		if (header && !range) {
			headers.set("Content-Range", `bytes */${info.size}`);
			return new Response(null, { status: 416, headers });
		}
		if (range) headers.set("Content-Range", `bytes ${range.start}-${range.end}/${info.size}`);
		headers.set("Content-Length", String(range ? range.end - range.start + 1 : info.size));
		const body =
			request.method === "HEAD" || info.size === 0
				? null
				: (Readable.toWeb(createReadStream(path, range)) as ReadableStream<Uint8Array>);
		return new Response(body, { status: range ? 206 : 200, headers });
	} catch {
		return new Response(null, { status: 404 });
	}
}
