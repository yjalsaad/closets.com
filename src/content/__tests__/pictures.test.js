import fs from 'fs';
import path from 'path';
import { withPicture, withProjectPictures } from '../pictures';
const U = 'https://images.unsplash.com/photo-1', own = 'https://api-new.the-closets.com/storage/v1/a.jpg';
const there = u => expect(fs.existsSync(path.join(process.cwd(), 'public', u))).toBe(true);
const PIECES = [['Modern TV Unit', 'TV Units', 'tv-minimal'], ['Floating Media Wall Unit', 'TV Units', 'tv-full'], ['Floating TV Console', 'TV Units', 'tv-floating'], ['Glass Sliding Door', 'Doors', 'door-sliding'], ['Interior Wooden Door', 'Doors', 'door-single'], ['Bespoke Interior Doors', 'Doors', 'door-pivot'], ['Designer Vanity Unit', 'Vanity Units', 'vanity'], ['Modular Storage System', 'Storage Solutions', 'storage'], ['Executive Home Office', 'Office Furniture', 'office-corner'], ['Kitchen Pantry Cabinet', 'Kitchens', 'kitchen-wall'], ['Modular Kitchen — L-Shaped', 'Kitchens', 'kitchen-l'], ['Bespoke Modern Kitchen', 'Kitchens', 'kitchen-island'], ['Shaker Country Kitchen', 'Kitchens', 'kitchen-shaker'], ['Kids Room Wardrobe', 'Kids Room', 'wardrobe-corner'], ['Sliding-Door Wardrobe', 'Sliding Wardrobes', 'wardrobe-sliding'], ['Hinged 4-Door Wardrobe', 'Hinged Wardrobes', 'wardrobe-hinged'], ['Manhattan Sliding Wardrobe', 'Wardrobes', 'wardrobe-straight'], ['Executive Hinged Wardrobe', 'Wardrobes', 'wardrobe-corner'], ['Lumina Walk-In Dressing Room', 'Walk-in Closets', 'dress'], ['Walk-In Wardrobe — Premium', 'Walk-in Closets', 'walkin-u']];
test.each(PIECES)('%s gets a picture of the same kind', (name, category, want) => {
  const r = withPicture({ name, category, image_url: U }); expect(r.image_url).toContain('/' + want + '.webp'); expect(r.sample).toBe(true); there(r.image_url);
});
test('a photo from the hub always wins', () => {
  const p = { name: 'Glass Sliding Door', category: 'Doors', image_url: own }; expect(withPicture(p)).toBe(p);
  expect(withProjectPictures([{ name: 'Seef', category: 'Kitchens', cover_url: own }])[0]).toMatchObject({ cover_url: own }); expect(withProjectPictures([{ name: 'Seef', cover_url: own }])[0].sample).toBeUndefined();
});
test('projects: real photo when we have one, else a marked sample, and never a stock before/after', () => {
  const r = withProjectPictures([{ name: 'The Grand Tower @ Seef', category: 'Fit-out' }, { name: 'Seef Penthouse Kitchen', category: 'Kitchens', before_url: U, after_url: U, cover_url: U }, { name: 'S Plaza', category: 'Fit-out' }, { name: 'Water Bay C', category: 'Fit-out' }]);
  expect(r[0].cover_url).toMatch(/grand-tower/); expect(r[0].sample).toBeUndefined();
  expect(r[1]).toMatchObject({ sample: true, before_url: '', after_url: '' }); expect(r[2].cover_url).not.toBe(r[3].cover_url); r.forEach(x => there(x.cover_url));
});
