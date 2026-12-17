import { generateUniqueCode } from "@/backend/utils.ts";
import { Game, Player, PlayerJoin } from "@/backend/Interfaces.ts";
import {
  validatePlayerFields,
  validatePlayerJoin,
} from "@/backend/validation.ts";
import { State } from "@/utils.ts";
import { Context } from "fresh";
import { App } from "fresh";

const CODE_LENGTH = 6;

const games = (ctx: Context<State>) => ctx.state.db.collection<Game>("games");

// The helpers below each return either the value asked for or the error response
// to send back instead, so callers stay a single `instanceof Response` check.
const codeFromQuery = (ctx: Context<State>): string | Response => {
  const code = new URLSearchParams(ctx.url.search).get("code");
  if (code == null) {
    return Response.json({ error: "Missing mandatory parameter: code" }, {
      status: 400,
    });
  }
  if (code.length != CODE_LENGTH) {
    return Response.json({ error: "Invalid code" }, { status: 400 });
  }
  return code;
};

// A JSON body can carry any type, and Mongo reads an object in a filter position
// as query operators: `{ code: { "$gt": "" } }` matches games the caller has no
// code for. Query-string values are always strings, so only bodies need this.
const codeFromBody = (body: { code?: unknown }): string | Response => {
  const code = body?.code;
  if (typeof code != "string") {
    return Response.json({ error: "Missing game code inside body" }, {
      status: 400,
    });
  }
  if (code.length != CODE_LENGTH) {
    return Response.json({ error: "Invalid code" }, { status: 400 });
  }
  return code;
};

const loadGame = async (
  ctx: Context<State>,
  code: string,
  notFound = "Game not found",
): Promise<Game | Response> => {
  const game = await games(ctx).findOne({ code: code });
  return game ?? Response.json({ error: notFound }, { status: 404 });
};

const isPlayer = (game: Game, session: string) =>
  game.players.some((p: Player) => p.usersessionid == session);

const newPlayer = (session: string, join: PlayerJoin): Player => ({
  usersessionid: session,
  name: join.name,
  sex: join.sex,
  avatar_url: join.imgurl,
  level: 1,
  classes: [],
  races: [],
  super_munchkin: false,
  mezzosangue: false,
  equipaggiamento: 0,
  cards: [],
  updated_at: new Date(),
});

export const searchGameByCode = async (ctx: Context<State>) => {
  const code = codeFromQuery(ctx);
  if (code instanceof Response) return code;

  const game = await loadGame(ctx, code, `Game with code ${code} not found!`);
  if (game instanceof Response) return game;

  const alreadylogged = isPlayer(game, ctx.state.session) ||
    game.host_session_id == ctx.state.session;

  // The full game goes only to devices already inside it. Outsiders get a
  // name/avatar-only roster so a device that lost its session can pick itself again.
  return Response.json({
    code,
    alreadylogged,
    game: alreadylogged ? game : null,
    roster: alreadylogged ? null : game.players.map((p: Player) => ({
      name: p.name,
      avatar_url: p.avatar_url,
      level: p.level,
    })),
  });
};

const createGame = async (ctx: Context<State>) => {
  const body = await ctx.req.json();
  if (body == null) {
    return Response.json({ error: "Missing request body" }, { status: 400 });
  }
  // A monitor-only host has no profile of its own, so there is nothing to check.
  let join: PlayerJoin | null = null;
  if (!body.onlyhost) {
    const checked = validatePlayerJoin(body);
    if (typeof checked == "string") {
      return Response.json({ error: checked }, { status: 400 });
    }
    join = checked;
  }

  const gamecode = await generateUniqueCode(games(ctx));

  const gameStruct: Game = {
    code: gamecode,
    host_only: body.onlyhost === true,
    host_session_id: ctx.state.session,
    created_at: new Date(),
    players: join ? [newPlayer(ctx.state.session, join)] : [],
  };
  const game = await games(ctx).insertOne(gameStruct);
  if (!game) {
    return Response.json({ error: "Impossible to create the game" }, {
      status: 500,
    });
  }

  return Response.json({ code: gamecode });
};

const deleteGame = async (ctx: Context<State>) => {
  const code = codeFromQuery(ctx);
  if (code instanceof Response) return code;

  const game = await loadGame(ctx, code, "Not found");
  if (game instanceof Response) return game;

  //only the host that created the game may end it
  if (game.host_session_id != ctx.state.session) {
    return Response.json({ error: "Only the host can end this game" }, {
      status: 403,
    });
  }

  const deleteCount = await games(ctx).deleteOne({ code: code });
  if (deleteCount == 0) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  return Response.json({ message: "delete successfully" });
};

const addPlayer = async (ctx: Context<State>) => {
  const body = await ctx.req.json();
  if (body == null) {
    return Response.json({ error: "Missing request body" }, { status: 400 });
  }

  const code = codeFromBody(body);
  if (code instanceof Response) return code;

  const join = validatePlayerJoin(body.player);
  if (typeof join == "string") {
    return Response.json({ error: join }, { status: 400 });
  }

  const game = await loadGame(ctx, code);
  if (game instanceof Response) return game;

  if (isPlayer(game, ctx.state.session)) {
    return Response.json({
      error: "Impossible to add player already in the game",
    }, { status: 400 });
  }

  const players = [...game.players, newPlayer(ctx.state.session, join)];
  const upsertreq = await games(ctx).updateOne({ code: code }, {
    $set: { players },
  });
  if (upsertreq.modifiedCount == 0) {
    return Response.json({ error: "Impossible to add player to the game" }, {
      status: 500,
    });
  }

  return Response.json({ code: code }, { status: 201 });
};

const updatePlayer = async (ctx: Context<State>) => {
  const body = await ctx.req.json();
  if (body == null || body.player == null) {
    return Response.json({ error: "Missing code or player in body" }, {
      status: 400,
    });
  }

  const code = codeFromBody(body);
  if (code instanceof Response) return code;

  const game = await loadGame(ctx, code);
  if (game instanceof Response) return game;

  // You may edit your own player, or anyone's if you are the host.
  const targetSession = typeof body.player.usersessionid == "string"
    ? body.player.usersessionid
    : ctx.state.session;
  const isHost = game.host_session_id == ctx.state.session;
  if (targetSession != ctx.state.session && !isHost) {
    return Response.json({ error: "Not allowed to edit this player" }, {
      status: 403,
    });
  }

  if (!isPlayer(game, targetSession)) {
    return Response.json({ error: "Player not found in game" }, {
      status: 404,
    });
  }

  // Checked only after the ownership test, so a stranger probing the endpoint
  // learns nothing about which field shapes are accepted.
  const fields = validatePlayerFields(body.player);
  if (typeof fields == "string") {
    return Response.json({ error: fields }, { status: 400 });
  }

  const players = game.players.map((p: Player) =>
    p.usersessionid == targetSession
      ? { ...p, ...fields, updated_at: new Date() }
      : p
  );

  const res = await games(ctx).updateOne({ code: code }, {
    $set: { players },
  });
  if (res.matchedCount == 0) {
    return Response.json({ error: "Impossible to update player" }, {
      status: 500,
    });
  }

  return Response.json({ code: code });
};

// Re-attach this device to a player that already exists in the game, for when a
// device lost its session cookie and automatic re-entry did not recognise it.
// Players are addressed by roster index so session ids are never handed to outsiders.
const claimPlayer = async (ctx: Context<State>) => {
  const body = await ctx.req.json();
  if (typeof body?.index != "number") {
    return Response.json({ error: "Missing player index" }, { status: 400 });
  }

  const code = codeFromBody(body);
  if (code instanceof Response) return code;

  const game = await loadGame(ctx, code);
  if (game instanceof Response) return game;

  if (body.index < 0 || body.index >= game.players.length) {
    return Response.json({ error: "Player not found in game" }, {
      status: 404,
    });
  }

  //taking a seat you already occupy is a no-op rather than an error
  const target = game.players[body.index];
  if (target.usersessionid == ctx.state.session) {
    return Response.json({ code: code });
  }

  //one device cannot hold two seats in the same game
  if (isPlayer(game, ctx.state.session)) {
    return Response.json({
      error: "This device is already a player in the game",
    }, { status: 400 });
  }

  const players = game.players.map((p: Player, i: number) =>
    i == body.index
      ? { ...p, usersessionid: ctx.state.session, updated_at: new Date() }
      : p
  );

  // A host that also plays has its privileges tied to this seat. Without moving
  // host_session_id too, reclaiming the seat would leave the game pointing at a
  // dead session: nobody could end the game or edit other players again.
  const wasHost = target.usersessionid == game.host_session_id;
  const update = wasHost
    ? { players, host_session_id: ctx.state.session }
    : { players };

  const res = await games(ctx).updateOne({ code: code }, { $set: update });
  if (res.matchedCount == 0) {
    return Response.json({ error: "Impossible to claim the player" }, {
      status: 500,
    });
  }

  return Response.json({ code: code, host: wasHost });
};

// Host-only: drop a player from the game entirely.
const removePlayer = async (ctx: Context<State>) => {
  const body = await ctx.req.json();
  if (typeof body?.usersessionid != "string") {
    return Response.json({ error: "Missing usersessionid" }, { status: 400 });
  }

  const code = codeFromBody(body);
  if (code instanceof Response) return code;

  const game = await loadGame(ctx, code);
  if (game instanceof Response) return game;

  if (game.host_session_id != ctx.state.session) {
    return Response.json({ error: "Only the host can remove players" }, {
      status: 403,
    });
  }

  const players = game.players.filter((p: Player) =>
    p.usersessionid != body.usersessionid
  );
  if (players.length == game.players.length) {
    return Response.json({ error: "Player not found in game" }, {
      status: 404,
    });
  }

  const res = await games(ctx).updateOne({ code: code }, {
    $set: { players },
  });
  if (res.matchedCount == 0) {
    return Response.json({ error: "Impossible to remove the player" }, {
      status: 500,
    });
  }

  return Response.json({ code: code });
};

export const pushEndpoints = (app: App<State>) => {
  app.get("/api/games", searchGameByCode);
  app.post("/api/games", createGame);
  app.delete("/api/games", deleteGame);
  app.post("/api/updateplayer", updatePlayer);
  app.post("/api/addplayer", addPlayer);
  app.post("/api/claimplayer", claimPlayer);
  app.post("/api/removeplayer", removePlayer);
};
