import http from 'node:http';
import { parse } from 'node:url';
import { config } from './config.js';
import { resolveRequestUser, requireRoles } from './shared/auth.js';
import { HttpError } from './shared/http-error.js';
import { routes } from './shared/routes.js';
import { serveStaticRequest } from './shared/static.js';

function setCommonHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
}

const server = http.createServer(async (req, res) => {
  setCommonHeaders(res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const { pathname, query } = parse(req.url, true);
  const method = req.method || 'GET';

  const route = routes
    .map((item) => ({ ...item, params: item.match(pathname) }))
    .find((item) => item.method === method && item.params);

  if (!route) {
    if (method === 'GET' || method === 'HEAD') {
      const served = await serveStaticRequest(pathname, res);
      if (served) return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'Not Found' }));
    return;
  }

  try {
    let user = null;
    if (!route.public) {
      user = await resolveRequestUser(req, {
        optional: !route.requiresAuth && !route.roles?.length
      });
    }

    if (route.roles?.length) {
      requireRoles(user, route.roles);
    }

    const result = await route.handler({
      req,
      res,
      pathname,
      query,
      params: route.params,
      user
    });

    if (res.writableEnded) return;

    const body = result.body ?? {};
    res.writeHead(result.status || 200, { 'Content-Type': 'application/json; charset=utf-8' });

    if (result.status === 204 || body === null) {
      res.end();
      return;
    }

    res.end(JSON.stringify(body));
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 500;
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(
      JSON.stringify({
        error: error instanceof HttpError ? error.message : 'Internal Server Error',
        detail:
          error instanceof HttpError && error.details
            ? error.details
            : String(error?.message || error)
      })
    );
  }
});

server.listen(config.port, () => {
  console.log(`Backend listening on http://localhost:${config.port}`);
});
