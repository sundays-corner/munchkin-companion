import { define } from "@/utils.ts";
import type { Game } from "@/backend/Interfaces.ts";
import { MessageType } from "@/backend/enum.ts";

// One socket set per game code. A single shared set would broadcast every
// message to players sitting in other games.
const rooms = new Map<string, Set<WebSocket>>();

export const handler = define.handlers({
  GET(ctx) {
    const code = ctx.params.id;
    if (!code) return new Response("Missing game code", { status: 400 });

    const { socket, response } = ctx.upgrade();
    const session = ctx.state.session;

    socket.onopen = () => {
      let room = rooms.get(code);
      if (room == null) {
        room = new Set<WebSocket>();
        rooms.set(code, room);
      }
      room.add(socket);
    };

    socket.onmessage = async (event) => {
      let message;
      try {
        message = JSON.parse(event.data as string);
      } catch {
        return; // ignore anything that is not JSON
      }

      const isHost = async () => {
        const games = ctx.state.db.collection<Game>("games");
        const game = await games.findOne({ code: code });
        return game != undefined && game.host_session_id === session;
      };

      switch (message.type as MessageType) {
        case MessageType.JOIN:
        case MessageType.PLAYERCHANGE:
          // you may only announce changes to your own player, unless you are the
          // host, who is allowed to edit everyone
          if (session !== message?.player?.usersessionid && !(await isHost())) return;
          break;
        case MessageType.PLAYERREMOVED:
          if (message?.usersessionid == null) return;
          if (!(await isHost())) return;
          break;
        case MessageType.DELETEGAME: {
          // relay only once the game is really gone from the database
          const games = ctx.state.db.collection<Game>("games");
          const game = await games.findOne({ code: code });
          if (game != undefined) return;
          break;
        }
        default:
          return; // unknown message type
      }

      const room = rooms.get(code);
      if (room == null) return;
      for (const client of room) {
        if (client.readyState === WebSocket.OPEN) {
          client.send(event.data);
        }
      }
    };

    socket.onclose = () => {
      const room = rooms.get(code);
      if (room == null) return;
      room.delete(socket);
      if (room.size === 0) rooms.delete(code);
    };

    return response;
  },
});
