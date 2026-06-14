import { searchGameByCode } from "@/backend/api_functions.ts";
import GameSection from "@/islands/GameSection.tsx";
import { Head, HttpError } from "fresh/runtime";
import { Game } from "@/backend/interfaces.ts";
import { ErrorStatus } from "@std/http/status";
import { define, State } from "@/utils.ts";
import { Context } from "fresh";

export default define.page(async function Home(ctx : Context<State>) {
  const res = await searchGameByCode(ctx);
  if (!res.ok) { 
    const responsejson = await res.json();
    throw new HttpError(res.status as ErrorStatus, responsejson.error);
  }

  const responsejson = await res.json();
  if (!responsejson.alreadylogged) throw new HttpError(403, "not able to access");

  const games = ctx.state.db.collection<Game>("games");
  const code = new URLSearchParams(ctx.url.search).get('code');
	const game = await games.findOne({ code: code });
  if (!game) throw new HttpError(404, "Game not found");

  return (
    <div class="mx-auto min-h-screen flex flex-col items-center">
      <Head><title>Game Dashboard</title></Head>
      <GameSection game={game} session={ctx.state.session}/>
    </div>
  );
});
