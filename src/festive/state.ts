import { storage as defaultStorage, type KeyValueStorage } from '../lib/storage';

/**
 * Décor des fêtes de fin d'année. Tout le code de Noël vit dans ce dossier
 * (src/festive) : le reste de l'application ne fait que poser ses balises
 * (voir index.ts). Supprimer le dossier et ces balises retire le décor.
 */
export const FESTIVE_KEY = 'lardy2026.festive';

/** Du 1er décembre au 6 janvier (Épiphanie) inclus, en heure locale. */
export function isFestiveSeason(date: Date = new Date()): boolean {
  const month = date.getMonth();
  return month === 11 || (month === 0 && date.getDate() <= 6);
}

/**
 * État du décor : saison (calculée à la création) et choix de l'utilisateur
 * (activé par défaut, « off » une fois coupé). Émet « change » quand il change.
 */
export class Festive extends EventTarget {
  readonly season: boolean;
  private _enabled: boolean;

  constructor(
    private readonly storage: KeyValueStorage = defaultStorage,
    now: Date = new Date(),
  ) {
    super();
    this.season = isFestiveSeason(now);
    this._enabled = storage.get(FESTIVE_KEY) !== 'off';
  }

  get enabled(): boolean {
    return this._enabled;
  }

  /** Décor visible : en saison et non coupé. */
  get active(): boolean {
    return this.season && this._enabled;
  }

  setEnabled(enabled: boolean): void {
    if (enabled === this._enabled) return;
    this._enabled = enabled;
    if (enabled) this.storage.remove(FESTIVE_KEY);
    else this.storage.set(FESTIVE_KEY, 'off');
    this.dispatchEvent(new Event('change'));
  }
}

export const festive = new Festive();
