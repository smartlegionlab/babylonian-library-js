# babylonian-library-js

[![GitHub stars](https://img.shields.io/github/stars/smartlegionlab/babylonian-library-js?style=social)](https://github.com/smartlegionlab/babylonian-library-js/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/smartlegionlab/babylonian-library-js?style=social)](https://github.com/smartlegionlab/babylonian-library-js/network/members)
[![GitHub top language](https://img.shields.io/github/languages/top/smartlegionlab/babylonian-library-js)](https://github.com/smartlegionlab/babylonian-library-js)
[![GitHub license](https://img.shields.io/github/license/smartlegionlab/babylonian-library-js)](https://github.com/smartlegionlab/babylonian-library-js)

[![Pure JavaScript](https://img.shields.io/badge/pure%20JavaScript-ES%20modules-f7df1e)](https://developer.mozilla.org/docs/Web/JavaScript)
![No dependencies](https://img.shields.io/badge/dependencies-0-00c853)
![No build step](https://img.shields.io/badge/build%20step-none-0d6efd)
![Custom element](https://img.shields.io/badge/element-babylonian--library-b388ff)
![Books](https://img.shields.io/badge/books%20per%20room-640-e0a84e)
![Texts](https://img.shields.io/badge/texts-25%5E1312000-ff7043)
[![Version](https://img.shields.io/badge/version-1.3.0-e0a84e)](https://github.com/smartlegionlab/babylonian-library-js)

A working, infinite **Library of Babel** after Jorge Luis Borges, written in plain JavaScript, CSS and HTML. It ships as one custom element that can be dropped into any page, and every room, shelf, book and page is generated from its coordinates alone.

No framework, no build step, no package manager, no external fonts, no images, no network requests after the files are loaded.

---

## Demo

- Live demo: [https://smartlegionlab.github.io/projects/babylonian-library-js.html](https://smartlegionlab.github.io/projects/babylonian-library-js.html) - live after the first GitHub Pages deployment
- Author site: [smartlegionlab.github.io](https://smartlegionlab.github.io)
- Source and releases: [github.com/smartlegionlab/babylonian-library-js](https://github.com/smartlegionlab/babylonian-library-js)

![The Library of Babel](data/images/babylonian-library.png)

---

## Overview

The library is a lattice of hexagonal galleries. Four walls of every hexagon are covered with books, the other two are corridors. Each book wall has five shelves and each shelf holds thirty-two volumes. Every volume has four hundred and ten pages of three thousand two hundred characters drawn from a configurable alphabet: twenty-five symbols by default, thirty-six in English mode and forty-three in Russian mode.

The important part is that nothing is stored. A hash of the library seed and the room coordinates produces the room, its shelves, the spine colours, every book seed and every character of every page on demand. Rooms are infinite in all horizontal directions and in both vertical directions, and any page is reachable in constant time.

The result is a real library rather than a simulation of one: the same address always gives the same page, addresses can be shared, and each site that embeds the element with its own `seed` gets a different infinite collection with the same geometry.

The room is readable from above as well as from inside. A live hexagon map shows the six walls, the four book walls with shelf marks, the two corridors and the current view; a shelf browser lists all 640 books as a grid; and a 2D view replaces the 3D room with the map and the shelves, which works on narrow portrait screens where a horizontal gallery does not fit.

Clicks do not depend on the browser's 3D hit testing. A pure projection computes the visible polygon of every wall, shelf, book, door and staircase, clips it to the viewport, and resolves the pointer to one explicit intent. The 3D DOM is the painted skin; the projection is the contract.

---

## What is inside one hexagon

| Property            | Value                                        |
|---------------------|----------------------------------------------|
| Walls               | 6, of which 4 hold books and 2 are corridors |
| Shelves per wall    | 5                                            |
| Books per shelf     | 32                                           |
| Books per hexagon   | 640                                          |
| Pages per book      | 410                                          |
| Characters per page | 3200                                         |
| Characters per book | 1,312,000                                    |
| Pages per hexagon   | 262,400                                      |
| Symbols             | 25: 22 letters (a-v), space, comma, period   |
| Distinct texts      | 25^1,312,000, about 10^1,834,097             |

The corridors are opposite each other, so a level is a straight gallery. Stairs in the vestibule lead up and down, and the door axis rotates by sixty degrees per level, which connects the galleries into one three-dimensional lattice instead of parallel lines.

A mirror hangs in every vestibule, as in the story.

### Alphabets

The geometry, the seeds and the addresses are independent of the alphabet. The symbols of the pages are not:

| `alphabet` | Symbols | Set |
| --- | --- | --- |
| `borges` | 25 | 22 Latin letters (a-v), space, comma, period |
| `en` | 36 | a-z, space, `. , ; : ! ? ' " -` |
| `ru` | 43 | 33 Cyrillic letters, space, `. , ; : ! ? - « »` |

```html
<babylonian-library seed="my-site" alphabet="ru"></babylonian-library>
```

The same address in the same copy of the library holds different text under a different alphabet. A deep link carries the alphabet as `a=borges`, `a=en` or `a=ru`, so a shared Russian page opens in Russian even when the embedding page defaults to another alphabet. The About dialog reports the symbol count and the exact number of texts for the active alphabet.

The interface stays English; only the book symbols change.

---

## Getting started

The application is split into modules, so opening `index.html` by double click will not work. Serve the folder over HTTP:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000). Any static server works, GitHub Pages included.

### Controls

| Input                                                 | Action                                      |
|-------------------------------------------------------|---------------------------------------------|
| `A` / `Left`, `D` / `Right`                           | Turn by one wall                            |
| `W` / `Up`                                            | Walk through the door ahead                 |
| `S` / `Down`                                          | Walk back through the opposite door         |
| `Q` / `PageUp`                                        | Climb one level                             |
| `Z` / `PageDown`                                      | Descend one level                           |
| `E`                                                   | Pull a random book from the current hexagon |
| Click a spine                                     | Open that exact book                        |
| Click a shelf                                     | Open the shelf picker on that shelf         |
| Click a book wall between shelves                 | Open the shelf picker on that wall          |
| Click a corridor wall                             | Face the corridor, then click its opening   |
| Click a corridor opening                          | Walk through that corridor                  |
| Click a staircase                                 | Change level                                |
| Click a wall on the hexagon map                   | Face that wall and open its shelves         |
| Click a corridor arrow on the map                 | Walk through that corridor                  |
| `Map`, `Books`, `2D`                              | Full map, shelf grid, flat 2D view          |
| Click the address chip                            | Copy a deep link to the current position    |
| Touch pad, lower left                             | Turn, walk, climb, descend, pull a book     |
| `Left` / `Right`, `PageUp` / `PageDown` in the reader | Turn pages                                  |
| `Esc`                                                 | Close the book, modal or help               |

On touch screens, swiping horizontally turns the room and the touch pad in the lower left handles turning, walking, levels and books. Tapping a corridor wall, a staircase or a shelf works as with a mouse.

The address chip shows the hexagon as `q.r.z`. The hexagon map in the lower right draws the current room from above: gold lines are book walls with shelf marks, broken lines with an outward arrow are corridors, and the arrow from the centre is the current view. The label under the map shows the level and the facing direction. The same numbers always open the same room.

---

## Embedding

Add one module script and one element:

```html
<script type="module" src="/assets/babylonian-library.js"></script>

<babylonian-library
  seed="my-site"
  theme="amber"
  deep-link
  remember>
</babylonian-library>
```

`src/index.js` is the single entry point. It imports the core and the element, registers `<babylonian-library>` once, and exposes `window.BabylonianLibrary`. Styles live inside a shadow root, so the host page cannot break the library and the library cannot break the host page.

The element fills its container and keeps a 16:10 ratio on desktop and 4:5 on narrow screens. Set a width on a wrapper if you need a different footprint.

```css
.my-library {
  width: min(1100px, 100%);
}
```

```html
<div class="my-library">
  <babylonian-library seed="my-site"></babylonian-library>
</div>
```

The library works offline after the module is loaded. There is no telemetry, no remote font and no remote image.

### Attributes

| Attribute   | Default   | Meaning                                                                                    |
|-------------|-----------|--------------------------------------------------------------------------------------------|
| `seed`      | `babylon` | Any string. Changes every book in the library. The geometry stays the same.                |
| `alphabet`  | `borges`  | `borges` (25 symbols), `en` (36) or `ru` (43). Changes the symbols of every page.          |
| `theme`     | `amber`   | `amber` or `blue`. The blue theme reuses the palette of the other SmartLegionLab projects. |
| `quality`   | `high`    | `low` disables dust, grain and lamp flicker. A coarse pointer gets `low` when the attribute is absent. |
| `deep-link` | off       | Keeps `location.hash` in sync with the position, alphabet and open book as `#bbl=...`.     |
| `remember`  | on        | Stores the last room and bookmarks in `localStorage`. `remember="false"` disables it.      |
| `start`     | -         | Fixed start address in the form `q,r,z` or `q.r.z`.                                        |

### Events

All events bubble from the element.

| Event            | Detail                                           |
|------------------|--------------------------------------------------|
| `bbl:roomchange` | `{ room, facing, book, seed, version }`          |
| `bbl:bookopen`   | Same state plus `title`, for example `W2 S4 B17` |
| `bbl:bookclose`  | Current state                                    |
| `bbl:pageturn`   | `{ page, direction }`                            |
| `bbl:bookmark`   | The stored bookmark entry                        |

```js
const library = document.querySelector('babylonian-library');

library.addEventListener('bbl:bookopen', (event) => {
  console.log(event.detail.title, event.detail.book.page);
});
```

### JavaScript API

| Member                    | Description                                                                                   |
|---------------------------|-----------------------------------------------------------------------------------------------|
| `goTo(room, facing)`      | Travel to `{ q, r, z }`, optionally facing a given wall.                                      |
| `openBook(address, page)` | Open `{ wall, shelf, index }` at a page from 1 to 410.                                        |
| `randomBook()`            | Pull a random book from the current room.                                                     |
| `randomRoom()`            | Travel to a random hexagon.                                                                   |
| `getState()`              | Current room, facing and open book.                                                           |
| `getSummary()`            | The Borges numbers used by this build.                                                        |
| `destroy()`               | Stop observers, timers and effects. Call before removing the element if you keep a reference. |
| `seed`                    | Read-only raw seed of the library.                                                            |

A minimal programmatic use:

```js
const library = document.createElement('babylonian-library');
library.setAttribute('seed', 'my-site');
document.body.appendChild(library);

library.goTo({ q: 12, r: -4, z: 3 }, 0);
library.openBook({ wall: 2, shelf: 4, index: 17 }, 233);
```

### Deep links

With `deep-link`, addresses look like this:

```
#bbl=q=12&r=-4&z=3&f=0&a=borges&w=3&s=5&b=18&p=233
```

`w`, `s`, `b` and `p` are one-based, matching the labels printed in the reader. `a` is the alphabet and defaults to `borges` when absent. Opening the link restores the room, the facing, the alphabet and the book. The router validates every field, clamps the page into range and ignores malformed hashes.

The seed is not part of the hash. A link is meaningful inside a library with the same seed.

Enable `deep-link` on one element per page. Two instances with deep links share the same hash and would navigate each other.

---

### Address a text

The About dialog can give any phrase a permanent address: hexagon, wall, shelf, book and page. The same phrase always lands on the same address, because the mapping is a hash and does not depend on the library seed.

This is a mapping, not a search. The page at that address contains other letters: the library already contains every possible page, and no finite search can find a chosen one. The address is a way to give a text a home, not a way to find a text.

The core exposes it directly:

```js
import { textAddress } from './src/core/index.js';

const home = textAddress('the library is infinite');
// { room: { q, r, z }, address: { wall, shelf, index }, page, key }
```

---

## Architecture

```
src/
  core/            pure functions, no DOM, testable on their own
    hash.js        32-bit mixing and the stateless character stream
    alphabet.js    the Borges, English and Russian symbol sets
    coords.js      axial hex coordinates, doors, levels
    model.js       RoomModel, WallModel, ShelfModel, BookModel with lookups
    room.js        room, wall, shelf and book generation
    book.js        pages, lines, random access by page number
    format.js      numbers and addresses
    router.js      encoding and decoding of deep links
    library.js     the public core factory
    index.js       re-exports
  ui/
    styles.js      the whole shadow-root stylesheet
    template.js    markup of the scene, HUD, reader and modals
    projection.js  near-plane-safe wall, shelf and book polygons and hit intents
    room-view.js   turns a room model into 3D wall and book nodes
    palette.js     deterministic spine colours shared by 3D and 2D views
    hexmap.js      the top-down hexagon map as inline SVG
    shelves.js     the wall and shelf picker with a 32-book grid
    effects.js     dust particles and film grain
    component.js   the custom element, interaction queue and commands
  index.js         entry point, registration, global API
```

### Determinism

```text
roomSeed = fmix32(combine(librarySeed, q, r, z))
bookSeed = fmix32(combine(roomSeed, wall, shelf, index))
character i of page p = ALPHABET[fmix32(seed ^ imul((p - 1) * 3200 + i, GOLDEN)) % 25]
```

`fmix32` is the finalizer from MurmurHash3. It is fast, has good avalanche, and needs no state. Because each character is addressed by its absolute index in the book, opening page 410 costs the same as opening page 1. There is no stream to rewind and no cache to warm.

The page is split into forty lines of eighty characters. The text is intentionally uniform over the alphabet, exactly as in the story, so it contains no words. It is a page of the library, not a language model.

Room content is a pure function of the seed and the address. Two browsers in different countries render identical books without exchanging a byte over the network.

### Geometry

The hexagon is a regular hexagon with an apothem of 330 CSS pixels and a side of 381 pixels. Six wall planes are placed at sixty-degree steps around the camera, each rotated to face the centre and translated outward by the apothem. Three walls face the viewer at any time; the rest are hidden to keep the DOM cheap and to avoid perspective artefacts behind the camera.

The camera sits at the centre of the hexagon. The far edge of an adjacent wall lands exactly on the camera plane, which is why a raw CSS 3D hit test produces million-pixel bounding boxes and unreliable clicks. The room therefore has two layers. CSS 3D paints the walls, shelves and spines. A separate projection computes the real visible polygons in screen space, clips them at the near plane and at the viewport, and answers every pointer event. The projection also drives the hover highlight and the tooltip. A click never depends on which transformed plane happens to be on top in the DOM.

Each door wall carries a corridor opening, two staircase buttons and a mirror. Book walls carry five shelves of thirty-two spines. A book click resolves to the exact `{ wall, shelf, index }` address, a shelf click opens that shelf in the picker, a wall click opens the picker for that wall, and a corridor opening walks. The painted 3D nodes are marked as decorative, so the same actions are also available from the map, the shelf picker and the keyboard.

At any level `z`, the doors are on walls `2a` and `2a + 3` where `a = z mod 3`. Walking moves the axial coordinates by the wall direction. Stairs change `z` and rebuild the room, which changes the door axis by sixty degrees. The top-down map projects the six wall directions directly as screen angles, so the arrow in the map and the wall in the 3D room always point the same way. It uses the same door set as the room model and does not keep a second copy of the state.

### Rendering and effects

The scene is CSS 3D, not WebGL. This keeps the painted gradients, lamp light and spine materials cheap at idle. The room is a fixed 1000 by 640 virtual stage scaled to its container by a single `--zoom` factor computed with `ResizeObserver`. The pointer never relies on transformed DOM boxes: it is resolved by the projection described above.

Atmosphere is a canvas layer with additive dust motes, a generated noise tile for film grain and CSS gradients for lamp light, vignette and the mirror. The particle count scales with the area, the device pixel ratio is capped at two, and the animation stops when the tab is hidden. `quality="low"` and `prefers-reduced-motion` remove the effect layers.

The reader fits the page to the card by measuring the page box and choosing a monospace size that keeps eighty columns and forty lines inside it, so a page never scrolls horizontally. Page turns animate the sheet with a short perspective rotation.

### Performance

The interaction layer is pure arithmetic and does not query the DOM. On the development machine in headless Chrome, one projection pass over the 640 books takes about 0.3 to 0.4 ms, a single intent lookup is below 0.01 ms, and building the 640-node 3D room takes about 4 to 6 ms. The browser suite enforces generous budgets so a regression cannot pass silently: room build under 50 ms, projection update under 20 ms, intent lookup under 1 ms.

The projection runs once per room change or turn, not per pointer move. A pointer move resolves one intent against the current region list, which is why hovering and clicking stay responsive while the 3D layer remains purely decorative.

### Storage

`localStorage` holds the last position and the bookmarks per seed and alphabet, plus the preferred 3D or 2D view and the dismissed rotation hint. Failures are ignored, so private browsing and blocked storage do not break navigation.

Bookmarks store the room, the facing, the alphabet, the book address and the page. They are limited to thirty entries and can be cleared from the bookmarks dialog.

---

## Testing

The test suites need `python3`, `google-chrome` and `curl`, and nothing else. There is no test framework and no `node_modules`.

```bash
./tests/run.sh
```

Expected output:

```
core: 27/27 passed, 0 failed
browser: 43/43 passed, 0 failed
```

The script starts a local server on port 8765, runs both pages in headless Chrome and fails when a suite reports a failing test. `PORT` and `BROWSER` can be overridden.

The core suite covers hashing, symbol distribution, all three alphabets, page length, line width, random access against streaming order, page clamping, door geometry, neighbour round trips, gallery projection, room invariants, model lookups, book determinism, address validation, router round trips, phrase addresses and the Borges totals.

The browser suite mounts the element and checks the 640-spine room, turning, walking, walls blocking the walk, corridor openings, shelf and wall pickers, exact front and side book hits, projection invariants for all six facings, projection survival across a turn, a facing change and a resize, the touch pad, the reader, page controls, bookmark toggling and removal, phrase addresses, about links, seed and alphabet changes, projection refresh after a seed change, quality switching, narrow containers, deep links with the alphabet, the `start` attribute, level changes, the hexagon map, the shelf picker, the 2D view, the refusal of a book during a walk, the queue during a turn, the coordinate edge, the rotation hint, the restored corridor view, layout dimensions, page fitting, the performance budget and the absence of runtime errors.

Both suites print a machine-readable summary into the page, which is what the script reads from the headless DOM.

---

## Accessibility

- The host is focusable and labelled as a region. All controls are buttons with labels, and the address, page and room changes are announced through a polite live region.
- The 3D shelves are marked as decorative. Keyboard and screen-reader users open the shelf picker with the `Books` button, choose a wall and a shelf with tabs, and tab through a grid of thirty-two named books per shelf. The `Pull a book` button and the `E` key remain the quick path.
- The hexagon map is inline SVG. Corridors and book walls are buttons with accessible names, reachable with `Tab` and activated with `Enter` or `Space`; the full map also lists every wall as a regular button.
- The reader traps focus, restores the previous focus on close, and announces the page number.
- `Escape` closes the reader and dialogs. Arrow keys turn pages in the reader and turn walls in the room.
- `prefers-reduced-motion` removes dust, grain, lamp flicker, the rotation hint animation and transitions. `quality="low"` does the same regardless of the media query.
- Colours are warm amber on near black, with the muted text kept above 4.5:1 contrast.

## Limits and non-goals

- Full-text search over the library is not implemented and cannot be implemented by enumeration: the number of texts is about 10^1,834,097. The address is the index. A text can be given an address deterministically, but that is a mapping, not a search.
- The camera turns by walls and does not look up or down. The room is a gallery, not a free-roam game.
- The 3D room is designed for a landscape or square container. In a narrow portrait container the camera fits the gallery width instead of cropping it, and the rotation hint offers the 2D view, which is the intended way to browse shelves on a phone held upright.
- Collision, physics, inventory and quests are out of scope.
- Sound is not included, because an embedded element must never autoplay audio.
- The interface is English only. The book text uses the selected alphabet; the default is the 25-symbol Borges set, and `en` and `ru` are available.
- The blue theme changes the interface, not the wood and leather of the room.
- One room creates 640 spine nodes. Only three walls are visible at a time, and low quality removes the effect layers, but very large embeds on very weak devices are better served by a modest container size.

---

## Differences from the neural-network projects

The sibling projects in this account implement neural networks from scratch. This one is deliberately not a neural network. The library is deterministic and exact: learning would add nothing to a space that already contains every book, and a generated page that drifts with training would stop being an address. The interesting engineering here is stateless procedural generation, CSS 3D and an embeddable custom element.

---

## Author

**Alexander Suvorov**

- GitHub: [@smartlegionlab](https://github.com/smartlegionlab)
- Site: [smartlegionlab.github.io](https://smartlegionlab.github.io)
- Repository: [babylonian-library-js](https://github.com/smartlegionlab/babylonian-library-js)
- Live demo: [https://smartlegionlab.github.io/projects/babylonian-library-js.html](https://smartlegionlab.github.io/projects/babylonian-library-js.html)

---

## License

BSD 3-Clause. See [LICENSE](LICENSE).
