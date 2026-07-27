import {
  Database,
  MongoClient,
} from "https://deno.land/x/mongo@v0.34.0/mod.ts";
import { pushEndpoints } from "@/backend/api_functions.ts";
import { getCookies, setCookie } from "@std/http";
import { App, Context, staticFiles } from "fresh";
import { type State } from "./utils.ts";

const MONGO_URL = Deno.env.get("MONGO_URL") ?? "mongodb://127.0.0.1:27017";
const MONGO_DB = Deno.env.get("MONGO_DB") ?? "dbmunch";

// One connection shared by the whole process, opened on first request rather
// than at import time (so `deno task build` does not need a live database).
// Opening a client per request leaks sockets until MongoDB stops accepting them.
let dbPromise: Promise<Database> | null = null;
const getDb = (): Promise<Database> => {
  if (dbPromise == null) {
    dbPromise = (async () => {
      const client = new MongoClient();
      await client.connect(MONGO_URL);
      return client.database(MONGO_DB);
    })().catch((err) => {
      dbPromise = null; // let the next request retry instead of caching the failure
      throw err;
    });
  }
  return dbPromise;
};

export const app = new App<State>();
app.use(staticFiles());

// Identify the device with a session cookie; every player/host identity hangs off this.
app.use(async (ctx: Context<State>) => {
  const cookies = getCookies(ctx.req.headers);
  const session = cookies["session"];
  ctx.state.session = session ?? crypto.randomUUID();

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

// Hand the shared database to routes and API handlers.
app.use(async (ctx: Context<State>) => {
  ctx.state.db = await getDb();
  return await ctx.next();
});

app.fsRoutes();
pushEndpoints(app);
