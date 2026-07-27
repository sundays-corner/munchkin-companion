import { searchGameByCode } from "@/backend/api_functions.ts";
import { getLanIp, publicOrigin } from "@/backend/utils.ts";
import GameSection from "@/islands/GameSection.tsx";
import { Head, HttpError } from "fresh/runtime";
import { ErrorStatus } from "@std/http/status";
import { define } from "@/utils.ts";
import { page } from "fresh";
import type { Game, Player } from "@/backend/Interfaces.ts";

export const handler = define.handlers<
  { game: Game; lanip: string | null; origin: string | null }
>({
  async GET(ctx) {
    const res = await searchGameByCode(ctx);
    if (!res.ok) {
      const { error } = await res.json();
      throw new HttpError(res.status as ErrorStatus, error);
    }

    const body = await res.json();
    if (!body.alreadylogged) throw new HttpError(403, "not able to access");
    if (!body.game) throw new HttpError(404, "Game not found");

    // The detected LAN address is only worth sending when the browser reached us
    // on a loopback address and therefore has nothing usable of its own. Any
    // other time the requested host is already reachable, and inside a container
    // the detected address is a docker-network one that no phone can route to.
    const host = ctx.url.hostname;
    const loopback = host === "localhost" || host === "127.0.0.1" ||
      host === "::1" || host === "[::1]";

    const origin = publicOrigin();
    return page({
      game: body.game as Game,
      lanip: origin == null && loopback ? getLanIp() : null,
      origin,
    });
  },
});

export default define.page<typeof handler>(function GamePage({ data, state }) {
  const { game, lanip, origin } = data;
  const ishost = game.host_session_id == state.session;
  // A monitor-only host has no player profile of its own.
  const onlyhost = game.host_only && ishost;
  const player = onlyhost
    ? undefined
    : game.players.find((p: Player) => p.usersessionid == state.session);

  return (
    <div class="mx-auto min-h-screen flex flex-col items-center">
      <Head>
        <title>Game Dashboard</title>
      </Head>
      <GameSection
        game={game}
        player={player}
        ishost={ishost}
        lanip={lanip}
        origin={origin}
      />
    </div>
  );
});
