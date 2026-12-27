const assert = require("node:assert/strict");
const http = require("node:http");
const test = require("node:test");
const { createApp } = require("./server");

function startServer() {
  return new Promise(resolve => {
    const server = http.createServer(createApp().callback());
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test("render previews are isolated by token", async t => {
  const { server, baseUrl } = await startServer();
  t.after(() => server.close());

  const first = await fetch(`${baseUrl}/dooring/render`, {
    method: "POST",
    headers: { "x-dooring-render-token": "first-preview-token" },
    body: "<h1>first</h1>"
  });
  assert.equal(first.status, 200);

  const second = await fetch(`${baseUrl}/dooring/render`, {
    method: "POST",
    headers: { "x-dooring-render-token": "second-preview-token" },
    body: "<h1>second</h1>"
  });
  assert.equal(second.status, 200);

  assert.equal((await (await fetch(`${baseUrl}/html?token=first-preview-token`)).text()), "<h1>first</h1>");
  assert.equal((await (await fetch(`${baseUrl}/html?token=second-preview-token`)).text()), "<h1>second</h1>");
});

test("render and preview require a valid token", async t => {
  const { server, baseUrl } = await startServer();
  t.after(() => server.close());

  const render = await fetch(`${baseUrl}/dooring/render`, {
    method: "POST",
    body: "<script>alert(1)</script>"
  });
  assert.equal(render.status, 400);

  const preview = await fetch(`${baseUrl}/html?token=missing-preview-token`);
  assert.equal(preview.status, 404);
});
