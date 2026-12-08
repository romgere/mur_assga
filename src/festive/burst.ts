import { isDone, ProgressChangeEvent, type ProgressStore } from '../lib/progress-store';
import { festive as defaultFestive, type Festive } from './state';

function reducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Nombre de flocons d'une gerbe : assez pour se voir, peu pour rester léger. */
export const BURST_FLAKES = 14;
const BURST_MS = 900;

/** Petite gerbe de flocons et d'étoiles autour d'un point de l'écran, retirée à la fin. */
export function celebrate(x: number, y: number): void {
  if (reducedMotion()) return;
  const layer = document.createElement('div');
  layer.className = 'festive-burst';
  layer.setAttribute('aria-hidden', 'true');
  Object.assign(layer.style, {
    position: 'fixed',
    left: `${x}px`,
    top: `${y}px`,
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

/** Délai entre le toucher et le changement de la voie pour y lancer la gerbe. */
export const TAP_WINDOW_MS = 800;

/**
 * Lance une gerbe à l'endroit touché quand une voie devient faite (Tête ou
 * Moul.), sans que le reste de l'application ait à le savoir : on écoute le
 * store et le dernier toucher. Rien au clavier, hors décor ou pour les
 * changements venus de la sauvegarde en ligne. Renvoie de quoi se désabonner.
 */
export function watchClimbs(store: ProgressStore, state: Festive = defaultFestive, doc: Document = document): () => void {
  const done = new Set(store.topo.routes.filter((r) => isDone(store.get(r.id))).map((r) => r.id));
  let tap: { x: number; y: number; at: number } | null = null;

  const onPointer = (e: PointerEvent) => {
    tap = { x: e.clientX, y: e.clientY, at: performance.now() };
  };
  const onChange = (event: Event) => {
    const { id, remote } = event as ProgressChangeEvent;
    if (id === undefined) {
      done.clear();
      for (const r of store.topo.routes) if (isDone(store.get(r.id))) done.add(r.id);
      return;
    }
    const now = isDone(store.get(id));
    const was = done.has(id);
    if (now) done.add(id);
    else done.delete(id);
    if (!now || was || remote || !state.active || !tap) return;
    if (performance.now() - tap.at <= TAP_WINDOW_MS) celebrate(tap.x, tap.y);
  };

  doc.addEventListener('pointerup', onPointer, true);
  store.addEventListener(ProgressChangeEvent.type, onChange);
  return () => {
    doc.removeEventListener('pointerup', onPointer, true);
    store.removeEventListener(ProgressChangeEvent.type, onChange);
  };
}
