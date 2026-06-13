import { define } from "@/utils.ts";
import { Game, Player } from "@/backend/interfaces.ts";
import { Collection, Database } from "https://deno.land/x/mongo@v0.34.0/mod.ts";

export const handler = define.handlers({
  //Create games 
  async POST(ctx) {
	const body = await ctx.req.json();
	console.log(body);
	const games = ctx.state.db.collection<Game>("games");

	let playerstoadd : Player[] = [];
	if (!body.ishost) {
		playerstoadd = [{
			usersessionid: ctx.state.session,
			name: body.name,
			sex: body.sex,
			avatar_url: body.imgurl,
			level: 1,
			classes: [],
			races: [],
			equipaggiamento: 0,
			updated_at: new Date()
		}];
	}

	const MyCode = await generateUniqueCode(games);
	const game = await games.insertOne({
		code: MyCode,
		host_only: body.ishost,
		host_session_id : ctx.state.session,
		created_at: new Date(),
		players: playerstoadd,
	});
	if (!game) {
	  return Response.json({ error: "Not found" }, { status: 404 });
	}

	return Response.json({
		code: MyCode,
		host_only: true,
		host_session_id : ctx.state.session,
		created_at: new Date(),
		players: playerstoadd,
	});
  },
  
  async GET(ctx) {
	return Response.json(null);
  }
});


const generateUniqueCode = async(gameCollection : Collection<Game>): Promise<string> => {
    for (let i = 0; i < 10; i++) {
      const code = Math.random().toString(36).substring(2, 8).toUpperCase();
      const exists = await gameCollection.findOne({ code: code });
      if (!exists) { return code; }
    }
    throw new Error('Could not generate unique code');
  }