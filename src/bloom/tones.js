// Every category of the Bloom shop has a colour of its own (owner, 30 Dec 2026). The colours are in src/design/bloom.css ([data-tone]); here only which one belongs to which category. Pure.
export const TONES = { 'living-room-furniture': 'clay', 'bedroom-furniture': 'lilac', 'wardrobes-storage': 'sage', 'kitchen-dining-furniture': 'saffron', 'office-furniture': 'sky', 'hospitality-hotel-furniture': 'rose', 'doors-joinery': 'walnut', 'children-s-furniture': 'mint', 'outdoor-garden-furniture': 'olive', 'commercial-institutional-furniture': 'apricot', 'custom-special-furniture': 'iris', 'furniture-components-accessories': 'stone' };
export const NAMES = [...new Set(Object.values(TONES))];
/** a category made in Bonsai gets the next colour in turn, always the same one for the same id */
export const toneOf = id => (!id ? undefined : Object.prototype.hasOwnProperty.call(TONES, id) ? TONES[id] : NAMES[[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % (NAMES.length - 1)]);
