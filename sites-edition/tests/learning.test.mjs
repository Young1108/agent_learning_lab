import { test } from "node:test";
import assert from "node:assert/strict";
import { frontier } from "../worker/frontier.ts";
import { grade, day } from "../app/spacing.ts";
test("an early correct answer cannot inflate the interval; misses restart learning", () => {
  const first = grade(undefined, true, 0);
  assert.equal(first.due, day);
  const early = grade(first, true, 3);
  assert.equal(early.due, day);
  const later = grade(early, true, day);
  assert.equal(later.due, 4 * day);
  const missed = grade(later, false, day + 2);
  assert.equal(missed.due, day + 600002);
  const retry = grade(missed, true, missed.due);
  assert.equal(retry.due, missed.due + day);
  assert.equal(retry.misses, 1);
  let card = retry;
  for (let r = 0; r < 10; r++) {
    const prev = card;
    card = grade(prev, true, prev.due);
  }
  assert.equal(grade(card, true, card.due).due - card.due, 60 * day);
});
test("frontier rejects cross-site refreshes and keeps prior readings when upstream is down", async (t) => {
  const url = "https://test.invalid/api/frontier";
  let data = {
    items: [{ id: "a", source: "mcp", date: "2025-01-01" }],
    checked: "2025-01-01",
    failed: [],
  };
  const bucket = {
    get: async () => ({ json: async () => data }),
    put: async (_, s) => {
      data = JSON.parse(s);
    },
  };
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 502 }),
  );
  assert.equal(
    (
      await frontier(
        new Request(url, {
          method: "POST",
          headers: { "X-Lab-Refresh": "1", Origin: "https://other.invalid" },
        }),
        bucket,
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await frontier(
        new Request(url, { method: "POST", headers: { "X-Lab-Refresh": "1" } }),
        bucket,
      )
    ).status,
    503,
  );
  const read = await (await frontier(new Request(url), bucket)).json();
  assert.equal(read.failed.length, 4);
  assert.equal(read.items[0].id, "a");
});
