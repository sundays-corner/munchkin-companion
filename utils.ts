import { createDefine } from "fresh";
import { Database } from "https://deno.land/x/mongo@v0.34.0/mod.ts";
// This specifies the type of "ctx.state" which is used to share
// data among middlewares, layouts and routes.
export interface State {
  session: string;
  db: Database;
}

export const define = createDefine<State>();
