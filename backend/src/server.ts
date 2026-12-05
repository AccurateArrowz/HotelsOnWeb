import 'reflect-metadata';
import dotenv from 'dotenv';
import { register } from 'tsconfig-paths';

dotenv.config();

// Register path aliases
register({
  baseUrl: __dirname,
  paths: {
    '@/*': ['./*'],
  },
});

const app = require('./app');

const PORT = Number(process.env.PORT || 5012);
const HOST = process.env.HOST || '0.0.0.0';

const startupStart = Date.now();
console.log(`[STARTUP] Server initialization started at ${new Date().toISOString()}`);

function getDatabaseTarget() {
  if (process.env.DATABASE_URL) {
    try {
      const databaseUrl = new URL(process.env.DATABASE_URL);
      return { host: databaseUrl.hostname, port: databaseUrl.port || '5432' };
    } catch {
      return { host: 'unparseable DATABASE_URL', port: 'unknown' };
    }
  }

  return {
    host: process.env.DB_HOST || 'unset',
    port: process.env.DB_PORT || '5432',
  };
}

function logStartupErrorDetails(error: unknown) {
  const target = getDatabaseTarget();
  console.error(`[STARTUP] Database target: ${target.host}:${target.port}`);

  const pending = [{ error, source: 'Startup' }];
  const seen = new Set<object>();

  while (pending.length > 0) {
    const current = pending.shift()!;
    if (!current.error || typeof current.error !== 'object' || seen.has(current.error)) continue;
    seen.add(current.error);

    const detail = current.error as {
      name?: unknown;
      message?: unknown;
      stack?: unknown;
      code?: unknown;
      errno?: unknown;
      syscall?: unknown;
      address?: unknown;
      port?: unknown;
      family?: unknown;
      cause?: unknown;
      original?: unknown;
      parent?: unknown;
      errors?: unknown;
    };

    console.error(`[STARTUP] ${current.source} error:`, {
      name: detail.name,
      message: detail.message,
      ...(current.source === 'Startup' ? { stack: detail.stack } : {}),
      code: detail.code,
      errno: detail.errno,
      syscall: detail.syscall,
      address: detail.address,
      port: detail.port,
      family: detail.family,
    });

    for (const key of ['cause', 'original', 'parent'] as const) {
      if (detail[key]) pending.push({ error: detail[key], source: key });
    }

    if (Array.isArray(detail.errors)) {
      detail.errors.forEach((nestedError, index) => {
        pending.push({ error: nestedError, source: `errors[${index}]` });
      });
    }
  }
}

async function startServer() {
  try {
    await app.initialize();

    const server = app.listen(PORT, HOST, () => {
      const address = server.address();
      const boundHost = typeof address === 'object' && address ? address.address : HOST;
      const boundPort = typeof address === 'object' && address ? address.port : PORT;
      const displayHost = ['0.0.0.0', '::', '::0.0.0.0'].includes(boundHost) ? 'localhost' : boundHost;
      const totalTime = Date.now() - startupStart;

      console.log(`[STARTUP] Backend running at http://${displayHost}:${boundPort}`);
      console.log(`[STARTUP] Server ready on port ${boundPort} (total startup: ${totalTime}ms ~${(totalTime / 1000).toFixed(1)}s)`);
    });
  } catch (error) {
    const startupDuration = Date.now() - startupStart;
    console.error(`[STARTUP] Unable to start server after ${startupDuration}ms.`);
    logStartupErrorDetails(error);
    process.exit(1);
  }
}

startServer();
