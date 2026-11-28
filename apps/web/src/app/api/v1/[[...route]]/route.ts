import { app } from '@peta-kajian/api';

// Every /api/v1/* request is handled by the shared Hono app (packages/api).
// Hono routes on the URL itself, so Next's `params` are not needed.
const handler = (request: Request) => app.fetch(request);

export {
  handler as GET,
  handler as POST,
  handler as PUT,
  handler as PATCH,
  handler as DELETE,
  handler as OPTIONS,
};
