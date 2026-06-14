import { generateUniqueCode } from "@/backend/utils.ts";
import { Game, Player } from "@/backend/interfaces.ts";
import { State } from "@/utils.ts";
import { Context } from "fresh";
import { App } from "fresh";

export const searchGameByCode = async (ctx : Context<State>) => {
	if (!ctx.url.search) { return Response.json({ error: "Missing mandatory parameter: code" }, { status: 400 }); }
      
	//Validate code parameter
	const params = new URLSearchParams(ctx.url.search);
    const code = params.get("code");
	if (code == null) { return Response.json({ error: "Missing mandatory parameter: code" }, { status: 400 }); }
	else if (code.length != 6) { return Response.json({ error: "Invalid code" }, { status: 400 }); }

	//retrieve from server
	const games = ctx.state.db.collection<Game>("games");
	const game = await games.findOne({ code: code });
	if (game == null ) { return Response.json({ error: `Game with code ${code} not found!` }, { status: 404 }); }
	const player = game.players.find((p : Player) => {if (p.usersessionid == ctx.state.session ) return p});
	const alreadylogged = player != undefined || game.host_session_id == ctx.state.session;
	
	//write response: full game is returned only if you are inside it
	return Response.json({code: code, alreadylogged: alreadylogged, game: alreadylogged ? game : null});
}

const createGame = async (ctx: Context<State>) => {
	const body = await ctx.req.json();
	if (body == null) {return Response.json({ error: "Missing request body" }, { status: 400 }); }
	
	const games = ctx.state.db.collection<Game>("games");
	const gamecode = await generateUniqueCode(games);
	
	const gameStruct : Game = {
		code: gamecode,
		host_only: body.onlyhost,
		host_session_id: ctx.state.session,
		created_at: new Date(),
		players: []
	};
	if (!body.onlyhost) {
		gameStruct.players.push({
			usersessionid: ctx.state.session,
			name: body.name,
			sex: body.sex,
			avatar_url: body.imgurl,
			level: 1,
			classes: [],
			races: [],
			equipaggiamento: 0,
			updated_at: new Date()
		});
	}
	const game = await games.insertOne(gameStruct);
	if(!game) { return Response.json({ error: "Impossible to create the game" }, { status: 500 }); }

	return Response.json({code : gamecode});
}

const deleteGame = async (ctx: Context<State>) => {
	if (!ctx.url.search) { return Response.json({ error: "Missing mandatory parameter: code" }, { status: 400 }); }
	
	//Validate code parameter
	const params = new URLSearchParams(ctx.url.search);
    const code = params.get("code");
	if (code == null) { return Response.json({ error: "Missing mandatory parameter: code" }, { status: 400 }); }
	else if (code.length != 6) { return Response.json({ error: "Invalid code" }, { status: 400 }); }
	
	//retrieve from server
	const games = ctx.state.db.collection<Game>("games");
	const deleteCount = await games.deleteOne({ code: code }); //TODO: check if you are the session owner
	if (deleteCount == 0) { return Response.json({ error: "Not found" }, { status: 404 }); }
	
	return Response.json({message : "delete successfully"}, {status: 201});
}

const AddPlayer = async (ctx: Context<State>) => {
	const body = await ctx.req.json();
	if (body == null) { return Response.json({ error: "Missing request body" }, { status: 400 }); }
	
	const code = body.code;
	if (code == null) { return Response.json({ error: "Missing game code inside body" }, { status: 400 }); }
	
	const games = ctx.state.db.collection<Game>("games");
    const game = await games.findOne({ code: code });
	if (game == undefined) { return Response.json({ error: "Game not found" }, { status: 404 }); }
	
	const player = game.players.find((p : Player) => {if (p.usersessionid == ctx.state.session ) return p});
	if (player != undefined) { return Response.json({ error: "Impossible to add player already in the game" }, { status: 400 }); }

	const addplayer : Player =  {
		usersessionid: ctx.state.session,
		name: body.player.name,
		sex: body.player.sex,
		avatar_url: body.player.imgurl,
		level: 1,
		classes: [],
		races: [],
		equipaggiamento: 0,
		updated_at: new Date()
	};
	const upsertreq = await games.updateOne({ code: code }, { $set : {players : [... game.players, addplayer]} });
	if (upsertreq.modifiedCount == 0) { return Response.json({ error: "Impossible to add player to the game" }, { status: 500 }); }

	return Response.json({code : code}, { status: 201});
}

//TODO:implement
const updatePlayer = (_ctx: Context<State>) => {
	return new Response();
}

export const pushEndpoints = (app : App<State>) => {
	app.get("/api/games", searchGameByCode);
	app.post("/api/games", createGame);
	app.delete("/api/games", deleteGame);
	app.post("/api/updateplayer", updatePlayer);
	app.post("/api/addplayer", AddPlayer);
}