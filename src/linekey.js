// A spoken line's file name is a short hash of who says it and the words. The game and the recorder (tools/voices) share this.
export const clean = (t) => String(t).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
export const lineKey = (who, text) => { const s = who + '|' + clean(text); let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0; return h.toString(36); };
