# Antarctica Safari

A 3D zoo safari on Santa's sleigh. Open `index.html` through a web server (it needs the internet once, for three.js and fonts).

- `animals.js`: every creature, its facts, and how it is built from shapes. Add a new animal to `SPECIES`.
- `world.js`: the endless land, the zoo and the North Pole.
- `game.js`: riding, catching, saving, buttons.

Saves: browser storage `antarcticaSafari_v1` plus `antarcticaSafari_v1_backup`, and a per-player copy in the artifact's database.
Loading takes the larger count from every copy, so caught animals are never lost. Keep the keys and the species ids the same.
