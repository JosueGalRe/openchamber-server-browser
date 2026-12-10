const MARK = Object.freeze({
  icon: "computer",
  tone: "info",
  text: "A browser is open for this chat",
});
// A host before 2.7.1 refuses the call it does not know, and one that never
// approved marks refuses it too; neither changes while this process runs.
const REFUSED = new Set([400, 403, 404]);

// Keeps one sidebar mark on each chat that has a browser. The host drops them
// all when this process stops, which is when the browsers go too.
export const createSessionMarks = ({ host }) => {
  const marked = new Set();
  let wanted = new Set();
  let refused = false;
  let queue = Promise.resolve();

  const reconcile = async () => {
    while (!refused) {
      const sessionId =
        [...wanted].find((id) => !marked.has(id)) ?? [...marked].find((id) => !wanted.has(id));
      if (!sessionId) return;
      const add = wanted.has(sessionId);
      try {
        await host.setMark({ sessionId }, add ? MARK : null);
      } catch (error) {
        if (REFUSED.has(error?.status)) refused = true;
        // Anything else waits for the next change of chats.
        return;
      }
      if (add) marked.add(sessionId);
      else marked.delete(sessionId);
    }
  };

  return {
    sync(sessionIds) {
      wanted = new Set(sessionIds);
      queue = queue.then(reconcile);
      return queue;
    },
  };
};
