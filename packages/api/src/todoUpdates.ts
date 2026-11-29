import type { ServerResponse } from 'node:http';
import type { FastifyInstance } from 'fastify';

const clients = new Set<ServerResponse>();

function broadcast(message: string) {
  for (const client of clients) {
    if (client.destroyed || client.writableEnded || client.writableNeedDrain) {
      clients.delete(client);
      client.destroy();
    } else {
      client.write(message);
    }
  }
}

export function notifyTodoChange() {
  broadcast('event: todos-changed\ndata: {}\n\n');
}

export function registerTodoUpdates(app: FastifyInstance) {
  app.get('/api/todos/events', (_request, reply) => {
    reply.headers({
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    });
    reply.hijack();
    const stream = reply.raw;
    const remove = () => clients.delete(stream);
    stream.once('close', remove);
    stream.once('error', remove);
    for (const [name, value] of Object.entries(reply.getHeaders())) {
      if (value !== undefined) stream.setHeader(name, value);
    }
    clients.add(stream);
    stream.write('retry: 3000\n\n');
  });

  const heartbeat = setInterval(() => broadcast(': heartbeat\n\n'), 20_000);
  heartbeat.unref();
  app.addHook('preClose', async () => {
    clearInterval(heartbeat);
    for (const client of clients) client.end();
    clients.clear();
  });
}
