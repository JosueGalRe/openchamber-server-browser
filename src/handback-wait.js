import crypto from "node:crypto";

// OpenChamber keeps a wait's state across service restarts; a restart closes
// every browser, so a state from another process means the chat's is gone.
const PROCESS_ID = crypto.randomUUID();

const closed = (id) => ({
  id,
  fired: true,
  summary: "The server browser of this chat closed before the user handed it back.",
});

// `server-browser/handback`: an agent that needs the user for a step only they
// can do (a sign-in, a captcha) waits for them to hand the chat's browser back.
export const startHandbackWait = (runtime, { type, session }) => {
  if (type !== "handback") return { ok: false, error: `This service has no wait "${type}".` };
  const scope = runtime
    .state()
    .scopes.find(
      (candidate) =>
        candidate.sessionId === session.id &&
        (session.directory === null || candidate.directory === session.directory),
    );
  if (!scope)
    return {
      ok: false,
      error: "This chat has no server browser yet. Open the page the user needs first.",
    };
  return { ok: true, state: { process: PROCESS_ID, scope: scope.id, handbacks: scope.handbacks } };
};

export const checkHandbackWait = (runtime, { id, state }) => {
  if (state?.process !== PROCESS_ID) return closed(id);
  const scope = runtime.state().scopes.find((candidate) => candidate.id === state.scope);
  if (!scope) return closed(id);
  if (scope.handbacks > state.handbacks)
    return { id, fired: true, summary: "The user handed the server browser back." };
  return { id, fired: false };
};
