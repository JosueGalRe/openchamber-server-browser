import assert from "node:assert/strict";
import { test } from "vite-plus/test";
import { ServiceHostError } from "@openchamber/sdk";
import { createSessionMarks } from "../src/session-marks.js";

const createHost = (fail = () => null) => {
  const calls = [];
  return {
    calls,
    async setMark(target, mark) {
      calls.push([target.sessionId, mark ? "set" : "clear"]);
      const error = fail(target, mark);
      if (error) throw error;
      return { saved: true };
    },
  };
};

test("marks each chat with a browser and clears the mark when its browser goes", async () => {
  // Given marks backed by a host that takes every call.
  const host = createHost();
  const marks = createSessionMarks({ host });

  // When two chats open browsers, the same list arrives again, and the first closes.
  await marks.sync(["ses_one"]);
  await marks.sync(["ses_one", "ses_two"]);
  await marks.sync(["ses_one", "ses_two"]);
  await marks.sync(["ses_two"]);

  // Then each chat was marked once and only the closed one was cleared.
  assert.deepEqual(host.calls, [
    ["ses_one", "set"],
    ["ses_two", "set"],
    ["ses_one", "clear"],
  ]);
});

test("stops calling a host that refuses marks, and retries one that failed for a moment", async () => {
  // Given a host that rate-limits the first call.
  let limited = true;
  const host = createHost(() => {
    if (!limited) return null;
    limited = false;
    return new ServiceHostError(
      "A service changes its marks at most 60 times a minute.",
      "TOO_MANY_EVENTS",
      429,
    );
  });
  const marks = createSessionMarks({ host });

  // When a chat opens a browser twice, then the second change sets the mark.
  await marks.sync(["ses_one"]);
  await marks.sync(["ses_one"]);
  assert.deepEqual(host.calls, [
    ["ses_one", "set"],
    ["ses_one", "set"],
  ]);

  // Given a host before 2.7.1, which does not know the call.
  const older = createHost(() => new ServiceHostError("Unknown call.", "BAD_REQUEST", 400));
  const olderMarks = createSessionMarks({ host: older });

  // When chats keep changing, then it was asked once.
  await olderMarks.sync(["ses_one"]);
  await olderMarks.sync(["ses_one", "ses_two"]);
  assert.deepEqual(older.calls, [["ses_one", "set"]]);
});
