import { generateUniqueCode } from "@/backend/utils.ts";
import { Game, Player } from "@/backend/Interfaces.ts";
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
	
	//write response: full game is returned only if you are inside it. Outsiders get
	//a name/avatar-only roster so a device that lost its session can pick itself again.
	const roster = game.players.map((p : Player) => ({
		name: p.name,
		avatar_url: p.avatar_url,
		level: p.level
	}));
	return Response.json({
		code: code,
		alreadylogged: alreadylogged,
		game: alreadylogged ? game : null,
		roster: alreadylogged ? null : roster
	});
}

const createGame = async (ctx: Context<State>) => {
	const body = await ctx.req.json();
	if (body == null) {return Response.json({ error: "Missing request body" }, { status: 400 }); }
	if (!body.onlyhost && !body.name) { return Response.json({ error: "Missing player name" }, { status: 400 }); }

	const games = ctx.state.db.collection<Game>("games");
	const gamecode = await generateUniqueCode(games);
	
	const gameStruct : Game = {
		code: gamecode,
		host_only: body.onlyhost === true,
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
	const game = await games.findOne({ code: code });
	if (game == undefined) { return Response.json({ error: "Not found" }, { status: 404 }); }

	//only the host that created the game may end it
	if (game.host_session_id != ctx.state.session) {
		return Response.json({ error: "Only the host can end this game" }, { status: 403 });
	}

	const deleteCount = await games.deleteOne({ code: code });
	if (deleteCount == 0) { return Response.json({ error: "Not found" }, { status: 404 }); }

	return Response.json({message : "delete successfully"});
}

const AddPlayer = async (ctx: Context<State>) => {
	const body = await ctx.req.json();
	if (body == null) { return Response.json({ error: "Missing request body" }, { status: 400 }); }
	
	const code = body.code;
	if (code == null) { return Response.json({ error: "Missing game code inside body" }, { status: 400 }); }
	if (body.player == null) { return Response.json({ error: "Missing player inside body" }, { status: 400 }); }
	if (!body.player.name) { return Response.json({ error: "Missing player name" }, { status: 400 }); }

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

const updatePlayer = async (ctx: Context<State>) => {
	const body = await ctx.req.json();
	if (body == null || body.code == null || body.player == null) {
		return Response.json({ error: "Missing code or player in body" }, { status: 400 });
	}

	const games = ctx.state.db.collection<Game>("games");
	const game = await games.findOne({ code: body.code });
	if (game == undefined) { return Response.json({ error: "Game not found" }, { status: 404 }); }

	// You may edit your own player, or anyone's if you are the host.
	const targetSession = body.player.usersessionid ?? ctx.state.session;
	const isHost = game.host_session_id == ctx.state.session;
	if (targetSession != ctx.state.session && !isHost) {
		return Response.json({ error: "Not allowed to edit this player" }, { status: 403 });
	}

	const exists = game.players.some((p: Player) => p.usersessionid == targetSession);
	if (!exists) { return Response.json({ error: "Player not found in game" }, { status: 404 }); }

	const players = game.players.map((p: Player) =>
		p.usersessionid == targetSession
			? {
				...p,
				name: body.player.name ?? p.name,
				sex: body.player.sex,
				avatar_url: body.player.avatar_url,
				level: body.player.level,
				classes: body.player.classes,
				races: body.player.races,
				equipaggiamento: body.player.equipaggiamento,
				updated_at: new Date(),
			}
			: p
	);

	const res = await games.updateOne({ code: body.code }, { $set: { players } });
	if (res.matchedCount == 0) { return Response.json({ error: "Impossible to update player" }, { status: 500 }); }

	return Response.json({ code: body.code });
}

// Re-attach this device to a player that already exists in the game. Used when a
// device lost its session cookie and the automatic re-entry did not recognise it.
// Players are addressed by roster index so session ids are never handed to outsiders.
const claimPlayer = async (ctx: Context<State>) => {
	const body = await ctx.req.json();
	if (body == null || body.code == null) { return Response.json({ error: "Missing game code inside body" }, { status: 400 }); }
	if (typeof body.index != "number") { return Response.json({ error: "Missing player index" }, { status: 400 }); }

	const games = ctx.state.db.collection<Game>("games");
	const game = await games.findOne({ code: body.code });
	if (game == undefined) { return Response.json({ error: "Game not found" }, { status: 404 }); }

	if (body.index < 0 || body.index >= game.players.length) {
		return Response.json({ error: "Player not found in game" }, { status: 404 });
	}

	//taking a seat you already occupy is a no-op rather than an error
	const target = game.players[body.index];
	if (target.usersessionid == ctx.state.session) { return Response.json({ code: body.code }); }

	//one device cannot hold two seats in the same game
	if (game.players.some((p : Player) => p.usersessionid == ctx.state.session)) {
		return Response.json({ error: "This device is already a player in the game" }, { status: 400 });
	}

	const players = game.players.map((p : Player, i : number) =>
		i == body.index ? { ...p, usersessionid: ctx.state.session, updated_at: new Date() } : p
	);

	// A host that also plays has its privileges tied to this seat. Without moving
	// host_session_id too, reclaiming the seat would leave the game pointing at a
	// dead session: nobody could end the game or edit other players again.
	const wasHost = target.usersessionid == game.host_session_id;
	const update = wasHost
		? { players, host_session_id: ctx.state.session }
		: { players };

	const res = await games.updateOne({ code: body.code }, { $set: update });
	if (res.matchedCount == 0) { return Response.json({ error: "Impossible to claim the player" }, { status: 500 }); }

	return Response.json({ code: body.code, host: wasHost });
}

// Host-only: drop a player from the game entirely.
const removePlayer = async (ctx: Context<State>) => {
	const body = await ctx.req.json();
	if (body == null || body.code == null) { return Response.json({ error: "Missing game code inside body" }, { status: 400 }); }
	if (body.usersessionid == null) { return Response.json({ error: "Missing usersessionid" }, { status: 400 }); }

	const games = ctx.state.db.collection<Game>("games");
	const game = await games.findOne({ code: body.code });
	if (game == undefined) { return Response.json({ error: "Game not found" }, { status: 404 }); }

	if (game.host_session_id != ctx.state.session) {
		return Response.json({ error: "Only the host can remove players" }, { status: 403 });
	}

	const players = game.players.filter((p : Player) => p.usersessionid != body.usersessionid);
	if (players.length == game.players.length) {
		return Response.json({ error: "Player not found in game" }, { status: 404 });
	}

	const res = await games.updateOne({ code: body.code }, { $set: { players } });
	if (res.matchedCount == 0) { return Response.json({ error: "Impossible to remove the player" }, { status: 500 }); }

	return Response.json({ code: body.code });
}

export const pushEndpoints = (app : App<State>) => {
	app.get("/api/games", searchGameByCode);
	app.post("/api/games", createGame);
	app.delete("/api/games", deleteGame);
	app.post("/api/updateplayer", updatePlayer);
	app.post("/api/addplayer", AddPlayer);
	app.post("/api/claimplayer", claimPlayer);
	app.post("/api/removeplayer", removePlayer);
}