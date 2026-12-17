/* eslint-disable @typescript-eslint/no-explicit-any -- the helper returns parsed JSON of any shape, and the assertions check it */
import express from "express";
import { unlinkSync } from "node:fs";
import http, { type Server } from "node:http";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { ModelCall } from "./chat";
import { firstlineRouter } from "./route";

const GOOD_REPLY = JSON.stringify({ reply: "What would you like to build?", ready: false, profile: { role: "student" } });

// The test server listens on a unix socket. A proxy set in the environment can break loopback TCP,
// and sockets in the temp folder avoid that without changing any settings.
const sockets: string[] = [];
let counter = 0;

function startServer(options: Parameters<typeof firstlineRouter>[0]): Promise<{ server: Server; socket: string }> {
  const app = express();
  app.use("/api/firstline", firstlineRouter(options));
  const socket = path.join(os.tmpdir(), `firstline-route-${process.pid}-${counter++}.sock`);
  sockets.push(socket);
  return new Promise((resolve) => {
    const server = app.listen(socket, () => resolve({ server, socket }));
  });
}

function postRaw(socket: string, body: string, contentType = "application/json") {
  return new Promise<{ status: number; json: any }>((resolve, reject) => {
    const req = http.request(
      {
        socketPath: socket,
        path: "/api/firstline/chat",
        method: "POST",
        headers: { "Content-Type": contentType, "Content-Length": Buffer.byteLength(body) },
      },
      (res) => {
        let data = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          let json: any = null;
          try {
            json = JSON.parse(data);
          } catch {
            json = null;
          }
          resolve({ status: res.statusCode ?? 0, json });
        });
      },
    );
    req.on("error", reject);
    req.end(body);
  });
}

const close = (server: Server) => new Promise<void>((resolve) => server.close(() => resolve()));

let main: { server: Server; socket: string };
let model: ReturnType<typeof vi.fn>;

beforeAll(async () => {
  model = vi.fn(async () => GOOD_REPLY);
  main = await startServer({ model: model as unknown as ModelCall });
});

afterAll(async () => {
  await close(main.server);
  for (const socket of sockets) {
    try {
      unlinkSync(socket);
    } catch {
      // already gone
    }
  }
});

describe("POST /api/firstline/chat", () => {
  it("returns the model reply for a valid conversation", async () => {
    const res = await postRaw(main.socket, JSON.stringify({ messages: [{ from: "user", text: "I am a student" }] }));
    expect(res.status).toBe(200);
    expect(res.json).toEqual({
      status: "ok",
      reply: "What would you like to build?",
      ready: false,
      profile: { role: "student" },
    });
    expect(model).toHaveBeenCalled();
  });

  it("answers 400 with a plain message for bad JSON", async () => {
    const res = await postRaw(main.socket, "{not json");
    expect(res.status).toBe(400);
    expect(res.json.status).toBe("invalid");
    expect(JSON.stringify(res.json)).not.toContain("SyntaxError");
  });

  it("answers 400 for a body that is not valid input", async () => {
    const res = await postRaw(main.socket, JSON.stringify({ messages: "hello" }));
    expect(res.status).toBe(400);
    expect(res.json.status).toBe("invalid");
  });

  it("answers 400 for a body that is too large", async () => {
    const res = await postRaw(main.socket, JSON.stringify({ messages: [{ from: "user", text: "a".repeat(20000) }] }));
    expect(res.status).toBe(400);
    expect(res.json.status).toBe("invalid");
  });

  it("answers 503 unavailable when no model is plugged in", async () => {
    const other = await startServer({ model: null });
    try {
      const res = await postRaw(other.socket, JSON.stringify({ messages: [{ from: "user", text: "hi" }] }));
      expect(res.status).toBe(503);
      expect(res.json).toEqual({ status: "unavailable" });
    } finally {
      await close(other.server);
    }
  });
});
