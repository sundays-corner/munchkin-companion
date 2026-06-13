import { define } from "@/utils.ts";
import { Game } from "@/backend/interfaces.ts";
import { ObjectId } from "https://deno.land/x/mongo@v0.34.0/deps.ts";

export const handler = define.handlers({
  async GET(ctx) {
    const games = ctx.state.db.collection<Game>("games");
	const oid = new ObjectId(ctx.params.id)
	const game = await games.findOne({ code: oid});
    if (!game) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }
    return Response.json(game);
  },

  async DELETE(ctx) {
	const games = ctx.state.db.collection<Game>("games");
	const oid = new ObjectId(ctx.params.id)
    const deleteCount = await games.deleteOne({ _id: oid });
	if (deleteCount == 0) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }
    return Response.json(null, {status: 201});
  },
});