// DOM + animation helpers shared by every module.
import { gsap } from 'gsap';

export const $ = (sel) => document.querySelector(sel);
export const $$ = (sel) => [...document.querySelectorAll(sel)];

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Escape text before putting it into an HTML template. */
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);

/** Map a list to HTML and join it: list(items, (x) => `<li>${x}</li>`) */
export const list = (items, fn) => items.map(fn).join('');

/** Price in Thai baht, e.g. ฿16,500 */
export const fmt = (n) => '฿' + n.toLocaleString('th-TH');

/** Signed dioptre, e.g. −2.25 / +1.00 / 0.00 */
export const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(2);

/**
 * Delegated event listener: on('click', '[data-go]', (el, e) => …)
 * Works for elements rendered later with innerHTML.
 */
export function on(type, selector, handler) {
  document.addEventListener(type, (e) => {
    const el = e.target.closest?.(selector);
    if (el) handler(el, e);
  });
}

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** gsap, or null when the user prefers reduced motion. Always check before animating. */
export const G = reducedMotion ? null : gsap;

/** Fill progress bars (.score b) from their data-w. */
export function fillScores(root) {
  root.querySelectorAll('.score b').forEach((b) => b.style.setProperty('--w', b.dataset.w));
}

/** Entrance animation for a screen (section). dir = 1 forward, -1 back. */
export function reveal(root, dir = 1) {
  const items = [...root.querySelectorAll(':scope > h1,:scope > .lead,:scope > .steplab,.card,.cmp-wrap,fieldset')];
  root.querySelectorAll('.score b').forEach((b) => {
    b.style.setProperty('--w', 0);
    requestAnimationFrame(() => requestAnimationFrame(() => b.style.setProperty('--w', b.dataset.w)));
  });
  if (!G) return;

  G.killTweensOf(items);
  G.fromTo(root, { opacity: 0, x: 40 * dir }, { opacity: 1, x: 0, duration: 0.45, ease: 'power3.out', clearProps: 'transform' });
  const cards = items.filter((e) => e.classList.contains('card') && !e.closest('.cmp'));
  const rest = items.filter((e) => !cards.includes(e));
  G.fromTo(rest, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out', stagger: { each: 0.025, amount: 0.35 }, delay: 0.05, clearProps: 'transform,opacity' });
  G.fromTo(cards, { opacity: 0, y: 22, scale: 0.95 }, { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: 'back.out(1.4)', stagger: 0.08, delay: 0.12, clearProps: 'transform,opacity' });

  // Count prices up from 0
  root.querySelectorAll('.price[data-n]').forEach((p) => {
    const o = { v: 0 };
    G.to(o, { v: +p.dataset.n, duration: 0.9, ease: 'power2.out', delay: 0.25, onUpdate: () => (p.textContent = fmt(Math.round(o.v / 10) * 10)) });
  });
}

export const ICON = {
  eye: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
  close: '<svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
};
