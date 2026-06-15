import { Collection } from "https://deno.land/x/mongo@v0.34.0/mod.ts";
import { Game } from "@/backend/interfaces.ts";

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

export const generateUniqueCode = async(gameCollection : Collection<Game>): Promise<string> => {
	for (let i = 0; i < 10; i++) {
	  const code = Math.random().toString(36).substring(2, 8).toUpperCase();
	  const exists = await gameCollection.findOne({ code: code });
	  if (!exists) { return code; }
	}
	throw new Error('Could not generate unique code');
  }