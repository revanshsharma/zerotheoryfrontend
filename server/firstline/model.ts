// The plug-in point for the live model.
//
// No model is connected in this build, so getModelCall returns null. The chat route
// then answers "unavailable", and the browser offers the guided questions instead.
//
// To connect a model, return a ModelCall that sends request.system and request.turns to
// the provider, limits the reply to request.maxOutputTokens, stops when request.signal
// aborts, and resolves with the text of the reply. Keys and endpoints come from
// environment variables only, and are never written to code, logs or messages.
import type { ModelCall } from "./chat";

export function getModelCall(): ModelCall | null {
  return null;
}
