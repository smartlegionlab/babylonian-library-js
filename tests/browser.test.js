import '../src/index.js';
import { testAsync, assert, equal, deepEqual, report } from './harness.js';
import { ALPHABETS, textAddress } from '../src/core/index.js';

const errors = [];
window.addEventListener('error', (event) => errors.push(event.message));

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitFor(predicate, label, timeout = 4000) {
  const start = performance.now();
  while (performance.now() - start < timeout) {
    if (predicate()) return;
    await sleep(25);
  }
  throw new Error(`timeout: ${label}`);
}

function keys(element, key) {
  element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, composed: true }));
}

function clickNode(node) {
  node.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
}

function sceneRegion(element, predicate) {
  const projection = element._projection;
  if (!projection) return null;
  const region = projection.regions.find(predicate);
  if (!region || !region.points.length) return null;
  const localX = region.points.reduce((sum, point) => sum + point.x, 0) / region.points.length;
  const localY = region.points.reduce((sum, point) => sum + point.y, 0) / region.points.length;
  const stage = element.shadowRoot.querySelector('.stage').getBoundingClientRect();
  return { region, localX, localY, x: stage.left + localX, y: stage.top + localY };
}

function clickScene(element, point) {
  const hit = element.shadowRoot.querySelector('[data-field="hit-layer"]');
  hit.dispatchEvent(new MouseEvent('click', {
    bubbles: true, composed: true, clientX: point.x, clientY: point.y,
  }));
}

function mount(attributes = {}) {
  const element = document.createElement('babylonian-library');
  element.setAttribute('seed', attributes.seed || 'browser-tests');
  element.setAttribute('quality', 'low');
  element.setAttribute('remember', 'false');
  for (const [name, value] of Object.entries(attributes)) {
    if (name === 'seed') continue;
    element.setAttribute(name, value);
  }
  document.body.appendChild(element);
  return element;
}

const library = mount();
const shadow = library.shadowRoot;

await testAsync('component: mounts full hexagon', async () => {
  await waitFor(() => shadow.querySelectorAll('.book').length === 640, 'books rendered');
  equal(shadow.querySelectorAll('.wall').length, 6, 'walls');
  equal(shadow.querySelectorAll('.wall.is-door').length, 2, 'door walls');
  equal(shadow.querySelectorAll('.wall.is-books').length, 4, 'book walls');
  equal(shadow.querySelectorAll('.shelf').length, 20, 'shelves');
  equal(shadow.querySelector('[data-field="address"]').textContent, '0.0.0', 'address chip');
  equal(shadow.querySelector('[data-field="gallery"]').textContent, 'ground level | facing north-east | corridor east/west', 'gallery chip');
  equal(library.getAttribute('role'), 'region', 'host role');
  equal(library.getState().facing, 1, 'starts facing a book wall');
});

await testAsync('component: public api and summary', async () => {
  const summary = library.getSummary();
  equal(summary.booksPerRoom, 640, 'summary books');
  equal(summary.magnitudeExponent, 1834097, 'summary exponent');
  const state = library.getState();
  equal(state.room.q, 0, 'state q');
  equal(state.version, '1.3.0', 'version');
});

await testAsync('component: a stored corridor view reloads facing books', async () => {
  try {
    window.localStorage.setItem('bbl:last:remember-tests:borges', JSON.stringify({ q: 4, r: 5, z: 0, f: 0 }));
  } catch (error) { /* storage is optional */ }
  const remembered = mount({ seed: 'remember-tests', remember: 'true' });
  equal(remembered.getState().facing, 1, 'corridor facing replaced by a book wall');
  equal(remembered.getState().room.q, 4, 'stored room kept');
  remembered.destroy();
  remembered.remove();
  try { window.localStorage.removeItem('bbl:last:remember-tests:borges'); } catch (error) { /* storage is optional */ }
});

await testAsync('component: turning rotates three visible walls', async () => {
  keys(library, 'd');
  await waitFor(() => library.getState().facing === 2, 'facing turned');
  await sleep(520);
  equal(shadow.querySelectorAll('.wall.is-hidden').length, 3, 'hidden walls');
  equal(shadow.querySelector('.world').style.getPropertyValue('--yaw').trim(), '60deg', 'yaw');
});

await testAsync('component: walking crosses into the next hexagon', async () => {
  let changes = 0;
  library.addEventListener('bbl:roomchange', () => { changes += 1; });
  library.goTo({ q: 0, r: 0, z: 0 }, 0);
  await waitFor(() => library.getState().facing === 0, 'facing corridor');
  await sleep(700);
  keys(library, 'w');
  await waitFor(() => library.getState().room.q === 1, 'walked east');
  await waitFor(() => shadow.querySelector('[data-field="address"]').textContent === '1.0.0', 'address updated');
  assert(changes >= 1, 'roomchange event');
});

await testAsync('component: a book wall blocks the walk', async () => {
  await sleep(420);
  keys(library, 'd');
  await waitFor(() => library.getState().facing === 1, 'facing book wall');
  await sleep(500);
  const before = library.getState().room;
  keys(library, 'w');
  await sleep(120);
  equal(library.getState().room.q, before.q, 'did not move');
  assert(shadow.querySelector('.toast').classList.contains('is-visible'), 'toast shown');
});

await testAsync('component: touch pad turns, walks and pulls books', async () => {
  library.goTo({ q: 0, r: 0, z: 0 }, 0);
  await sleep(750);
  shadow.querySelector('[data-action="turn-left"]').click();
  await waitFor(() => library.getState().facing === 5, 'pad turn left');
  await sleep(500);
  shadow.querySelector('[data-action="turn-right"]').click();
  await waitFor(() => library.getState().facing === 0, 'pad turn right');
  await sleep(500);
  shadow.querySelector('[data-action="walk"]').click();
  await waitFor(() => library.getState().room.q === 1, 'pad walk');
  await sleep(450);
  shadow.querySelector('[data-action="book"]').click();
  await waitFor(() => shadow.querySelector('.reader').hidden === false, 'pad book');
  keys(library, 'Escape');
  await waitFor(() => shadow.querySelector('.reader').hidden === true, 'pad reader closed');
});

await testAsync('component: clicking a corridor opening walks through it', async () => {
  library.goTo({ q: 1, r: 0, z: 0 }, 0);
  await sleep(900);
  const door = sceneRegion(library, (region) => region.type === 'door');
  assert(door, 'corridor opening is projected');
  clickScene(library, door);
  await waitFor(() => library.getState().room.q === 2, 'walked through the corridor opening');
  await sleep(450);
  equal(shadow.querySelector('.reader').hidden, true, 'no reader from a door');
});

await testAsync('component: clicking a shelf opens the shelf picker', async () => {
  library.goTo({ q: 2, r: 0, z: 0 }, 1);
  await sleep(900);
  const shelf = sceneRegion(library, (region) => region.type === 'shelf' && region.wall === 1 && region.shelf === 2);
  assert(shelf, 'shelf region projected');
  clickScene(library, shelf);
  await waitFor(() => !shadow.querySelector('[data-modal="shelves"]').hidden, 'shelves modal from a shelf');
  assert(shadow.querySelector('[data-shelf-level="2"]').classList.contains('is-active'), 'clicked shelf is active');
  shadow.querySelector('[data-modal="shelves"] [data-action="modal-close"]').click();
  await waitFor(() => shadow.querySelector('[data-modal="shelves"]').hidden, 'shelves modal closed');

  library._executeIntent({ type: 'wall', kind: 'books', wall: 1 });
  await waitFor(() => !shadow.querySelector('[data-modal="shelves"]').hidden, 'shelves modal from a wall');
  shadow.querySelector('[data-modal="shelves"] [data-action="modal-close"]').click();
  await waitFor(() => shadow.querySelector('[data-modal="shelves"]').hidden, 'wall shelves modal closed');
});

await testAsync('component: hit layer opens the exact front and side books', async () => {
  library.goTo({ q: 0, r: 0, z: 0 }, 1);
  await sleep(1000);
  const front = sceneRegion(library, (region) => region.type === 'book'
    && region.wall === 1 && region.shelf === 0 && region.index === 0);
  assert(front, 'front book projected');
  clickScene(library, front);
  await waitFor(() => shadow.querySelector('.reader').hidden === false, 'front hit opens reader');
  equal(shadow.querySelector('[data-field="book-title"]').textContent, 'Book W2 S1 B1', 'front hit exact book');
  keys(library, 'Escape');
  await waitFor(() => shadow.querySelector('.reader').hidden === true, 'front hit reader closed');

  const side = sceneRegion(library, (region) => region.type === 'book' && region.wall === 2
    && region.points.every((point) => point.x > 3 && point.y > 3));
  assert(side, 'side book projected');
  clickScene(library, side);
  await waitFor(() => shadow.querySelector('.reader').hidden === false, 'side hit opens reader');
  deepEqual(library.getState().book.address, {
    wall: side.region.wall,
    shelf: side.region.shelf,
    index: side.region.index,
  }, 'side hit exact book');
  equal(library.getState().facing, side.region.wall, 'side hit faces its wall');
  keys(library, 'Escape');
  await waitFor(() => shadow.querySelector('.reader').hidden === true, 'side hit reader closed');
});

await testAsync('projection: every visible book keeps a finite exact region', async () => {
  const { RoomProjection } = await import('../src/ui/projection.js');
  const room = library._room;
  for (let facing = 0; facing < 6; facing += 1) {
    const projection = new RoomProjection({ width: 735, height: 459, zoom: 0.735, perspectiveY: 342.1 });
    projection.update(room, facing);
    assert(projection.regions.length > 0, `facing ${facing} regions`);
    for (const wall of projection.walls) {
      for (const point of wall.polygon) {
        assert(Number.isFinite(point.x) && Number.isFinite(point.y), `finite wall ${facing}`);
        assert(point.x >= -0.01 && point.x <= 735.01 && point.y >= -0.01 && point.y <= 459.01, 'wall clipped to the stage');
      }
    }
    const books = projection.regions.filter((region) => region.type === 'book'
      && region.bounds.maxX - region.bounds.minX >= 5
      && region.bounds.maxY - region.bounds.minY >= 5);
    assert(books.length > 0, `facing ${facing} visible books`);
    const frontWall = projection.walls.find((wall) => wall.index === facing);
    for (const book of books) {
      const x = book.points.reduce((sum, point) => sum + point.x, 0) / book.points.length;
      const y = book.points.reduce((sum, point) => sum + point.y, 0) / book.points.length;
      const hit = projection.intentAt(x, y);
      assert(hit && hit.type === 'book', `facing ${facing} book ${book.label} has a book region`);
      if (frontWall && frontWall.kind === 'books' && book.wall === facing) {
        assert(hit.wall === book.wall && hit.shelf === book.shelf && hit.index === book.index,
          `facing ${facing} front book ${book.label}`);
      }
    }
  }
});

await testAsync('projection: a seed change rebuilds the book layouts', async () => {
  await sleep(300);
  library.goTo({ q: 0, r: 0, z: 0 }, 1);
  await sleep(900);
  library.setAttribute('seed', 'browser-tests-seed');
  await waitFor(() => library.getState().seed === 'browser-tests-seed', 'new seed active');
  await sleep(120);
  const projection = library._projection;
  const book = projection.regions.find((region) => region.type === 'book'
    && region.wall === 1 && region.shelf === 0 && region.index === 0);
  assert(book, 'seed book region');
  const x = book.points.reduce((sum, point) => sum + point.x, 0) / book.points.length;
  const y = book.points.reduce((sum, point) => sum + point.y, 0) / book.points.length;
  const hit = projection.intentAt(x, y);
  assert(hit && hit.label === book.label, 'seed book hit follows the new layout');
  const stage = shadow.querySelector('.stage').getBoundingClientRect();
  shadow.querySelector('[data-field="hit-layer"]').dispatchEvent(new MouseEvent('click', {
    bubbles: true, composed: true, clientX: stage.left + x, clientY: stage.top + y,
  }));
  await waitFor(() => shadow.querySelector('.reader').hidden === false, 'seed book opens');
  deepEqual(library.getState().book.address, { wall: 1, shelf: 0, index: 0 }, 'seed book exact');
  keys(library, 'Escape');
  await waitFor(() => shadow.querySelector('.reader').hidden === true, 'seed reader closed');
  library.setAttribute('seed', 'browser-tests');
  await waitFor(() => library.getState().seed === 'browser-tests', 'test seed restored');
  await sleep(100);
});

await testAsync('projection: survives a turn', async () => {
  await sleep(300);
  library.goTo({ q: 0, r: 0, z: 0 }, 1);
  await sleep(900);
  assert(library._projection.regions.length > 0, 'projection before the turn');
  const beforeY = library._perspectiveY;
  library._turn(1);
  assert(Number.isFinite(library._perspectiveY) && library._perspectiveY > 100 && library._perspectiveY < 800,
    'calibration survives the transition');
  assert(Math.abs(library._perspectiveY - beforeY) < 1, 'cached calibration is reused');
  assert(library._projection.regions.length > 0, 'projection during the turn');
  await sleep(800);
  const projection = library._projection;
  assert(projection.regions.length > 0, 'projection after the turn');
  assert(Number.isFinite(projection.perspectiveY) && projection.perspectiveY > 100 && projection.perspectiveY < 800,
    'perspective after the turn');
  assert(projection.intentAt(projection.width / 2, projection.height / 2), 'centre intent after the turn');
  const facing = library.getState().facing;
  const book = projection.regions.find((region) => region.type === 'book' && region.wall === facing);
  assert(book, 'book on the new front wall');
  const x = book.points.reduce((sum, point) => sum + point.x, 0) / book.points.length;
  const y = book.points.reduce((sum, point) => sum + point.y, 0) / book.points.length;
  const stage = shadow.querySelector('.stage').getBoundingClientRect();
  shadow.querySelector('[data-field="hit-layer"]').dispatchEvent(new MouseEvent('click', {
    bubbles: true, composed: true, clientX: stage.left + x, clientY: stage.top + y,
  }));
  await waitFor(() => shadow.querySelector('.reader').hidden === false, 'turn book opened');
  deepEqual(library.getState().book.address, {
    wall: book.wall, shelf: book.shelf, index: book.index,
  }, 'turn book exact');
  keys(library, 'Escape');
  await waitFor(() => shadow.querySelector('.reader').hidden === true, 'turn reader closed');
});

await testAsync('projection: survives a facing change', async () => {
  await sleep(300);
  library.goTo({ q: 0, r: 0, z: 0 }, 1);
  await sleep(900);
  const beforeY = library._perspectiveY;
  const opened = library.openBook({ wall: 2, shelf: 0, index: 0 }, 1);
  equal(opened, true, 'book on another wall opened');
  assert(Math.abs(library._perspectiveY - beforeY) < 1, 'calibration reused during the facing change');
  assert(library._projection.regions.length > 0, 'projection during the facing change');
  await sleep(800);
  const projection = library._projection;
  assert(projection.regions.length > 0, 'projection after the facing change');
  assert(Number.isFinite(projection.perspectiveY) && projection.perspectiveY > 100 && projection.perspectiveY < 800,
    'perspective after the facing change');
  assert(projection.intentAt(projection.width / 2, projection.height / 2), 'centre intent after the facing change');
  equal(library.getState().facing, 2, 'facing follows the book wall');
  keys(library, 'Escape');
  await waitFor(() => shadow.querySelector('.reader').hidden === true, 'facing reader closed');
});

await testAsync('projection: recalibrates on resize', async () => {
  await sleep(300);
  library.goTo({ q: 0, r: 0, z: 0 }, 1);
  await sleep(900);
  library.style.width = '500px';
  library.style.height = '500px';
  await sleep(300);
  const projection = library._projection;
  assert(projection.regions.length > 0, 'projection after resize');
  assert(Number.isFinite(projection.perspectiveY) && projection.perspectiveY > 100 && projection.perspectiveY < 800,
    'perspective after resize');
  assert(projection.intentAt(projection.width / 2, projection.height / 2), 'centre intent after resize');
  library.style.width = '';
  library.style.height = '';
  await sleep(300);
  assert(library._projection.regions.length > 0, 'projection after restoring the size');
});

await testAsync('performance: room build and projection stay in budget', async () => {
  const { buildRoom } = await import('../src/ui/room-view.js');
  const projection = library._projection;
  const buildStart = performance.now();
  for (let index = 0; index < 5; index += 1) buildRoom(library._room);
  const buildPer = (performance.now() - buildStart) / 5;
  assert(buildPer < 50, `room build ${buildPer.toFixed(2)}ms`);
  const projectionStart = performance.now();
  for (let index = 0; index < 20; index += 1) projection.update(library._room, library._facing);
  const projectionPer = (performance.now() - projectionStart) / 20;
  assert(projectionPer < 20, `projection update ${projectionPer.toFixed(2)}ms`);
  const hitStart = performance.now();
  for (let index = 0; index < 2000; index += 1) {
    projection.intentAt((index * 37) % projection.width, (index * 53) % projection.height);
  }
  const hitPer = (performance.now() - hitStart) / 2000;
  assert(hitPer < 1, `intent lookup ${hitPer.toFixed(4)}ms`);
});

await testAsync('component: a click during a turn is queued', async () => {
  await sleep(300);
  const before = library.getState().facing;
  library._turn(1);
  const intent = { type: 'shelf', wall: 1, shelf: 0 };
  library._dispatchIntent(intent);
  assert(library._pendingIntent, 'intent queued while turning');
  await waitFor(() => !library._busy, 'turn finished');
  assert(library.getState().facing !== before, 'turned');
  await waitFor(() => !shadow.querySelector('[data-modal="shelves"]').hidden, 'queued shelf opened');
  shadow.querySelector('[data-modal="shelves"] [data-action="modal-close"]').click();
  await waitFor(() => shadow.querySelector('[data-modal="shelves"]').hidden, 'queued modal closed');
});

await testAsync('component: clicking a spine opens the reader', async () => {
  const bookNode = shadow.querySelector('.book[data-wall="1"]');
  const label = bookNode.dataset.label;
  bookNode.click();
  await waitFor(() => shadow.querySelector('.reader').hidden === false, 'reader open');
  const text = shadow.querySelector('[data-field="page-text"]').textContent;
  equal(text.length, 3239, 'page characters plus line breaks');
  equal(text.split('\n').length, 40, 'page lines');
  equal(shadow.querySelector('[data-field="page-count"]').textContent, '1 / 410', 'page counter');
  equal(shadow.querySelector('[data-field="book-title"]').textContent, `Book ${label}`, 'book title');
  assert(shadow.querySelector('.reader-card').getAttribute('aria-label').includes('1 of 410'), 'reader label');
});

await testAsync('component: page controls render new text', async () => {
  const first = shadow.querySelector('[data-field="page-text"]').textContent;
  shadow.querySelector('[data-action="page-next"]').click();
  await waitFor(() => shadow.querySelector('[data-field="page-count"]').textContent === '2 / 410', 'page 2');
  const second = shadow.querySelector('[data-field="page-text"]').textContent;
  assert(first !== second, 'page text changes');
  equal(second.length, 3239, 'page 2 length');
  shadow.querySelector('[data-field="page-input"]').value = '410';
  shadow.querySelector('[data-field="page-input"]').dispatchEvent(new Event('change'));
  await waitFor(() => shadow.querySelector('[data-field="page-count"]').textContent === '410 / 410', 'jump to 410');
  assert(shadow.querySelector('[data-action="page-next"]').disabled, 'next disabled at end');
  equal(library.getState().book.page, 410, 'state page');
});

await testAsync('component: escape closes the reader', async () => {
  keys(library, 'Escape');
  await waitFor(() => shadow.querySelector('.reader').hidden === true, 'reader closed');
  equal(library.getState().book, null, 'state book cleared');
});

await testAsync('component: bookmark toggles and removal', async () => {
  shadow.querySelector('[data-action="book"]').click();
  await waitFor(() => shadow.querySelector('.reader').hidden === false, 'reader reopened');
  const button = shadow.querySelector('[data-action="bookmark"]');
  button.click();
  await waitFor(() => button.textContent === 'Remove bookmark', 'bookmark active');
  equal(button.dataset.active, 'true', 'active flag');
  button.click();
  await waitFor(() => button.textContent === 'Bookmark', 'bookmark removed by toggle');
  equal(shadow.querySelectorAll('[data-bookmark]').length, 0, 'nothing stored');
  button.click();
  await waitFor(() => button.textContent === 'Remove bookmark', 'bookmark active again');
  keys(library, 'Escape');
  await waitFor(() => shadow.querySelector('.reader').hidden === true, 'reader closed before bookmarks');
  shadow.querySelector('[data-action="bookmarks"]').click();
  await waitFor(() => !shadow.querySelector('[data-modal="bookmarks"]').hidden, 'bookmarks modal');
  equal(shadow.querySelectorAll('[data-bookmark]').length, 1, 'one stored bookmark');
  const row = shadow.querySelector('.bookmark-row');
  const entryRect = row.querySelector('[data-bookmark]').getBoundingClientRect();
  const removeRect = row.querySelector('[data-remove-bookmark]').getBoundingClientRect();
  assert(removeRect.width > 20 && removeRect.width < 48, `remove width ${removeRect.width}`);
  assert(entryRect.width > removeRect.width * 2, 'entry is wider than the remove button');
  shadow.querySelector('[data-remove-bookmark="0"]').click();
  await waitFor(() => shadow.querySelectorAll('[data-bookmark]').length === 0, 'single bookmark removed');
  shadow.querySelector('[data-action="modal-close"]').click();
  await waitFor(() => shadow.querySelector('[data-modal="bookmarks"]').hidden, 'modal closed before book');
  shadow.querySelector('[data-action="book"]').click();
  await waitFor(() => shadow.querySelector('.reader').hidden === false, 'reader for clear all');
  shadow.querySelector('[data-action="bookmark"]').click();
  keys(library, 'Escape');
  await waitFor(() => shadow.querySelector('.reader').hidden === true, 'reader closed after clear setup');
  shadow.querySelector('[data-action="bookmarks"]').click();
  await waitFor(() => !shadow.querySelector('[data-modal="bookmarks"]').hidden, 'bookmarks modal again');
  shadow.querySelector('[data-action="clear-bookmarks"]').click();
  equal(shadow.querySelectorAll('[data-bookmark]').length, 0, 'bookmarks cleared');
  shadow.querySelector('[data-action="modal-close"]').click();
});

await testAsync('component: seed changes every book', async () => {
  library.goTo({ q: 0, r: 0, z: 0 }, 1);
  await sleep(750);
  shadow.querySelector('.book[data-wall="1"][data-shelf="0"][data-index="0"]').click();
  await waitFor(() => shadow.querySelector('.reader').hidden === false, 'seed book open');
  const before = shadow.querySelector('[data-field="page-text"]').textContent;
  library.setAttribute('seed', 'browser-tests-2');
  await waitFor(() => shadow.querySelector('.reader').hidden === true, 'seed closed reader');
  shadow.querySelector('.book[data-wall="1"][data-shelf="0"][data-index="0"]').click();
  await waitFor(() => shadow.querySelector('.reader').hidden === false, 'seed book reopened');
  const after = shadow.querySelector('[data-field="page-text"]').textContent;
  assert(before !== after, 'different text for another seed');
  equal(shadow.querySelectorAll('.book').length, 640, 'room rebuilt');
  keys(library, 'Escape');
  await waitFor(() => shadow.querySelector('.reader').hidden === true, 'seed reader closed');
  library.setAttribute('seed', 'browser-tests');
  await sleep(60);
});

await testAsync('component: alphabet modes change book symbols', async () => {
  library.setAttribute('alphabet', 'ru');
  await waitFor(() => library.getState().alphabet === 'ru', 'russian alphabet active');
  await waitFor(() => shadow.querySelectorAll('.book').length === 640, 'russian room rendered');
  shadow.querySelector('.book[data-wall="1"]').click();
  await waitFor(() => shadow.querySelector('.reader').hidden === false, 'russian reader open');
  const text = shadow.querySelector('[data-field="page-text"]').textContent.split('\n').join('');
  assert(/[а-яё]/i.test(text), 'cyrillic page text');
  for (const symbol of text) assert(ALPHABETS.ru.includes(symbol), `russian symbol ${symbol}`);
  shadow.querySelector('[data-action="about"]').click();
  await waitFor(() => !shadow.querySelector('[data-modal="about"]').hidden, 'about in russian mode');
  equal(shadow.querySelector('[data-field="about-symbols"]').textContent, '43', 'russian symbol count in about');
  equal(shadow.querySelector('[data-field="about-alphabet"]').textContent, 'Russian', 'russian alphabet label');
  shadow.querySelector('[data-action="modal-close"]').click();
  keys(library, 'Escape');
  await waitFor(() => shadow.querySelector('.reader').hidden === true, 'russian reader closed');
  library.setAttribute('alphabet', 'borges');
  await waitFor(() => library.getState().alphabet === 'borges', 'borges alphabet restored');
  await sleep(100);
});

await testAsync('component: low quality hides the grain', async () => {
  const grain = shadow.querySelector('.grain');
  equal(getComputedStyle(grain).display, 'none', 'grain hidden');
  library.setAttribute('quality', 'high');
  await sleep(80);
  assert(getComputedStyle(grain).display !== 'none', 'grain visible');
  library.setAttribute('quality', 'low');
  await sleep(80);
  equal(getComputedStyle(grain).display, 'none', 'grain hidden again');
});

await testAsync('layout: narrow container keeps spines visible', async () => {
  library.style.width = '390px';
  library.style.height = '480px';
  await sleep(200);
  const zoom = Number.parseFloat(getComputedStyle(library).getPropertyValue('--zoom'));
  assert(zoom > 0.3 && zoom < 1.9, `narrow zoom ${zoom}`);
  const spine = shadow.querySelector('.book[data-wall="1"]').getBoundingClientRect();
  assert(spine.width > 2 && spine.height > 10, 'spine visible when narrow');
  library.style.width = '';
  library.style.height = '';
  await sleep(150);
});

await testAsync('component: deep link follows navigation', async () => {
  library.setAttribute('deep-link', '');
  keys(library, 'q');
  await waitFor(() => library.getState().room.z === 1, 'climbed');
  await sleep(100);
  const hash = window.location.hash;
  const state = library.getState();
  assert(hash.startsWith('#bbl='), 'hash prefix');
  assert(hash.includes(`q=${state.room.q}`) && hash.includes(`r=${state.room.r}`), 'hash room');
  assert(hash.includes('z=1'), 'hash level');
  assert(hash.includes('f=3'), 'hash facing');
});

await testAsync('component: start attribute opens a fixed room', async () => {
  const fixed = mount({ start: '3,-2,1' });
  await waitFor(() => fixed.shadowRoot.querySelectorAll('.book').length === 640, 'fixed room');
  equal(fixed.shadowRoot.querySelector('[data-field="address"]').textContent, '3.-2.1', 'start address');
  equal(fixed.getState().facing, 3, 'start facing');
  fixed.destroy();
  fixed.remove();
});

await testAsync('component: levels rotate the gallery axis', async () => {
  const state = library.getState();
  assert(state.room.z === 1, 'on level 1');
  equal(state.facing, 3, 'facing after stairs sits before a book wall');
  const doors = Array.from(shadow.querySelectorAll('.wall.is-door')).map((wall) => wall.dataset.wall);
  equal(doors.sort().join(','), '2,5', 'doors on level 1');
});

await testAsync('map: shows the hexagon, walls and corridors', async () => {
  await sleep(600);
  library.goTo({ q: 0, r: 0, z: 0 }, 1);
  await sleep(800);
  const map = shadow.querySelector('[data-field="map"]');
  const svg = map.querySelector('svg');
  assert(svg, 'compact hexagon map rendered');
  equal(map.querySelectorAll('.map-hit').length, 6, 'six clickable walls');
  equal(map.querySelectorAll('.map-books').length, 4, 'four book walls');
  equal(map.querySelectorAll('.map-door').length, 2, 'two corridors');
  equal(map.querySelectorAll('.map-facing-arrow').length, 1, 'view arrow');
  const rect = map.getBoundingClientRect();
  assert(rect.width > 80 && rect.height > 60, `map size ${rect.width}x${rect.height}`);
  const walkHit = map.querySelector('[data-action="map-walk"][data-wall="0"]');
  assert(walkHit, 'map walk hit');
  clickNode(walkHit);
  await waitFor(() => library.getState().room.q === 1, 'map corridor walks east');
  await sleep(600);
});

await testAsync('map: shelves picker lists every wall, shelf and book', async () => {
  library.goTo({ q: 0, r: 0, z: 0 }, 1);
  await sleep(800);
  shadow.querySelector('.map-tool[data-action="shelves"]').click();
  await waitFor(() => !shadow.querySelector('[data-modal="shelves"]').hidden, 'shelves modal');
  const picker = shadow.querySelector('[data-field="shelf-picker"]');
  equal(picker.querySelectorAll('[data-shelf-wall]').length, 4, 'four wall tabs');
  equal(picker.querySelectorAll('[data-shelf-level]').length, 5, 'five shelf tabs');
  equal(picker.querySelectorAll('[data-open-book]').length, 32, 'thirty-two books');
  clickNode(picker.querySelector('[data-shelf-wall="2"]'));
  await waitFor(() => shadow.querySelector('[data-shelf-wall="2"]').classList.contains('is-active'), 'wall tab');
  clickNode(shadow.querySelector('[data-shelf-level="4"]'));
  await waitFor(() => shadow.querySelector('[data-shelf-level="4"]').classList.contains('is-active'), 'shelf tab');
  const foot = shadow.querySelector('[data-field="shelf-picker"] .picker-foot');
  assert(foot.textContent.includes('Wall 3') && foot.textContent.includes('shelf 5'), `picker foot ${foot.textContent}`);
  clickNode(shadow.querySelector('[data-field="shelf-picker"] [data-open-book]'));
  await waitFor(() => shadow.querySelector('.reader').hidden === false, 'picker book opened');
  const state = library.getState();
  deepEqual(state.book.address, { wall: 2, shelf: 4, index: 0 }, 'picker book address');
  equal(state.book.page, 1, 'picker book page');
  assert(shadow.querySelector('[data-modal="shelves"]').hidden, 'modal closes for the reader');
  keys(library, 'Escape');
  await waitFor(() => shadow.querySelector('.reader').hidden === true, 'picker reader closed');
});

await testAsync('component: 2D view shows the map and the shelves', async () => {
  const toggle = shadow.querySelector('.map-tool[data-action="toggle-2d"]');
  toggle.click();
  await sleep(80);
  assert(shadow.querySelector('.shell').classList.contains('is-flat'), 'flat mode');
  equal(getComputedStyle(shadow.querySelector('.stage')).display, 'none', 'stage hidden');
  assert(shadow.querySelector('[data-field="flat-map"] svg'), 'large flat map');
  equal(shadow.querySelectorAll('[data-field="flat-picker"] [data-open-book]').length, 32, 'flat shelves');
  assert(shadow.querySelector('[data-field="map"] svg'), 'compact map still mounted');
  clickNode(shadow.querySelector('[data-field="flat-picker"] [data-open-book]'));
  await waitFor(() => shadow.querySelector('.reader').hidden === false, 'flat picker book');
  assert(library.getState().book, 'flat book state');
  keys(library, 'Escape');
  await waitFor(() => shadow.querySelector('.reader').hidden === true, 'flat reader closed');
  shadow.querySelector('.flat-actions [data-action="toggle-2d"]').click();
  await sleep(80);
  assert(!shadow.querySelector('.shell').classList.contains('is-flat'), 'back to 3D');
  assert(getComputedStyle(shadow.querySelector('.stage')).display !== 'none', 'stage visible');
});

await testAsync('component: refuses a book while a step is in progress', async () => {
  library.goTo({ q: 0, r: 0, z: 0 }, 1);
  const accepted = library.openBook({ wall: 1, shelf: 0, index: 0 }, 1);
  equal(accepted, false, 'book refused during transition');
  assert(shadow.querySelector('.toast').classList.contains('is-visible'), 'toast explains');
  await sleep(800);
  const after = library.openBook({ wall: 1, shelf: 0, index: 0 }, 1);
  equal(after, true, 'book accepted when idle');
  keys(library, 'Escape');
  await waitFor(() => shadow.querySelector('.reader').hidden === true, 'guard reader closed');
});

await testAsync('component: walking stops at the coordinate limit', async () => {
  library.goTo({ q: 1000000, r: 0, z: 0 }, 0);
  await sleep(800);
  equal(library.getState().room.q, 1000000, 'edge room reached');
  keys(library, 'w');
  await sleep(160);
  equal(library.getState().room.q, 1000000, 'did not leave the addressable range');
  assert(shadow.querySelector('.toast').textContent.includes('edge'), 'edge toast');
  library.goTo({ q: 0, r: 0, z: 0 }, 1);
  await sleep(800);
});

await testAsync('component: rotation hint can be dismissed', async () => {
  const hint = shadow.querySelector('[data-field="rotate-hint"]');
  assert(hint, 'hint exists');
  assert(hint.querySelector('.rotate-phone'), 'animated phone');
  clickNode(hint.querySelector('[data-action="dismiss-rotate"]'));
  assert(hint.classList.contains('is-dismissed'), 'hint dismissed');
  try { window.localStorage.setItem('bbl:rotate-hint', '0'); } catch (error) { /* storage is optional */ }
});

await testAsync('component: deep link carries the alphabet', async () => {
  library.setAttribute('deep-link', '');
  library.goTo({ q: 2, r: -1, z: 0 }, 1);
  await sleep(800);
  keys(library, 'q');
  await waitFor(() => library.getState().room.z === 1, 'climb for alphabet link');
  await sleep(800);
  assert(window.location.hash.includes('a=borges'), 'borges alphabet in the hash');
  library.setAttribute('alphabet', 'ru');
  await waitFor(() => library.getState().alphabet === 'ru', 'russian alphabet active');
  await sleep(80);
  assert(window.location.hash.includes('a=ru'), 'russian alphabet in the hash');
  library.setAttribute('alphabet', 'borges');
  await waitFor(() => library.getState().alphabet === 'borges', 'borges alphabet restored');
  await sleep(80);
});

await testAsync('component: deep link restores the alphabet on mount', async () => {
  window.location.hash = '#bbl=q=1&r=2&z=0&f=1&a=ru';
  const linked = mount({ 'deep-link': '' });
  await waitFor(() => linked.shadowRoot.querySelectorAll('.book').length === 640, 'linked room');
  equal(linked.getState().alphabet, 'ru', 'restored alphabet');
  equal(linked.shadowRoot.querySelector('[data-field="address"]').textContent, '1.2.0', 'restored room');
  linked.destroy();
  linked.remove();
  window.location.hash = '';
  await sleep(120);
  library.setAttribute('alphabet', 'borges');
  await sleep(80);
});

await testAsync('component: address chip is a copy button', async () => {
  const chip = shadow.querySelector('.chip');
  equal(chip.tagName, 'BUTTON', 'chip is a button');
  equal(chip.dataset.action, 'copy-address', 'copy action');
});

await testAsync('component: addresses a phrase and opens it', async () => {
  await sleep(600);
  const phrase = 'the library is infinite';
  const expected = textAddress(phrase);
  shadow.querySelector('[data-action="about"]').click();
  await waitFor(() => !shadow.querySelector('[data-modal="about"]').hidden, 'about modal');
  const input = shadow.querySelector('[data-field="text-input"]');
  input.value = phrase;
  shadow.querySelector('[data-action="address-text"]').click();
  const result = shadow.querySelector('[data-field="text-result"]').textContent;
  assert(result.includes(`hex ${expected.room.q}.${expected.room.r}.${expected.room.z}`), 'phrase address text');
  assert(result.includes(`page ${expected.page}`), 'phrase page text');
  const openButton = shadow.querySelector('[data-action="open-text-address"]');
  assert(!openButton.hidden, 'open phrase page button');
  openButton.click();
  await waitFor(() => shadow.querySelector('.reader').hidden === false, 'phrase reader open');
  const state = library.getState();
  deepEqual(state.room, expected.room, 'phrase room');
  deepEqual(state.book.address, expected.address, 'phrase book');
  equal(state.book.page, expected.page, 'phrase page');
  keys(library, 'Escape');
  await waitFor(() => shadow.querySelector('.reader').hidden === true, 'phrase reader closed');
});

await testAsync('component: goes to typed coordinates in one step', async () => {
  await sleep(400);
  shadow.querySelector('[data-action="goto"]').click();
  await waitFor(() => !shadow.querySelector('[data-modal="goto"]').hidden, 'goto modal');
  const input = shadow.querySelector('[data-field="goto-input"]');
  input.value = '5, -3, 2';
  shadow.querySelector('[data-action="goto-apply"]').click();
  await waitFor(() => {
    const state = library.getState();
    return state.room.q === 5 && state.room.r === -3 && state.room.z === 2;
  }, 'typed coordinates reached');
  equal(shadow.querySelector('[data-field="address"]').textContent, '5.-3.2', 'goto address');
  equal(library.getState().facing, 5, 'goto faces a book wall');
  await sleep(500);
});

await testAsync('component: about exposes repository, site and version', async () => {
  shadow.querySelector('[data-action="about"]').click();
  await waitFor(() => !shadow.querySelector('[data-modal="about"]').hidden, 'about links modal');
  const links = Array.from(shadow.querySelectorAll('[data-modal="about"] a'));
  assert(links.some((link) => link.href.includes('github.com/smartlegionlab/babylonian-library-js')), 'repository link');
  assert(links.some((link) => link.href.includes('smartlegionlab.github.io')), 'site link');
  equal(shadow.querySelector('[data-field="about-version"]').textContent, '1.3.0', 'version label');
  shadow.querySelector('[data-action="modal-close"]').click();
  await waitFor(() => shadow.querySelector('[data-modal="about"]').hidden, 'about closed');
});

await testAsync('layout: room, spines and hud have size', async () => {
  library.goTo({ q: 0, r: 0, z: 0 }, 1);
  await sleep(750);
  const shell = shadow.querySelector('.shell').getBoundingClientRect();
  const wall = shadow.querySelector('.wall[data-wall="1"]').getBoundingClientRect();
  const spine = shadow.querySelector('.book[data-wall="1"]').getBoundingClientRect();
  const chip = shadow.querySelector('.chip').getBoundingClientRect();
  assert(shell.width > 300 && shell.height > 200, 'shell size');
  assert(wall.width > 40 && wall.height > 40, 'wall size');
  assert(spine.width > 1 && spine.height > 10, 'spine size');
  assert(chip.width > 60 && chip.height > 20, 'hud chip size');
  const zoom = Number.parseFloat(getComputedStyle(library).getPropertyValue('--zoom'));
  assert(zoom > 0.2 && zoom < 2, `zoom ${zoom}`);
});

await testAsync('layout: reader page fits the card', async () => {
  shadow.querySelector('.book[data-wall="1"]').click();
  await waitFor(() => shadow.querySelector('.reader').hidden === false, 'reader open for layout');
  const card = shadow.querySelector('.reader-card').getBoundingClientRect();
  const shell = shadow.querySelector('.shell').getBoundingClientRect();
  const page = shadow.querySelector('.reader-page');
  const text = shadow.querySelector('[data-field="page-text"]');
  assert(card.top >= shell.top - 1 && card.bottom <= shell.bottom + 1, 'card inside shell');
  assert(card.width > 200, 'card width');
  const font = Number.parseFloat(getComputedStyle(text).fontSize);
  assert(font >= 5 && font <= 14, `page font ${font}`);
  assert(text.scrollWidth <= page.clientWidth + 2, 'page does not overflow horizontally');
  keys(library, 'Escape');
  await waitFor(() => shadow.querySelector('.reader').hidden === true, 'reader closed after layout');
});

await testAsync('component: no runtime errors', async () => {
  equal(errors.length, 0, errors.join('; '));
});

library.destroy();
library.remove();
report('summary');
