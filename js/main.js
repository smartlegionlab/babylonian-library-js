import { version } from '../src/index.js';

const badge = document.getElementById('version');
if (badge) badge.textContent = `v${version}`;
