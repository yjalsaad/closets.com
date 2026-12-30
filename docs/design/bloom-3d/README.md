# The pictures of the Bloom eshop
`uv venv v && uv pip install -p v bpy==5.0.1 numpy pillow`, then `bash render.sh v/bin/python /tmp/work`. 42 pictures, 2 to 3 minutes each on two cores.
- `jobs.mjs` writes the boards of every starting point and of the two pieces shown in all twelve finishes, from `src/bloom/model.js`.
- `scene.py` builds the piece and the room and renders: bevel, area light, bump and roughness maps, scatter, emission, depth of field; with `fog` as the last word it renders the haze alone.
- `grade.py` adds the haze, bloom and colour grade and writes the large and the small WebP.
- `man.py` builds and renders the man of 175 cm beside a piece (needs the MakeHuman data folder and MPFB, both CC0 assets; only the renderings are in this repo); `man-pics.py` writes his 17 WebP pictures.
- `case.py` builds and renders the catalogue pictures of cabinets, wardrobes, kitchens, desks, counters, doors, panels and components: `python case.py ../../../public/bloom/p 800 40` makes every picture that is not there yet, `... 800 48 hinges` makes one again. One short function per product id of `src/bloom/catalogue/list.json`.
- `soft.py` builds and renders the catalogue pictures of seating, tables, beds, children's, garden and school furniture and soft materials (`public/bloom/p/<id>.webp`, 800 x 800): `python soft.py list` prints the 67 ids, `python soft.py sofas 800 40 public/bloom/p/sofas.webp` makes one (about 2 minutes on two cores). All shapes, cloth and materials are made in the code; set `SOFT_CACHE` to a folder that keeps the solved cloth between runs.
