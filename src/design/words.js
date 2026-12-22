// House style for words that staff can edit in the hub, applied where they are shown (DESIGN.md, copy rules).
const AR = /[\u0600-\u06ff]$/;
/** no dashes between clauses */
export const plain = s => typeof s !== 'string' ? s : s.replace(/(\S)\s+—\s+/g, (m, a) => a + (AR.test(a) ? '، ' : ', '));
/** a one-sentence headline has no closing period */
export const headline = s => typeof s !== 'string' ? s : plain(s).replace(/^([^.]*)\.$/, '$1');
