import { test, assert, equal, notEqual, deepEqual, report } from './harness.js';
import {
  DIRECTIONS,
  BOOKS_PER_ROOM,
  BOOKS_PER_SHELF,
  BookModel,
  PAGES_PER_BOOK,
  RoomModel,
  SHELF_COUNT,
  ShelfModel,
  SYMBOLS,
  SYMBOL_COUNT,
  WALL_COUNT,
  WallModel,
  axisDirection,
  axisOf,
  characterAt,
  clampPage,
  createLibrary,
  createRoom,
  decodeAddress,
  doorWalls,
  encodeAddress,
  formatInteger,
  galleryCoord,
  hashText,
  isBookAddress,
  isDoor,
  neighbor,
  oppositeWall,
  pageLines,
  pageText,
  roomKey,
  sample,
  sanitizeRoom,
  textAddress,
  totalTextExponent,
  totalTextsFormula,
  unit,
} from '../src/core/index.js';

const SEED_TEXT = 'tests';
const LIBRARY = createLibrary({ seed: SEED_TEXT });
const ORIGIN = { q: 0, r: 0, z: 0 };

function booksWall(room, position = 0) {
  return room.walls.filter((wall) => wall.kind === 'books')[position];
}

test('hash: deterministic and 32 bit', () => {
  equal(sample(1234, 7), sample(1234, 7), 'same input');
  notEqual(sample(1234, 7), sample(1234, 8), 'different index');
  notEqual(sample(1235, 7), sample(1234, 7), 'different seed');
  for (let i = 0; i < 1000; i += 1) {
    const value = sample(99, i);
    assert(value >= 0 && value <= 0xffffffff, 'range');
    assert(Number.isInteger(value), 'integer');
  }
});

test('hash: text seeds differ', () => {
  notEqual(hashText('babylon'), hashText('babylom'), 'text hash');
  equal(hashText('babylon'), hashText('babylon'), 'text hash deterministic');
});

test('hash: unit is in range', () => {
  for (let i = 0; i < 1000; i += 1) {
    const value = unit(42, i);
    assert(value >= 0 && value < 1, 'unit range');
  }
});

test('hash: symbol distribution is flat enough', () => {
  const counts = new Array(SYMBOL_COUNT).fill(0);
  const total = 20000;
  for (let i = 0; i < total; i += 1) {
    counts[sample(777, i) % SYMBOL_COUNT] += 1;
  }
  const expected = total / SYMBOL_COUNT;
  for (const count of counts) {
    assert(count > expected * 0.7 && count < expected * 1.3, `distribution ${counts.join(',')}`);
  }
});

test('alphabet: 25 borges symbols', () => {
  equal(SYMBOL_COUNT, 25, 'symbol count');
  equal(SYMBOLS.length, 25, 'symbols length');
  assert(SYMBOLS.includes(' '), 'space');
  assert(SYMBOLS.includes(','), 'comma');
  assert(SYMBOLS.includes('.'), 'period');
  for (const symbol of SYMBOLS) {
    if (symbol === ' ' || symbol === ',' || symbol === '.') continue;
    assert(/[a-z]/.test(symbol), `letter ${symbol}`);
  }
});

test('page: length, lines and alphabet', () => {
  const room = LIBRARY.room(ORIGIN);
  const book = booksWall(room).shelves[0].books[0];
  const text = pageText(book.seed, 1);
  equal(text.length, 3200, 'page length');
  const lines = pageLines(book.seed, 1);
  equal(lines.length, 40, 'line count');
  equal(lines[0].length, 80, 'line width');
  equal(lines.join(''), text, 'lines join');
  for (const symbol of text) {
    assert(SYMBOLS.includes(symbol), `symbol ${symbol}`);
  }
});

test('page: random access matches characterAt', () => {
  const room = LIBRARY.room(ORIGIN);
  const book = booksWall(room, 1).shelves[2].books[9];
  for (const page of [1, 137, PAGES_PER_BOOK]) {
    const text = pageText(book.seed, page);
    for (const offset of [0, 1, 1599, 3199]) {
      equal(characterAt(book.seed, page, offset), text[offset], `page ${page} offset ${offset}`);
    }
  }
});

test('page: deterministic and varied', () => {
  const room = LIBRARY.room(ORIGIN);
  const book = booksWall(room, 2).shelves[1].books[4];
  equal(pageText(book.seed, 44), pageText(book.seed, 44), 'deterministic');
  notEqual(pageText(book.seed, 44), pageText(book.seed, 45), 'pages differ');
  notEqual(pageText(book.seed, 44), pageText(booksWall(room, 2).shelves[1].books[5].seed, 44), 'books differ');
});

test('page: clamp respects bounds', () => {
  equal(clampPage(0), 1, 'low');
  equal(clampPage(-9), 1, 'negative');
  equal(clampPage(PAGES_PER_BOOK + 1), PAGES_PER_BOOK, 'high');
  equal(clampPage('17'), 17, 'string');
  equal(clampPage('abc'), 1, 'garbage');
  equal(clampPage(12.9), 12, 'float');
});

test('coords: doors are opposite and axis aligned', () => {
  for (let z = -4; z <= 4; z += 1) {
    const doors = doorWalls(z);
    equal(doors.length, 2, 'two doors');
    equal(oppositeWall(doors[0]), doors[1], 'opposite doors');
    const axis = DIRECTIONS[axisOf(z) * 2];
    for (const wall of doors) {
      const direction = DIRECTIONS[wall];
      assert(direction[0] === axis[0] && direction[1] === axis[1]
        || direction[0] === -axis[0] && direction[1] === -axis[1], 'axis aligned door');
      assert(isDoor(z, wall), 'door check');
    }
    assert(!isDoor(z, doors[0] + 1), 'book wall');
  }
});

test('coords: neighbor round trip for every wall and level', () => {
  for (let z = -3; z <= 3; z += 1) {
    for (let wall = 0; wall < WALL_COUNT; wall += 1) {
      const room = { q: 3, r: -2, z };
      const next = neighbor(room, wall);
      const back = neighbor(next, oppositeWall(wall));
      deepEqual(back, room, `wall ${wall} level ${z}`);
    }
  }
});

test('coords: gallery projection moves one step', () => {
  for (let z = -3; z <= 3; z += 1) {
    const room = { q: 4, r: -7, z };
    const before = galleryCoord(room);
    for (const wall of doorWalls(z)) {
      const step = galleryCoord(neighbor(room, wall));
      assert(Math.abs(step - before) === 1, 'projection step');
    }
    assert(galleryCoord(neighbor(room, doorWalls(z)[0])) !== before, 'forward projection changes');
  }
});

test('coords: sanitize accepts integers only', () => {
  deepEqual(sanitizeRoom({ q: '3', r: '-2', z: '0' }), { q: 3, r: -2, z: 0 }, 'strings');
  equal(sanitizeRoom({ q: 1.5, r: 0, z: 0 }), null, 'float rejected');
  equal(sanitizeRoom({ q: 'x', r: 0, z: 0 }), null, 'text rejected');
  equal(sanitizeRoom(null), null, 'null rejected');
  equal(sanitizeRoom({ q: 9999999, r: 0, z: 0 }), null, 'huge rejected');
});

test('room: borges layout invariants', () => {
  const room = LIBRARY.room(ORIGIN);
  equal(room.walls.length, WALL_COUNT, 'walls');
  const doors = room.walls.filter((wall) => wall.kind === 'door');
  const books = room.walls.filter((wall) => wall.kind === 'books');
  equal(doors.length, 2, 'doors');
  equal(books.length, 4, 'book walls');
  let total = 0;
  for (const wall of books) {
    equal(wall.shelves.length, SHELF_COUNT, 'shelves');
    for (const shelf of wall.shelves) {
      equal(shelf.books.length, BOOKS_PER_SHELF, 'books per shelf');
      total += shelf.books.length;
    }
  }
  equal(total, BOOKS_PER_ROOM, 'books per room');
  equal(room.key, roomKey(ORIGIN), 'room key');
});

test('room: model classes expose exact addresses', () => {
  const room = LIBRARY.room(ORIGIN);
  assert(room instanceof RoomModel, 'room model');
  assert(room.walls.every((wall) => wall instanceof WallModel), 'wall models');
  const wall = room.wall(1);
  assert(wall instanceof WallModel, 'wall lookup');
  assert(wall.shelf(0) instanceof ShelfModel, 'shelf lookup');
  const book = wall.shelf(0).book(0);
  assert(book instanceof BookModel, 'book model');
  deepEqual(book.address, { wall: 1, shelf: 0, index: 0 }, 'book address');
  equal(book.label, 'W2 S1 B1', 'book label');
  equal(room.book({ wall: 1, shelf: 0, index: 0 }), book, 'room book lookup');
  equal(room.book({ wall: 6, shelf: 0, index: 0 }), null, 'bad wall');
  equal(room.book({ wall: 0, shelf: 0, index: 0 }), null, 'door is not a book wall');
  equal(room.book({ wall: 1, shelf: 5, index: 0 }), null, 'bad shelf');
  equal(room.book({ wall: 1, shelf: 0, index: 32 }), null, 'bad index');
  equal(room.book(null), null, 'null address');
});

test('room: book visuals are deterministic and in range', () => {
  const first = LIBRARY.room({ q: 2, r: 5, z: -1 });
  const second = LIBRARY.room({ q: 2, r: 5, z: -1 });
  deepEqual(booksWall(first).shelves[0].books[3], booksWall(second).shelves[0].books[3], 'deterministic book');
  const labels = new Set();
  for (const wall of first.walls) {
    for (const shelf of wall.shelves) {
      for (const book of shelf.books) {
        equal(book.wall, wall.index, 'wall index');
        equal(book.shelf, shelf.index, 'shelf index');
        assert(book.width >= 8.5 && book.width <= 12.1, 'width');
        assert(book.height >= 47 && book.height <= 64, 'height');
        labels.add(`${book.wall}.${book.shelf}.${book.index}`);
      }
    }
  }
  equal(labels.size, BOOKS_PER_ROOM, 'unique book addresses');
});

test('room: different rooms differ', () => {
  const a = LIBRARY.room({ q: 1, r: 0, z: 0 });
  const b = LIBRARY.room({ q: 0, r: 1, z: 0 });
  notEqual(a.seed, b.seed, 'room seeds');
  notEqual(a.walls[0].seed, b.walls[0].seed, 'wall seeds');
  notEqual(booksWall(a).shelves[0].books[0].seed, booksWall(b).shelves[0].books[0].seed, 'book seeds');
});

test('room: book address validation', () => {
  assert(isBookAddress({ wall: 0, shelf: 0, index: 0 }), 'valid');
  assert(!isBookAddress({ wall: 6, shelf: 0, index: 0 }), 'wall out of range');
  assert(!isBookAddress({ wall: 0, shelf: 5, index: 0 }), 'shelf out of range');
  assert(!isBookAddress({ wall: 0, shelf: 0, index: 32 }), 'book out of range');
  assert(!isBookAddress({ wall: -1, shelf: 0, index: 0 }), 'negative');
  assert(!isBookAddress(null), 'null');
});

test('router: encode and decode round trip', () => {
  const state = {
    room: { q: 12, r: -4, z: 3 },
    facing: 4,
    alphabet: 'ru',
    book: { address: { wall: 2, shelf: 4, index: 31 }, page: 233 },
  };
  const hash = encodeAddress(state);
  assert(hash.startsWith('#bbl='), 'prefix');
  const decoded = decodeAddress(hash);
  deepEqual(decoded.room, state.room, 'room');
  equal(decoded.facing, 4, 'facing');
  equal(decoded.alphabet, 'ru', 'alphabet');
  deepEqual(decoded.book, state.book, 'book');
});

test('router: alphabet defaults and validates', () => {
  equal(decodeAddress('#bbl=q=0&r=0&z=0&f=0').alphabet, 'borges', 'missing alphabet');
  equal(decodeAddress('#bbl=q=0&r=0&z=0&f=0&a=ru').alphabet, 'ru', 'russian alphabet');
  equal(decodeAddress('#bbl=q=0&r=0&z=0&f=0&a=xx').alphabet, 'borges', 'unknown alphabet');
});

test('router: room only, facing wrap and page clamp', () => {
  const hash = encodeAddress({ room: { q: -1, r: 2, z: -5 }, facing: 9 });
  const decoded = decodeAddress(hash);
  equal(decoded.facing, 3, 'wrapped facing');
  equal(decoded.book, null, 'no book');
  const pageHash = '#bbl=q=0&r=0&z=0&f=0&w=1&s=1&b=1&p=9999';
  equal(decodeAddress(pageHash).book.page, PAGES_PER_BOOK, 'page clamp');
});

test('router: rejects broken hashes', () => {
  equal(decodeAddress(''), null, 'empty');
  equal(decodeAddress('#other=1'), null, 'wrong prefix');
  equal(decodeAddress('#bbl=q=0&r=0'), null, 'missing z');
  equal(decodeAddress('#bbl=q=x&r=0&z=0'), null, 'bad number');
  const brokenBook = decodeAddress('#bbl=q=0&r=0&z=0&w=9&s=1&b=1');
  equal(brokenBook.book, null, 'bad book becomes room only');
});

test('format: integers and totals', () => {
  equal(formatInteger(640), '640', 'small');
  equal(formatInteger(1834097), '1,834,097', 'grouped');
  equal(totalTextsFormula(), '25^1,312,000', 'formula');
  equal(totalTextExponent(), 1834097, 'exponent');
});

test('library: summary matches borges numbers', () => {
  const summary = LIBRARY.summary();
  equal(summary.booksPerRoom, 640, 'books');
  equal(summary.pagesPerBook, 410, 'pages');
  equal(summary.charactersPerBook, 1312000, 'characters');
  equal(summary.pagesPerRoom, 262400, 'pages per room');
});

test('address: every phrase gets a deterministic home', () => {
  const phrase = textAddress('the library is infinite');
  const padded = textAddress('   the library is infinite   ');
  deepEqual(phrase, padded, 'trimmed and deterministic');
  equal(phrase.text, 'the library is infinite', 'stored phrase');
  equal(phrase.key, padded.key, 'stable key');
  notEqual(phrase.key, textAddress('a different phrase').key, 'different phrases');
  assert(phrase.page >= 1 && phrase.page <= PAGES_PER_BOOK, 'page range');
  assert(phrase.address.wall >= 0 && phrase.address.wall < WALL_COUNT, 'wall range');
  assert(!doorWalls(phrase.room.z).includes(phrase.address.wall), 'book wall, not corridor');
  assert(phrase.address.shelf >= 0 && phrase.address.shelf < SHELF_COUNT, 'shelf range');
  assert(phrase.address.index >= 0 && phrase.address.index < BOOKS_PER_SHELF, 'book range');
  assert(Math.abs(phrase.room.q) <= 1000 && Math.abs(phrase.room.r) <= 1000, 'room range');
  assert(Math.abs(phrase.room.z) <= 9, 'level range');
  equal(textAddress(''), null, 'empty rejected');
  equal(textAddress('   '), null, 'blank rejected');
  equal(textAddress(null), null, 'null rejected');
});

test('library: english and russian alphabets', () => {
  const english = createLibrary({ seed: 'alphabets', alphabet: 'en' });
  equal(english.summary().symbols, 36, 'english symbol count');
  equal(english.summary().texts, '36^1,312,000', 'english formula');
  const englishBook = booksWall(english.room(ORIGIN)).shelves[0].books[0];
  const englishText = english.page(englishBook.seed, 1);
  equal(englishText.length, 3200, 'english page length');
  for (const symbol of englishText) assert(english.symbols.includes(symbol), 'english symbol');
  const russian = createLibrary({ seed: 'alphabets', alphabet: 'ru' });
  equal(russian.summary().symbols, 43, 'russian symbol count');
  const russianBook = booksWall(russian.room(ORIGIN)).shelves[0].books[0];
  const russianText = russian.page(russianBook.seed, 1);
  equal(russianText.length, 3200, 'russian page length');
  assert(/[а-яё]/i.test(russianText), 'cyrillic letters');
  for (const symbol of russianText) assert(russian.symbols.includes(symbol), 'russian symbol');
  equal(createLibrary({ alphabet: 'unknown' }).alphabet, 'borges', 'fallback alphabet');
});

test('library: separate seeds give separate books', () => {
  const other = createLibrary({ seed: 'other-site' });
  notEqual(other.seed, LIBRARY.seed, 'library seeds');
  const a = booksWall(LIBRARY.room(ORIGIN)).shelves[0].books[0];
  const b = booksWall(other.room(ORIGIN)).shelves[0].books[0];
  notEqual(a.seed, b.seed, 'book seeds');
  notEqual(pageText(a.seed, 1), pageText(b.seed, 1), 'page text');
});

const outcome = report('summary');
window.__bblTestResults = outcome;
