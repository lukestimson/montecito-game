// Someone on the sidewalk stops for you, stays a while, then gets going again. Follow them or come back and they stop again, as often as you like.
// S: their walk. busy: in the middle of something with you. free: you're free to walk. True while they're standing with you
export function linger(S, dt, near, busy, free, r = 4.6, most = 14) {
  if (near > r + 1) S.hold = S.rest = 0; S.rest = Math.max(0, (S.rest || 0) - dt); if (busy) return true;
  const stay = free && near < r && !S.rest; if (stay && (S.hold += dt) >= most) { S.hold = 0; S.rest = 5; } return stay;
}
