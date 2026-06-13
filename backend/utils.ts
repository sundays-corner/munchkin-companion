import { Collection } from "https://deno.land/x/mongo@v0.34.0/mod.ts";
import { Game } from "@/backend/interfaces.ts";

export const generateUniqueCode = async(gameCollection : Collection<Game>): Promise<string> => {
	for (let i = 0; i < 10; i++) {
	  const code = Math.random().toString(36).substring(2, 8).toUpperCase();
	  const exists = await gameCollection.findOne({ code: code });
	  if (!exists) { return code; }
	}
	throw new Error('Could not generate unique code');
  }