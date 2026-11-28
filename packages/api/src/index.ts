// Server entry: the Hono app mounted by apps/web at /api/v1.
// Clients import the typed client from "@peta-kajian/api/client" instead.
export { app, createApp, API_BASE_PATH, type AppType, type ApiError } from './app';
