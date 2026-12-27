// One code base for both formats. Scenes draw inside `zona`; captions own `subs`, so they can't collide.
// Vertical stays inside the TikTok, Reels and Shorts clear bands at once (hence left of center); horizontal uses 10% title-safe margins.
export const FORMATOS = {
  vertical: { W: 1080, H: 1920, zona: { x: 120, y: 310, w: 660, h: 760 }, subs: { x: 120, y: 1095, w: 660, h: 150 } },
  horizontal: { W: 1920, H: 1080, zona: { x: 192, y: 108, w: 1536, h: 690 }, subs: { x: 360, y: 830, w: 1200, h: 140 } },
};
export const LETRA_MINIMA = 32; // px, on the 1080 px short side
