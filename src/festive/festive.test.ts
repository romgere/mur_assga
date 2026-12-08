import { afterEach, describe, expect, it, vi } from 'vitest';
import { memoryStorage, mount, testStore } from '../test/helpers';
import { BURST_FLAKES, celebrate, watchClimbs } from './burst';
import { FestiveFloor, FestiveHat, FestiveSettings, FestiveSnowfall } from './components';
import { FESTIVE_KEY, Festive, isFestiveSeason } from './state';

const day = (iso: string) => new Date(`${iso}T12:00:00`);
const inSeason = (storage = memoryStorage()) => new Festive(storage, day('2026-12-08'));
const offSeason = () => new Festive(memoryStorage(), day('2026-10-08'));

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe('saison et choix du décor', () => {
  it('est de saison du 1er décembre au 6 janvier inclus', () => {
    expect(isFestiveSeason(day('2026-11-30'))).toBe(false);
    expect(isFestiveSeason(day('2026-12-01'))).toBe(true);
    expect(isFestiveSeason(day('2026-12-25'))).toBe(true);
    expect(isFestiveSeason(day('2027-01-06'))).toBe(true);
    expect(isFestiveSeason(day('2027-01-07'))).toBe(false);
    expect(isFestiveSeason(day('2027-07-14'))).toBe(false);
  });

  it('est activé par défaut, « off » une fois coupé sous lardy2026.festive, et prévient', () => {
    const storage = memoryStorage();
    const state = inSeason(storage);
    const spy = vi.fn();
    state.addEventListener('change', spy);
    expect(state.active).toBe(true);
    state.setEnabled(false);
    expect(storage.get(FESTIVE_KEY)).toBe('off');
    expect(state.active).toBe(false);
    expect(inSeason(storage).enabled).toBe(false);
    state.setEnabled(true);
    expect(storage.get(FESTIVE_KEY)).toBeNull();
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('n’est jamais actif hors saison', () => {
    expect(offSeason().active).toBe(false);
  });
});

describe('gerbe de flocons', () => {
  it('pose une gerbe à l’endroit indiqué', () => {
    celebrate(10, 20);
    const burst = document.querySelector<HTMLElement>('.festive-burst')!;
    expect(burst.getAttribute('aria-hidden')).toBe('true');
    expect(burst.style.left).toBe('10px');
    expect(burst.children).toHaveLength(BURST_FLAKES);
  });

  it('ne lance rien si le système demande de réduire les animations', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce') }));
    celebrate(0, 0);
    expect(document.querySelector('.festive-burst')).toBeNull();
  });

  it('suit les voies : une gerbe quand une voie touchée devient faite', () => {
    const store = testStore();
    const stop = watchClimbs(store, inSeason());
    document.dispatchEvent(new PointerEvent('pointerup', { clientX: 5, clientY: 6 }));
    store.toggle('1-VERTE', 't');
    expect(document.querySelectorAll('.festive-burst')).toHaveLength(1);
    // Déjà faite : la moulinette ne relance rien ; décocher non plus.
    store.toggle('1-VERTE', 'm');
    store.toggle('1-VERTE', 't');
    expect(document.querySelectorAll('.festive-burst')).toHaveLength(1);
    stop();
    store.toggle('1-JAUNE', 't');
    expect(document.querySelectorAll('.festive-burst')).toHaveLength(1);
  });

  it('rien hors décor ni sans toucher récent', () => {
    const store = testStore();
    watchClimbs(store, offSeason());
    document.dispatchEvent(new PointerEvent('pointerup'));
    store.toggle('1-VERTE', 't');
    const other = testStore();
    watchClimbs(other, inSeason());
    other.toggle('1-JAUNE', 't');
    expect(document.querySelector('.festive-burst')).toBeNull();
  });
});

describe('balises du décor', () => {
  it('neige, bonnet et sol enneigé (avec sapin) en saison, rien quand le décor est coupé', async () => {
    const state = inSeason();
    const snow = Object.assign(new FestiveSnowfall(), { festive: state });
    const hat = Object.assign(new FestiveHat(), { festive: state });
    const floor = Object.assign(new FestiveFloor(), { festive: state, tree: true });
    await Promise.all([mount(snow), mount(hat), mount(floor)]);
    expect(snow.shadowRoot!.querySelectorAll('.snow span').length).toBeGreaterThan(10);
    expect(hat.shadowRoot!.querySelector('svg')).not.toBeNull();
    expect(floor.shadowRoot!.querySelector('.tree')).not.toBeNull();
    expect(floor.shadowRoot!.querySelector('.bank')).not.toBeNull();
    expect(floor.hasAttribute('active')).toBe(true);

    state.setEnabled(false);
    await Promise.all([snow.updateComplete, hat.updateComplete, floor.updateComplete]);
    expect(snow.shadowRoot!.querySelector('.snow')).toBeNull();
    expect(hat.shadowRoot!.querySelector('svg')).toBeNull();
    expect(floor.shadowRoot!.querySelector('.bank')).toBeNull();
    expect(floor.hasAttribute('active')).toBe(false);
  });

  it('les réglages n’apparaissent qu’en saison et coupent le décor', async () => {
    const off = await mount(Object.assign(new FestiveSettings(), { festive: offSeason() }));
    expect(off.querySelector('section')).toBeNull();

    const state = inSeason();
    const el = await mount(Object.assign(new FestiveSettings(), { festive: state }));
    expect(el.querySelector('[data-festive="on"]')!.getAttribute('aria-checked')).toBe('true');
    el.querySelector<HTMLElement>('[data-festive="off"]')!.click();
    await el.updateComplete;
    expect(state.enabled).toBe(false);
    expect(el.querySelector('[data-festive="off"]')!.getAttribute('aria-checked')).toBe('true');
  });
});
