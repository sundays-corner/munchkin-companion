import { MongoClient } from "https://deno.land/x/mongo@v0.34.0/mod.ts";
import { pushEndpoints } from "@/backend/api_functions.ts";
import { getCookies, setCookie } from "@std/http";
import { App, Context, staticFiles } from "fresh";
import { define, type State } from "./utils.ts";

export const app = new App<State>();
app.use(staticFiles());

// this can also be defined via a file. feel free to delete this!
const exampleLoggerMiddleware = define.middleware((ctx) => {
  console.log(`${ctx.req.method} ${ctx.req.url}`);
  return ctx.next();
});
app.use(exampleLoggerMiddleware);


//Add cookie session
app.use(async (ctx: Context<State>) => {
  const cookies = getCookies(ctx.req.headers);
  const session = cookies["session"];
  ctx.state.session = session ?? crypto.randomUUID();
  console.log("Session " + ctx.state.session);
  
  const response = await ctx.next();
  
  // Set the cookie for new sessions
  if (!session) {
    setCookie(response.headers, {
      name: "session",
      value: ctx.state.session,
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    });
  }
  return response;
});

//Connect to db
app.use(async (ctx: Context<State>) => {
  const client = new MongoClient();
  
  await client.connect("mongodb://127.0.0.1:27017");
  ctx.state.db = client.database("dbmunch");
  
  return await ctx.next();
});

//add webSocket
app.ws("/ws", {
  open(socket) {
    console.log("Client connected", socket);
  },
  message(socket, event) {
    console.log(`Echo: ${event.data}`);
    socket.send(`Echo: ${event.data}`);
  },
  close(_socket, code, reason) {
    console.log("Client disconnected", code, reason);
  },
});

app.fsRoutes();

pushEndpoints(app);