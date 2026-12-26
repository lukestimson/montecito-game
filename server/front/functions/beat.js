// The address the game talks to. It hands the check-in straight to the counter, which has no address of its own.
export const onRequest = ({ request, env }) => env.COUNT.fetch(request);
