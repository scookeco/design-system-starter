/**
 * The mock API for the standalone build (scripts/storybook-standalone.ts), which opens from file://.
 * A page on disk has no service worker, so the handlers answer fetch() in the page instead: the same
 * handlers, driven through the same `resetHandlers` / `use` surface that mswLoader calls, so stories
 * and their overrides work unchanged. Installed only on file:// pages; the normal gallery keeps MSW's
 * service worker.
 */
import { getResponse, type HttpHandler } from 'msw';

/** Handlers in force for the current story: the story's first, then whatever was set before. */
let active: HttpHandler[] = [];

const worker = {
  resetHandlers: () => {
    active = [];
  },
  use: (...handlers: HttpHandler[]) => {
    active = [...handlers, ...active];
  },
};

if (window.location.protocol === 'file:') {
  const network = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const request = new Request(input, init);
    const response = await getResponse(active, request.clone());
    return response ?? network(request);
  };
}

/** The setup function mswLoader takes in place of the service worker (file:// only). */
export const standaloneMockWorker = async () => worker;
