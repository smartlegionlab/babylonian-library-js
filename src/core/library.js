import { hashText } from './hash.js';
import { BOOKS_PER_ROOM, createRoom } from './room.js';
import { PAGES_PER_BOOK, pageLines, pageText } from './book.js';
import {
  BOOK_CHAR_COUNT,
  ROOM_PAGE_COUNT,
  totalTextExponent,
  totalTextsFormula,
  totalTextsPower,
} from './format.js';

export const DEFAULT_SEED = 'babylon';

export function createLibrary(options = {}) {
  const rawSeed = options.seed === undefined ? DEFAULT_SEED : String(options.seed);
  const seed = hashText(rawSeed);
  return {
    rawSeed,
    seed,
    room(room) {
      return createRoom(room, seed);
    },
    page(bookSeed, page) {
      return pageText(bookSeed, page);
    },
    lines(bookSeed, page) {
      return pageLines(bookSeed, page);
    },
    summary() {
      return {
        booksPerRoom: BOOKS_PER_ROOM,
        pagesPerBook: PAGES_PER_BOOK,
        charactersPerBook: BOOK_CHAR_COUNT,
        pagesPerRoom: ROOM_PAGE_COUNT,
        texts: totalTextsFormula(),
        magnitude: totalTextsPower(),
        magnitudeExponent: totalTextExponent(),
      };
    },
  };
}
