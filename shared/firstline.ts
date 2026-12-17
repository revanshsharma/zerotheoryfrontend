// Wire types for the FirstLine live chat. Shared by the browser and the server.
// Pure types only: no runtime code, no secrets.

export interface LiveMessage {
  from: "bot" | "user";
  text: string;
}

export interface LiveRequest {
  messages: LiveMessage[];
  /** Answers already known, as plain strings. The server checks every value again. */
  profile?: Record<string, string>;
}

export type LiveResponse =
  | { status: "ok"; reply: string; ready: boolean; profile: Record<string, string> }
  | { status: "invalid"; message: string }
  | { status: "unavailable" };
