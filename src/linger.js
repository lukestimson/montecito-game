// Someone on the sidewalk stops for you, stays a while, then gets going again. Follow them or come back and they stop again, as often as you like.
// S: their walk. S.hurry: somebody else is waiting to say hello, so they don't stay as long. S.queue: there's a crowd around you already, so they wait a few steps off. busy: in the middle of something with you. free: you're free to walk. True while they're standing with you
export function linger(S, dt, near, busy, free, r = 4.6, most = 14) {
  if (near > r + 1) S.hold = S.rest = 0; S.rest = Math.max(0, (S.rest || 0) - dt); if (busy || S.queue) return true;
  const stay = free && near < r && !S.rest; if (stay && (S.hold += dt) >= (S.hurry ? Math.min(most, 6) : most)) { S.hold = 0; S.rest = 5; } return stay;
}
