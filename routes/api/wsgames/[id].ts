import { define } from "@/utils.ts";
import type { Game } from "@/backend/Interfaces.ts";
import { MessageType } from "@/backend/enum.ts";

const clients = new Set<WebSocket>();
export const handler = define.handlers({
  GET(ctx) {
    const { socket, response } = ctx.upgrade();

    socket.onopen = () => {
      clients.add(socket);
    };
    socket.onmessage = async (event) => {
      const message = JSON.parse(event.data);
      switch(message.type as (MessageType)) { //controlli di validità più stupidi del mondo
        case MessageType.JOIN:
          case MessageType.PLAYERCHANGE:
            if (ctx.state.session !== message?.player?.usersessionid) return; //puoi modificarti solo tu
            break;
            case MessageType.DELETEGAME: {
              if (ctx.params.id === null) return;
              const games = ctx.state.db.collection<Game>("games");
              const game = await games.findOne({ code: ctx.params.id });
              if (game != undefined) { return; }
          break;
        }
      } 
      
      for (const client of clients) {
        if (client.readyState === WebSocket.OPEN) {
          client.send(event.data);
        }
      }
    };
    socket.onclose = () => {
      clients.delete(socket);
    };
    return response;
  },
});