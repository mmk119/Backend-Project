import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import type { AddressInfo } from "node:net";

import { createAuthRateLimiter } from "../src/middleware/authRateLimit";
import { auditAuth } from "../src/middleware/auditAuth";
import { errorHandler } from "../src/middleware/errorHandler";

async function withServer(
  app: express.Express,
  run: (url: string) => Promise<void>
): Promise<void> {
  const server = app.listen(0, "127.0.0.1");

  try {
    await once(server, "listening");

    const port = (server.address() as AddressInfo).port;

    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error);
        else resolve();
      });
    });
  }
}

function createApp(
  limit = 3,
  skipSuccessful = false,
  status = 401
) {
  const app = express();

  app.post(
    "/login",
    createAuthRateLimiter(
      limit,
      "test-login",
      skipSuccessful
    ),
    (_req, res) => {
      res.status(status).json({ ok: status === 200 });
    }
  );

  app.use(errorHandler);

  return app;
}

test("Requests below the limit are allowed", async () => {
  await withServer(createApp(), async (url) => {
    for (let i = 0; i < 3; i++) {
      const response = await fetch(`${url}/login`, {
        method: "POST",
      });

      assert.equal(response.status, 401);
      await response.text();
    }
  });
});

test("Exceeded limit returns HTTP 429", async () => {
  await withServer(createApp(), async (url) => {
    for (let i = 0; i < 3; i++) {
      const response = await fetch(`${url}/login`, {
        method: "POST",
      });
      await response.text();
    }

    const response = await fetch(`${url}/login`, {
      method: "POST",
    });

    assert.equal(response.status, 429);

    const body = await response.json();

    assert.equal(
      body.error,
      "Too many requests. Please try again later."
    );
  });
});

test("Blocked responses include Retry-After", async () => {
  await withServer(createApp(1), async (url) => {
    const first = await fetch(`${url}/login`, {
      method: "POST",
    });
    await first.text();

    const response = await fetch(`${url}/login`, {
      method: "POST",
    });

    assert.equal(response.status, 429);

    const retryAfter = Number(
      response.headers.get("Retry-After")
    );

    assert.ok(retryAfter > 0);
    assert.ok(retryAfter <= 900);

    await response.text();
  });
});

test("Rate limit headers are returned", async () => {
  await withServer(createApp(), async (url) => {
    const response = await fetch(`${url}/login`, {
      method: "POST",
    });

    assert.ok(response.headers.has("RateLimit"));
    assert.ok(response.headers.has("RateLimit-Policy"));

    assert.equal(
      response.headers.has("X-RateLimit-Limit"),
      false
    );

    await response.text();
  });
});

test("Successful login requests do not exhaust the limit", async () => {
  await withServer(createApp(2, true, 200), async (url) => {
    for (let i = 0; i < 10; i++) {
      const response = await fetch(`${url}/login`, {
        method: "POST",
      });

      assert.equal(response.status, 200);
      await response.text();
    }
  });
});

test("Failed login attempts are counted", async () => {
  await withServer(createApp(2, true), async (url) => {
    for (let i = 0; i < 3; i++) {
      const response = await fetch(`${url}/login`, {
        method: "POST",
      });

      assert.equal(response.status, i < 2 ? 401 : 429);

      await response.text();
    }
  });
});

test("Concurrent requests cannot exceed the allowed count", async () => {
  await withServer(createApp(5), async (url) => {
    const statuses = await Promise.all(
      Array.from({ length: 20 }, async () => {
        const response = await fetch(`${url}/login`, {
          method: "POST",
        });

        await response.text();

        return response.status;
      })
    );

    assert.equal(
      statuses.filter((status) => status === 401).length,
      5
    );

    assert.equal(
      statuses.filter((status) => status === 429).length,
      15
    );
  });
});

test("Different endpoints have independent rate limits", async () => {
  const app = express();

  for (const path of ["login", "refresh"]) {
    app.post(
      `/${path}`,
      createAuthRateLimiter(1, `test-${path}`),
      (_req, res) => {
        res.sendStatus(200);
      }
    );
  }

  app.use(errorHandler);

  await withServer(app, async (url) => {
    for (const [path, expected] of [
      ["login", 200],
      ["login", 429],
      ["refresh", 200],
      ["refresh", 429],
    ] as const) {
      const response = await fetch(`${url}/${path}`, {
        method: "POST",
      });

      assert.equal(response.status, expected);
      await response.text();
    }
  });
});

test("Rate limit resets after the time window", async () => {
  const app = express();

  app.post(
    "/login",
    createAuthRateLimiter(1, "test-reset", false, 1000),
    (_req, res) => {
      res.sendStatus(200);
    }
  );

  app.use(errorHandler);

  await withServer(app, async (url) => {
    const send = async () => {
      const response = await fetch(`${url}/login`, {
        method: "POST",
      });

      await response.text();

      return response.status;
    };

    assert.equal(await send(), 200);
    assert.equal(await send(), 429);

    await new Promise((resolve) => setTimeout(resolve, 1200));

    assert.equal(await send(), 200);
  });
});

test("Blocked requests never reach the controller", async () => {
  const app = express();
  let controllerCalls = 0;

  app.post(
    "/login",
    createAuthRateLimiter(1, "test-controller"),
    (_req, res) => {
      controllerCalls++;
      res.sendStatus(200);
    }
  );

  app.use(errorHandler);

  await withServer(app, async (url) => {
    for (let i = 0; i < 5; i++) {
      const response = await fetch(`${url}/login`, {
        method: "POST",
      });

      await response.text();
    }

    assert.equal(controllerCalls, 1);
  });
});

test("Rate limited responses are not cacheable", async () => {
  await withServer(createApp(1), async (url) => {
    const first = await fetch(`${url}/login`, {
      method: "POST",
    });
    await first.text();

    const response = await fetch(`${url}/login`, {
      method: "POST",
    });

    assert.equal(response.status, 429);
    assert.equal(
      response.headers.get("Cache-Control"),
      "no-store"
    );

    await response.text();
  });
});

test("Security audit records blocked requests", async (t) => {
  const logger = t.mock.method(console, "info", () => {});
  const app = express();

  app.post(
    "/login",
    auditAuth("auth.login"),
    createAuthRateLimiter(1, "test-audit"),
    (_req, res) => {
      res.sendStatus(401);
    }
  );

  app.use(errorHandler);

  await withServer(app, async (url) => {
    for (let i = 0; i < 2; i++) {
      const response = await fetch(`${url}/login`, {
        method: "POST",
      });

      await response.text();
    }

    assert.equal(logger.mock.calls.length, 2);

    const entry = JSON.parse(
      String(logger.mock.calls[1].arguments[0])
    );

    assert.equal(entry.event, "auth.login");
    assert.equal(entry.status, 429);
    assert.equal(entry.outcome, "rejected");
  });
});