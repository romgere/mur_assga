import { afterEach, describe, expect, it, vi } from 'vitest';
import { memoryStorage } from '../test/helpers';
import {
  BURST_FLAKES,
  FESTIVE_KEY,
  applyFestive,
  celebrate,
  festiveActive,
  isFestiveSeason,
  loadFestive,
  saveFestive,
} from './festive';

const day = (iso: string) => new Date(`${iso}T12:00:00`);

afterEach(() => {
  document.documentElement.removeAttribute('data-festive');
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe('décor des fêtes', () => {
  it('est de saison du 1er décembre au 6 janvier inclus', () => {
    expect(isFestiveSeason(day('2026-11-30'))).toBe(false);
    expect(isFestiveSeason(day('2026-12-01'))).toBe(true);
    expect(isFestiveSeason(day('2026-12-25'))).toBe(true);
    expect(isFestiveSeason(day('2027-01-06'))).toBe(true);
    expect(isFestiveSeason(day('2027-01-07'))).toBe(false);
    expect(isFestiveSeason(day('2027-07-14'))).toBe(false);
  });

  it('est activé par défaut, et « off » une fois coupé sous lardy2026.festive', () => {
    const storage = memoryStorage();
    expect(loadFestive(storage)).toBe(true);
    saveFestive(false, storage);
    expect(storage.get(FESTIVE_KEY)).toBe('off');
    expect(loadFestive(storage)).toBe(false);
    saveFestive(true, storage);
    expect(storage.get(FESTIVE_KEY)).toBeNull();
  });

  it('n’est actif qu’en saison et s’il n’est pas coupé', () => {
    const storage = memoryStorage();
    expect(festiveActive(storage, day('2026-12-08'))).toBe(true);
    expect(festiveActive(storage, day('2026-10-08'))).toBe(false);
    saveFestive(false, storage);
    expect(festiveActive(storage, day('2026-12-08'))).toBe(false);
  });

  it('pose ou retire data-festive', () => {
    const root = document.createElement('html');
    applyFestive(true, root);
    expect(root.hasAttribute('data-festive')).toBe(true);
    applyFestive(false, root);
    expect(root.hasAttribute('data-festive')).toBe(false);
  });

  it('lance une gerbe de flocons seulement quand le décor est actif', () => {
    const button = document.createElement('button');
    document.body.append(button);
    celebrate(button);
    expect(document.querySelector('.festive-burst')).toBeNull();

    applyFestive(true);
    celebrate(button);
    const burst = document.querySelector('.festive-burst')!;
    expect(burst.getAttribute('aria-hidden')).toBe('true');
    expect(burst.children).toHaveLength(BURST_FLAKES);
  });

  it('ne lance rien si le système demande de réduire les animations', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce') }));
    applyFestive(true);
    celebrate(document.body);
    expect(document.querySelector('.festive-burst')).toBeNull();
  });
});
