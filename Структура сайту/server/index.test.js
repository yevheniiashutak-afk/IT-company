import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { app } from "./index.js";

test("GET /api/auth/me rejects requests without a bearer token", async (t) => {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(
    () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  );

  const { port } = server.address();
  const response = await fetch(`http://127.0.0.1:${port}/api/auth/me`);

  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), {
    message: "Для доступу потрібно увійти в акаунт.",
  });
});
