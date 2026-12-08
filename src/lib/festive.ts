import { storage as defaultStorage, type KeyValueStorage } from './storage';

/**
 * Décor des fêtes de fin d'année : neige dans l'en-tête, guirlande lumineuse,
 * neige posée sur les cartes des voies, bonnet sur le logo et flocons quand on coche une
 * voie. Actif tout seul du 1er décembre au 6 janvier, sauf si l'utilisateur
 * l'a coupé dans les réglages. Le CSS lit l'attribut data-festive (tokens.css).
 */
export const FESTIVE_KEY = 'lardy2026.festive';

/** Du 1er décembre au 6 janvier (Épiphanie) inclus, en heure locale. */
export function isFestiveSeason(date: Date = new Date()): boolean {
  const month = date.getMonth();
  return month === 11 || (month === 0 && date.getDate() <= 6);
}

/** Choix de l'utilisateur : activé par défaut, « off » une fois coupé. */
export function loadFestive(store: KeyValueStorage = defaultStorage): boolean {
  return store.get(FESTIVE_KEY) !== 'off';
}

export function saveFestive(enabled: boolean, store: KeyValueStorage = defaultStorage): void {
  if (enabled) store.remove(FESTIVE_KEY);
  else store.set(FESTIVE_KEY, 'off');
}

/** Décor visible : en saison et non coupé. */
export function festiveActive(store: KeyValueStorage = defaultStorage, date: Date = new Date()): boolean {
  return isFestiveSeason(date) && loadFestive(store);
}

export function applyFestive(active: boolean, root: HTMLElement = document.documentElement): void {
  if (active) root.setAttribute('data-festive', '');
  else root.removeAttribute('data-festive');
}

function reducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Nombre de flocons d'une gerbe : assez pour se voir, peu pour rester léger. */
export const BURST_FLAKES = 14;
const BURST_MS = 900;

/**
 * Petite gerbe de flocons et d'étoiles autour d'un bouton (voie cochée).
 * Rien hors saison, décor coupé, ou si le système demande de réduire les
 * animations. Les éléments sont retirés à la fin de l'animation.
 */
export function celebrate(anchor: Element, root: HTMLElement = document.documentElement): void {
  if (!root.hasAttribute('data-festive') || reducedMotion()) return;
  const box = anchor.getBoundingClientRect();
  const layer = document.createElement('div');
  layer.className = 'festive-burst';
  layer.setAttribute('aria-hidden', 'true');
  Object.assign(layer.style, {
    position: 'fixed',
    left: `${box.left + box.width / 2}px`,
    top: `${box.top + box.height / 2}px`,
    width: '0',
    height: '0',
    pointerEvents: 'none',
    zIndex: '1000',
  });
  const glyphs = ['❄', '✦', '❅', '★'];
  const colors = ['#7fc8ff', '#ffd23f', '#ffffff', '#e8483b', '#4fbf7b'];
  let pending = BURST_FLAKES;
  for (let i = 0; i < BURST_FLAKES; i++) {
    const flake = document.createElement('span');
    flake.textContent = glyphs[i % glyphs.length];
    Object.assign(flake.style, {
      position: 'absolute',
      left: '0',
      top: '0',
      fontSize: `${10 + (i % 3) * 4}px`,
      lineHeight: '1',
      color: colors[i % colors.length],
      textShadow: '0 0 2px rgb(0 0 0 / 0.45)',
    });
    layer.append(flake);
    const angle = (i / BURST_FLAKES) * Math.PI * 2 + Math.random() * 0.4;
    const distance = 34 + Math.random() * 30;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance;
    const done = () => {
      if (--pending === 0) layer.remove();
    };
    if (typeof flake.animate !== 'function') {
      done();
      continue;
    }
    const animation = flake.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.4) rotate(0deg)', opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1) rotate(90deg)`, opacity: 1, offset: 0.6 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 18}px)) scale(0.8) rotate(140deg)`, opacity: 0 },
      ],
      { duration: BURST_MS + Math.random() * 200, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
    );
    animation.onfinish = done;
    animation.oncancel = done;
  }
  if (pending > 0) document.body.append(layer);
}
