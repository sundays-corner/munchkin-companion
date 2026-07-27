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

// Set when the app is reachable at a fixed address (a hosted deployment).
// Left unset for LAN play, where the address is whatever the host machine's IP is.
const PUBLIC_ORIGIN = Deno.env.get("PUBLIC_ORIGIN") ?? null;

// A browser rejects a Secure cookie sent over plain HTTP, so this can only be on
// when the app is actually served over TLS.
const SECURE_COOKIES = PUBLIC_ORIGIN?.startsWith("https://") ?? false;
const SESSION_MAX_AGE = Number(Deno.env.get("SESSION_MAX_AGE_DAYS") ?? 30) * 24 * 60 * 60;

// Games are disposable; without this they accumulate forever.
const GAME_TTL_SECONDS = Number(Deno.env.get("GAME_TTL_SECONDS") ?? 24 * 60 * 60);

// Only honour X-Forwarded-For when something trustworthy sets it, otherwise a
// client could spoof the header and dodge the rate limiter.
const TRUST_PROXY = (Deno.env.get("TRUST_PROXY") ?? "").toLowerCase() === "true";
const WRITES_PER_MIN = Number(Deno.env.get("RATE_LIMIT_WRITES_PER_MIN") ?? 30);
const CLAIMS_PER_MIN = Number(Deno.env.get("RATE_LIMIT_CLAIMS_PER_MIN") ?? 10);

// One connection shared by the whole process, opened on first request rather
// than at import time (so `deno task build` does not need a live database).
// Opening a client per request leaks sockets until MongoDB stops accepting them.
let dbPromise: Promise<Database> | null = null;
const getDb = (): Promise<Database> => {
  if (dbPromise == null) {
    dbPromise = (async () => {
      const client = new MongoClient();
      await client.connect(MONGO_URL);
      const db = client.database(MONGO_DB);

      // MongoDB drops documents once created_at is older than the TTL. Best
      // effort: a failure here must not take the app down.
      try {
        await db.collection("games").createIndexes({
          indexes: [{
            key: { created_at: 1 },
            name: "games_created_at_ttl",
            expireAfterSeconds: GAME_TTL_SECONDS,
          }],
        });
      } catch (err) {
        console.error("could not create the games TTL index:", err);
      }
      return db;
    })().catch((err) => {
      dbPromise = null; // let the next request retry instead of caching the failure
      throw err;
    });
  }
  return dbPromise;
};

// Fixed-window limiter, held in memory: this runs as a single instance, so there
// is nothing to share the counters with.
const buckets = new Map<string, { count: number; resetAt: number }>();

const clientKey = (ctx: Context<State>): string => {
  if (TRUST_PROXY) {
    const forwarded = ctx.req.headers.get("x-forwarded-for");
    if (forwarded) return forwarded.split(",")[0].trim();
  }
  const addr = ctx.info?.remoteAddr;
  return addr != null && "hostname" in addr ? addr.hostname : "unknown";
};

const overLimit = (key: string, limit: number): boolean => {
  const now = Date.now();

  // Drop expired entries occasionally so the map cannot grow without bound.
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
  }

  const bucket = buckets.get(key);
  if (bucket == null || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  bucket.count++;
  return bucket.count > limit;
};

export const app = new App<State>();
app.use(staticFiles());

// Throttle the endpoints that create or change data. Reads and page loads are
// left alone so ordinary play is never slowed down.
app.use(async (ctx: Context<State>) => {
  const path = ctx.url.pathname;
  if (path.startsWith("/api/") && ctx.req.method !== "GET") {
    const claiming = path === "/api/claimplayer";
    const limit = claiming ? CLAIMS_PER_MIN : WRITES_PER_MIN;
    if (limit > 0 && overLimit(`${claiming ? "claim" : "write"}:${clientKey(ctx)}`, limit)) {
      return Response.json({ error: "Too many requests, slow down" }, {
        status: 429,
        headers: { "Retry-After": "60" },
      });
    }
  }
  return await ctx.next();
});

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
      secure: SECURE_COOKIES,
      // Without a lifetime this disappears when the browser closes, which would
      // drop the player's identity and force them through the reclaim screen.
      maxAge: SESSION_MAX_AGE,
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
