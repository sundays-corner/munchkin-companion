import { Collection } from "https://deno.land/x/mongo@v0.34.0/mod.ts";
import { Game } from "@/backend/Interfaces.ts";

// Fixed address the app is reachable at, for a hosted deployment. When this is
// set the QR code must use it: the LAN address below would be the server's own
// private address, which nobody scanning the code can reach.
export const publicOrigin = (): string | null => {
	const origin = Deno.env.get("PUBLIC_ORIGIN")?.trim();
	if (!origin) return null;
	return origin.replace(/\/+$/, ""); // no trailing slash; the QR appends its own path
};

// Best-effort detection of the machine's LAN IPv4 address, so the QR code can
// point other devices at this host instead of localhost.
export const getLanIp = (): string | null => {
	try {
		const candidates = Deno.networkInterfaces()
			.filter((i) => i.family === "IPv4" && !i.address.startsWith("127."));
		// Prefer typical private ranges (192.168.x, 10.x, 172.16-31.x)
		const isPrivate = (a: string) =>
			a.startsWith("192.168.") || a.startsWith("10.") ||
			/^172\.(1[6-9]|2\d|3[01])\./.test(a);
		const preferred = candidates.find((i) => isPrivate(i.address));
		return (preferred ?? candidates[0])?.address ?? null;
	} catch {
		return null;
	}
};

const CODE_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const CODE_LENGTH = 6;

// Math.random() is not cryptographically secure: V8's generator state can be
// recovered from a few observed outputs, which would let anyone who has seen a
// couple of game codes derive others without guessing. Joining and reclaiming a
// player only need the code, so it has to be unpredictable.
export const randomCode = (length : number = CODE_LENGTH): string => {
	const out : string[] = [];
	const bytes = new Uint8Array(length * 2);
	// 256 is not a multiple of 36, so discard the tail that would bias the result
	const limit = 256 - (256 % CODE_ALPHABET.length);
	while (out.length < length) {
		crypto.getRandomValues(bytes);
		for (const b of bytes) {
			if (out.length === length) break;
			if (b >= limit) continue;
			out.push(CODE_ALPHABET[b % CODE_ALPHABET.length]);
		}
	}
	return out.join("");
};

export const generateUniqueCode = async(gameCollection : Collection<Game>): Promise<string> => {
	for (let i = 0; i < 10; i++) {
	  const code = randomCode();
	  const exists = await gameCollection.findOne({ code: code });
	  if (!exists) { return code; }
	}
	throw new Error('Could not generate unique code');
  }