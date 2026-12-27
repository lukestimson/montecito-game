// The address the game talks to. It hands the check-in to the counter, which has no address of its own, along with roughly where it came from.
export const onRequest = ({ request, env }) => {
  const c = request.cf || {}, headers = new Headers(request.headers); headers.set('X-Place', encodeURIComponent(JSON.stringify([c.city, c.regionCode, c.country].map((s) => s || '')))); // always set here, so nobody can send their own
  return env.COUNT.fetch(new Request(request, { headers }));
};
