export const TEMPLATE = `
<div class="shell" part="shell">
  <div class="stage" part="stage">
    <div class="scene">
      <div class="world">
        <div class="room" part="room"></div>
      </div>
    </div>
    <div class="vignette"></div>
    <div class="grain"></div>
    <canvas class="fx"></canvas>
    <div class="step-shade"></div>
  </div>

  <div class="hud hud-top">
    <div class="chip">
      <span class="chip-label">Hexagon</span>
      <span class="chip-value" data-field="address">0.0.0</span>
      <span class="chip-sub" data-field="gallery">gallery</span>
    </div>
    <div class="actions">
      <button class="btn" type="button" data-action="book">Pull a book</button>
      <button class="btn" type="button" data-action="random-room">Random room</button>
      <button class="btn" type="button" data-action="bookmarks">Bookmarks</button>
      <button class="btn btn-icon" type="button" data-action="help" title="Help" aria-label="Help">?</button>
      <button class="btn btn-icon" type="button" data-action="about" title="About" aria-label="About">i</button>
    </div>
  </div>

  <div class="hud hud-bottom">
    <div class="hints">
      <kbd>A</kbd> <kbd>D</kbd> turn | <kbd>W</kbd> <kbd>S</kbd> walk | <kbd>Q</kbd> <kbd>Z</kbd> level | <kbd>E</kbd> book | click a spine
    </div>
    <div class="minimap-wrap">
      <span class="minimap-label" data-field="level">Level 0</span>
      <canvas class="minimap" width="196" height="46"></canvas>
    </div>
  </div>

  <div class="toast" role="status" aria-live="polite"></div>
  <div class="tooltip" aria-hidden="true"></div>

  <div class="reader" hidden part="reader">
    <div class="reader-card" role="dialog" aria-modal="true" aria-label="Book page">
      <div class="reader-head">
        <div>
          <div class="reader-title" data-field="book-title">Book</div>
          <div class="reader-sub" data-field="book-address"></div>
        </div>
        <button class="rbtn" type="button" data-action="reader-close">Close</button>
      </div>
      <div class="reader-page">
        <div class="page-sheet">
          <pre class="page-text" data-field="page-text"></pre>
        </div>
      </div>
      <div class="reader-foot">
        <div class="reader-nav">
          <button class="rbtn" type="button" data-action="page-prev" aria-label="Previous page">Prev</button>
          <input class="page-input" data-field="page-input" inputmode="numeric" value="1" aria-label="Page number">
          <span class="page-count" data-field="page-count">1 / 410</span>
          <button class="rbtn" type="button" data-action="page-next" aria-label="Next page">Next</button>
        </div>
        <div class="reader-nav">
          <button class="rbtn" type="button" data-action="bookmark">Bookmark</button>
          <button class="rbtn" type="button" data-action="copy-link">Copy link</button>
        </div>
      </div>
    </div>
  </div>

  <div class="modal-overlay" data-modal="help" hidden>
    <div class="modal" role="dialog" aria-modal="true" aria-label="Help">
      <button class="btn btn-icon modal-close" type="button" data-action="modal-close" aria-label="Close help">x</button>
      <h2>How to walk the library</h2>
      <p>The library is one hexagonal gallery after another. Four walls hold books, two opposite walls open into the next hexagon, and the vestibule holds stairs and a mirror.</p>
      <h3>Controls</h3>
      <ul>
        <li><b>A</b> / <b>Left</b> and <b>D</b> / <b>Right</b>: turn by one wall.</li>
        <li><b>W</b> / <b>Up</b>: walk through the door ahead. <b>S</b> / <b>Down</b>: walk back.</li>
        <li><b>Q</b> / <b>PageUp</b>: climb one level. <b>Z</b> / <b>PageDown</b>: descend one level.</li>
        <li><b>E</b>: pull a random book from this room.</li>
        <li>Click any spine, or any doorway, with the pointer.</li>
        <li>In the reader: <b>Left</b> / <b>Right</b>, <b>PageUp</b> / <b>PageDown</b>, <b>Esc</b> to close.</li>
      </ul>
      <h3>The address</h3>
      <p>The chip in the corner shows the hexagon as <code>q.r.z</code>. Every address is permanent: the same numbers always open the same room, the same shelf, the same page.</p>
      <div class="modal-actions">
        <button class="btn" type="button" data-action="modal-close">Got it</button>
      </div>
    </div>
  </div>

  <div class="modal-overlay" data-modal="about" hidden>
    <div class="modal" role="dialog" aria-modal="true" aria-label="About">
      <button class="btn btn-icon modal-close" type="button" data-action="modal-close" aria-label="Close about">x</button>
      <h2>The Library of Babel</h2>
      <p>A working hexagonal library after Jorge Luis Borges: every room holds the same shelves, every shelf the same books, and no two books are alike.</p>
      <h3>The numbers</h3>
      <ul>
        <li>640 books per hexagon: 4 walls, 5 shelves, 32 books per shelf.</li>
        <li>410 pages of 3,200 characters per book.</li>
        <li>25 symbols: 22 letters, space, comma, period.</li>
        <li>Pages in one hexagon: <b data-field="about-room-pages">0</b>.</li>
        <li>Distinct texts: <b data-field="about-texts">0</b>, about <b data-field="about-magnitude">0</b>.</li>
      </ul>
      <h3>How it works</h3>
      <p>Nothing is stored and nothing is generated in advance. A 32-bit hash of the seed and the coordinates produces the room, its shelves, its books and every character of every page on demand. Any page is reachable in constant time, so page 397 costs exactly as much as page 1.</p>
      <p>This library is a separate copy with the seed <code data-field="about-seed">babylon</code>. Change the attribute to give your own site a library of its own.</p>
      <p class="bookmark-empty">Vanilla JavaScript, CSS and HTML. No build step, no dependencies, no network requests.</p>
      <div class="modal-actions">
        <button class="btn" type="button" data-action="modal-close">Close</button>
      </div>
    </div>
  </div>

  <div class="modal-overlay" data-modal="bookmarks" hidden>
    <div class="modal" role="dialog" aria-modal="true" aria-label="Bookmarks">
      <button class="btn btn-icon modal-close" type="button" data-action="modal-close" aria-label="Close bookmarks">x</button>
      <h2>Bookmarks</h2>
      <p class="bookmark-empty" data-field="bookmarks-empty">No bookmarks yet. Open a book and press Bookmark.</p>
      <ul class="bookmark-list" data-field="bookmark-list"></ul>
      <div class="modal-actions">
        <button class="btn" type="button" data-action="clear-bookmarks">Clear all</button>
        <button class="btn" type="button" data-action="modal-close">Close</button>
      </div>
    </div>
  </div>

  <p class="sr-only" aria-live="polite" data-field="announce"></p>
</div>
`;
