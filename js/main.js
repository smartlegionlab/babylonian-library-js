import { version } from '../src/index.js';

const badge = document.getElementById('version');
if (badge) badge.textContent = `v${version}`;

const library = document.querySelector('babylonian-library');
const alphabetButtons = Array.from(document.querySelectorAll('[data-alphabet]'));

function syncAlphabetButtons() {
  const active = library ? library.getAttribute('alphabet') || 'borges' : 'borges';
  for (const button of alphabetButtons) {
    button.classList.toggle('is-active', button.dataset.alphabet === active);
  }
}

for (const button of alphabetButtons) {
  button.addEventListener('click', () => {
    if (!library) return;
    library.setAttribute('alphabet', button.dataset.alphabet);
    syncAlphabetButtons();
  });
}

syncAlphabetButtons();
