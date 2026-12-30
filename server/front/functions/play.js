// Where the game goes to meet everybody else who's playing. The room (server/room) has no address of its own, so the line is handed straight to it.
export const onRequest = ({ request, env }) => env.ROOM.fetch(request);
