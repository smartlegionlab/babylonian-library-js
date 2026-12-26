import { sample } from './hash.js';

export const LETTERS = 'abcdefghijklmnopqrstuv';
export const SYMBOLS = `${LETTERS} ,.`;
export const SYMBOL_COUNT = SYMBOLS.length;

export function symbolAt(seed, index) {
  return SYMBOLS[sample(seed, index) % SYMBOL_COUNT];
}

export function isSymbol(symbol) {
  return SYMBOLS.includes(symbol);
}
