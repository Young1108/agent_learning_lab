import assert from "node:assert/strict";
import test from "node:test";

async function render(path = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${path}`, {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the AI Learning Lab product surface", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>AI Learning Lab/);
  assert.match(html, /前沿技术，亲手跑懂/);
  assert.match(html, /Harness Lab/);
  assert.match(html, /Loop Lab/);
  assert.match(html, /Graph Lab/);
  assert.match(html, /知识网络/);
  assert.match(html, /一手来源/);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton/i);
});

test("preserves the original learning assets as deeper courses", async () => {
  const response = await render();
  const html = await response.text();

  assert.match(html, /href="\/agent-foundations\.html"/);
  assert.match(html, /href="\/git-workflow\.html"/);
});

test("Docker course is reachable from the library and links back", async () => {
  assert.match(await (await render()).text(), /href="\/docker"/);
  const response = await render("/docker");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /href="\/#courses"/);
  assert.match(html, /换箱子，不换数据/);
  assert.equal(html.match(/<button class="experiment-button/g)?.length, 6);
});
