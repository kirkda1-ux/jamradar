// Jam Radar Worker: serves the site from public/ and the API from /api/*.
import { handleApi } from './api.js';

// City pages like /stl or /kc all load the same app, which reads the city from the address.
const CITY_PATH = /^\/[a-z]{2,4}\/?$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) return handleApi(request, env);
    if (CITY_PATH.test(url.pathname)) {
      return env.ASSETS.fetch(new Request(new URL('/', url), request));
    }
    return env.ASSETS.fetch(request);
  },
};
