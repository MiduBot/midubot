import type { RouterClient } from "@orpc/server";

import { publicProcedure } from "../index";
import { activityRouter } from "./activity";
import { casesRouter } from "./cases";
import { databaseRouter } from "./database";
import { guildsRouter } from "./guilds";
import { imagesRouter } from "./images";
import { overviewRouter, systemRouter } from "./overview";
import { settingsRouter } from "./settings";

export const appRouter = {
  healthCheck: publicProcedure.handler(() => "OK"),
  guilds: guildsRouter,
  overview: overviewRouter,
  system: systemRouter,
  images: imagesRouter,
  cases: casesRouter,
  activity: activityRouter,
  settings: settingsRouter,
  database: databaseRouter,
};

export type AppRouter = typeof appRouter;
export type AppRouterClient = RouterClient<typeof appRouter>;
