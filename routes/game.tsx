import { define } from "@/utils.ts";
import GameSection from "@/islands/GameSection.tsx";
import { Head, HttpError } from "fresh/runtime";
import { Game } from "@/backend/interfaces.ts";

export default define.page(async function Home(ctx) {
  const params = new URLSearchParams(ctx.url.search);
  const gameid = params.get("id");
  if (gameid == null) {
    throw new HttpError(401, "game not inserted");
  }
  
  const games = ctx.state.db.collection<Game>("games");
  const game = await games.findOne({ code: gameid });
  if (!game) {
    throw new HttpError(404, "game not found with this code");
  }

  return (
    <div class="mx-auto min-h-screen flex flex-col items-center">
      <Head>
        <title>Game Dashboard</title>
      </Head>
      <GameSection game={game} session={ctx.state.session}/>
    </div>
  );
});
