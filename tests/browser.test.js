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
  equal(state.version, '1.1.1', 'version');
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

await testAsync('component: clicking a side doorway walks through it', async () => {
  library.goTo({ q: 1, r: 0, z: 0 }, 1);
  await sleep(750);
  equal(shadow.querySelectorAll('.wall[data-action="walk"]').length, 2, 'two clickable door walls');
  shadow.querySelector('.wall[data-wall="0"]').click();
  await waitFor(() => library.getState().room.q === 2, 'walked through the side door');
  await sleep(450);
  equal(shadow.querySelector('.reader').hidden, true, 'no reader from a door');
});

await testAsync('component: clicking a shelf opens its nearest book', async () => {
  library.goTo({ q: 2, r: 0, z: 0 }, 1);
  await sleep(750);
  shadow.querySelector('.shelf').click();
  await waitFor(() => shadow.querySelector('.reader').hidden === false, 'shelf book open');
  assert(shadow.querySelector('[data-field="book-title"]').textContent.startsWith('Book W'), 'shelf pick title');
  keys(library, 'Escape');
  await waitFor(() => shadow.querySelector('.reader').hidden === true, 'shelf reader closed');
  shadow.querySelector('.wall.is-books .wall-plaster').click();
  await waitFor(() => shadow.querySelector('.reader').hidden === false, 'wall book open');
  assert(shadow.querySelector('[data-field="book-title"]').textContent.startsWith('Book W'), 'wall pick title');
  keys(library, 'Escape');
  await waitFor(() => shadow.querySelector('.reader').hidden === true, 'wall reader closed');
});

await testAsync('component: hit testing opens books on front and side walls', async () => {
  await sleep(400);
  library.goTo({ q: 0, r: 0, z: 0 }, 1);
  await sleep(1000);
  const front = shadow.querySelector('.book[data-wall="1"]');
  const frontRect = front.getBoundingClientRect();
  const frontX = frontRect.left + frontRect.width / 2;
  const frontY = frontRect.top + frontRect.height / 2;
  const frontTarget = shadow.elementFromPoint(frontX, frontY);
  assert(frontTarget && frontTarget.closest('.book'), `front spine is hit-testable: ${frontTarget ? frontTarget.className : 'null'} at ${Math.round(frontX)},${Math.round(frontY)} rect ${Math.round(frontRect.left)},${Math.round(frontRect.top)},${Math.round(frontRect.width)},${Math.round(frontRect.height)} facing ${library.getState().facing}`);
  frontTarget.dispatchEvent(new MouseEvent('click', {
    bubbles: true, composed: true, clientX: frontX, clientY: frontY,
  }));
  await waitFor(() => shadow.querySelector('.reader').hidden === false, 'front hit opens reader');
  keys(library, 'Escape');
  await waitFor(() => shadow.querySelector('.reader').hidden === true, 'front hit reader closed');
  library.goTo({ q: 0, r: 0, z: 0 }, 0);
  await sleep(1000);
  const shell = shadow.querySelector('.shell').getBoundingClientRect();
  const sideX = shell.left + 30;
  const sideY = shell.top + shell.height / 2;
  const sideTarget = shadow.elementFromPoint(sideX, sideY);
  assert(sideTarget, 'side target exists');
  sideTarget.dispatchEvent(new MouseEvent('click', {
    bubbles: true, composed: true, clientX: sideX, clientY: sideY,
  }));
  await waitFor(() => shadow.querySelector('.reader').hidden === false, 'side hit opens reader');
  keys(library, 'Escape');
  await waitFor(() => shadow.querySelector('.reader').hidden === true, 'side hit reader closed');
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
  equal(shadow.querySelector('[data-field="about-version"]').textContent, '1.1.1', 'version label');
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
