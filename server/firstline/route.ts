import express, { type NextFunction, type Request, type Response, type Router } from "express";
import { handleChat, type ChatDeps, type ModelCall } from "./chat";
import { getModelCall } from "./model";

export interface FirstlineRouteOptions {
  /** Overrides the model plug-in. Tests use this to pass a stub. */
  model?: ModelCall | null;
  resources?: ChatDeps["resources"];
  timeoutMs?: number;
}

/** Mounted at /api/firstline. Serves POST /chat. */
export function firstlineRouter(options: FirstlineRouteOptions = {}): Router {
  const router = express.Router();

  router.post("/chat", express.json({ limit: "16kb" }), async (req: Request, res: Response) => {
    const model = options.model !== undefined ? options.model : getModelCall();
    const result = await handleChat(req.body, {
      model,
      resources: options.resources,
      timeoutMs: options.timeoutMs,
    });
    res.status(result.status).json(result.body);
  });

  // Bad JSON or a body that is too large lands here, and gets the same plain answer as other bad input.
  router.use((_err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    res.status(400).json({ status: "invalid", message: "Please send your message again." });
  });

  return router;
}
