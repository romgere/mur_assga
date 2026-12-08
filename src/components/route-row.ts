import { LitElement, css, html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { styleMap } from 'lit/directives/style-map.js';
import {
  DETAILS,
  detailsKey,
  detailsOf,
  hasFlaw,
  isDone,
  progressStore,
  withDetail,
  type ClimbMode,
  type Detail,
  type ProgressFlag,
  type ProgressStore,
  type RouteProgress,
} from '../lib/progress-store';
import { gradeVotes, type GradeVotes } from '../lib/grade-votes';
import type { Trend } from '../lib/grades';
import { ChangeController, StoreController } from '../lib/store-controller';
import { colorToken, gradeLevel, isNewRoute, routeName, type Route } from '../lib/topo';
import { celebrate } from '../lib/festive';
import { BottomSheet } from './bottom-sheet';
import { helpButton } from './help-sheet';
import { noteIcon, starIcon, trendIcon } from './icons';
import { sharedStyles } from './shared-styles';

export interface OpenNoteDetail {
  route: Route;
}

/** Indicateur de la cotation ressentie par les grimpeurs. */
export const FEEL: Record<Trend, { label: string }> = {
  harder: { label: 'Ressentie plus dure que sa cotation' },
  easier: { label: 'Ressentie plus facile que sa cotation' },
  same: { label: 'Ressentie à sa cotation' },
};

/** Durée d'appui sur Tête / Moul. avant d'ouvrir le menu des détails. */
export const LONG_PRESS_MS = 500;

/** Libellés des détails d'une ascension (« chute, repos », « à vue »), vide sans détail. */
function detailsText(p: RouteProgress, mode: ClimbMode): string {
  const details = detailsOf(p, mode);
  return DETAILS.filter((d) => details.includes(d.code))
    .map((d) => d.label.toLowerCase())
    .join(', ');
}

/**
 * Une voie : pastille de couleur, cotation, initiales/badges, et les
 * boutons Tête / Moulinette / favori / détails et note. Un appui long (ou
 * clic droit) sur Tête / Moul. ouvre un petit menu des détails. Seule cette ligne se repeint
 * quand sa voie change dans le store.
 */
@customElement('lardy-route-row')
export class RouteRow extends LitElement {
  static styles = [
    sharedStyles,
    css`
      :host {
        display: block;
      }

      .row {
        position: relative;
        display: grid;
        grid-template-columns: 62px minmax(0, 1fr) auto;
        align-items: center;
        gap: 4px 10px;
        padding: 8px 10px;
        border-radius: 12px;
        background: var(--surface);
        border: 1px solid var(--border);
        transition: background-color 0.15s;
      }

      /* Fêtes de fin d'année : un peu de neige posée sur le haut de la carte. */
      .row::before {
        content: '';
        display: var(--festive-display, none);
        position: absolute;
        top: -7px;
        left: 12px;
        right: 12px;
        height: 11px;
        background:
          linear-gradient(var(--festive-snow), var(--festive-snow)) 0 100% / 100% 4px no-repeat,
          radial-gradient(ellipse 9px 6px at 50% 100%, var(--festive-snow) 98%, transparent) 0 100% / 15px 9px repeat-x,
          radial-gradient(ellipse 13px 8px at 50% 100%, var(--festive-snow) 98%, transparent) 7px 100% / 37px 11px repeat-x;
        border-radius: 6px 6px 3px 3px;
        filter: drop-shadow(0 1px 1.5px var(--festive-snow-shadow));
        pointer-events: none;
      }

      .row.done {
        background: var(--done-bg);
      }

      .color {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 2px;
      }

      .wall {
        font-size: var(--font-xs);
        font-weight: 700;
        text-align: center;
        color: var(--text-muted);
      }

      /* Pastille « NEW » à cheval sur le coin de la pastille de couleur. */
      .new {
        position: absolute;
        top: -8px;
        right: -10px;
        z-index: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        height: 18px;
        padding: 0 6px;
        border-radius: 999px;
        background: var(--new);
        color: var(--new-ink);
        border: 1.5px solid var(--surface);
        font-size: 11px;
        font-weight: 900;
        line-height: 1;
        letter-spacing: 0.04em;
        pointer-events: none;
      }

      .swatch {
        display: flex;
        align-items: center;
        justify-content: center;
        height: 32px;
        border-radius: 6px;
        background: var(--sw);
        color: var(--sw-ink);
        border: 1px solid var(--swatch-border);
        /* Le nom de la couleur doit tenir dans la pastille : taille fixe. */
        font-size: 10.5px;
        font-weight: 800;
        letter-spacing: 0.02em;
        overflow: hidden;
      }

      .info {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }

      .grade {
        font-size: var(--font-2xl);
        font-weight: 800;
        line-height: 1.1;
        white-space: nowrap;
        color: var(--text);
      }

      .wall-num small {
        font-size: var(--font-sm);
        font-weight: 700;
        color: var(--text-muted);
      }

      .grade.g4 {
        color: var(--g4);
      }
      .grade.g5 {
        color: var(--g5);
      }
      .grade.g6 {
        color: var(--g6);
      }
      .grade.g7 {
        color: var(--g7);
      }

      .meta {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        font-size: var(--font-xs);
        color: var(--text-muted);
        white-space: nowrap;
      }

      .badge {
        padding: 0 5px;
        border-radius: 4px;
        background: var(--surface-2);
        font-weight: 700;
      }

      .badge.comp {
        background: var(--accent-soft);
        color: var(--accent);
      }

      .grade-line {
        display: flex;
        align-items: center;
        gap: 2px;
      }

      /* Avis des grimpeurs sur la cotation : plus dure, plus facile, juste. */
      .feel {
        display: inline-flex;
        color: var(--text-muted);
      }

      .feel.harder {
        color: var(--danger);
      }

      .feel.easier {
        color: var(--accent);
      }

      .actions {
        display: flex;
        align-items: center;
        gap: 4px;
      }

      .toggle {
        min-width: 46px;
        height: 40px;
        padding: 0 6px;
        border-radius: 10px;
        border: 1.5px solid var(--border);
        background: var(--surface);
        font-size: var(--font-sm);
        font-weight: 700;
        color: var(--text-muted);
      }

      .toggle.lead[aria-pressed='true'] {
        background: var(--lead);
        border-color: var(--lead);
        color: var(--lead-ink);
      }

      .toggle.toprope[aria-pressed='true'] {
        background: var(--toprope);
        border-color: var(--toprope);
        color: var(--toprope-ink);
      }

      /* Ascension avec chute, repos ou partielle : contour seulement. */
      .toggle {
        -webkit-touch-callout: none;
        -webkit-user-select: none;
        user-select: none;
      }

      .toggle.lead.detailed[aria-pressed='true'] {
        background: var(--surface);
        color: var(--lead);
        border-style: dashed;
      }

      .toggle.toprope.detailed[aria-pressed='true'] {
        background: var(--surface);
        color: var(--toprope);
        border-style: dashed;
      }

      .icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 34px;
        height: 40px;
        border-radius: 10px;
        color: var(--text-muted);
      }

      .star[aria-pressed='true'] {
        color: var(--star);
      }

      .note-btn.has-note {
        color: var(--accent);
      }

      .note,
      .details {
        grid-column: 2 / -1;
        margin: 0;
        font-size: var(--font-sm);
        font-style: italic;
        color: var(--text-muted);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .details {
        font-style: normal;
      }

      .menu {
        position: absolute;
        top: calc(100% - 6px);
        right: 8px;
        z-index: 5;
        display: flex;
        flex-direction: column;
        gap: 2px;
        padding: 6px 10px;
        border-radius: 10px;
        border: 1px solid var(--border);
        background: var(--surface);
        box-shadow: var(--shadow);
      }

      .menu .title {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: var(--font-xs);
        font-weight: 700;
        color: var(--text-muted);
      }

      .menu hr {
        width: 100%;
        margin: 2px 0;
        border: 0;
        border-top: 1px solid var(--border);
      }

      .menu label {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 36px;
        font-size: var(--font-lg);
      }
    `,
  ];

  @property({ attribute: false }) route!: Route;
  @property({ type: Boolean, attribute: 'show-wall' }) showWall = false;
  /** Mode « Difficulté » : le mur en gros, sans la cotation (déjà donnée par la page). */
  @property({ type: Boolean, attribute: 'wall-first' }) wallFirst = false;
  @property({ attribute: false }) store: ProgressStore = progressStore;
  @property({ attribute: false }) votes: GradeVotes = gradeVotes;

  /** Façon de grimper dont le menu des détails est ouvert. */
  @state() private menu: ClimbMode | null = null;
  private pressTimer?: ReturnType<typeof setTimeout>;
  /** Un appui long vient d'ouvrir le menu : le clic qui suit ne bascule pas. */
  private skipClick = false;

  constructor() {
    super();
    new StoreController(
      this,
      () => this.store,
      (id) => id === undefined || id === this.route?.id,
    );
    new ChangeController(this, () => this.votes);
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.setAttribute('role', 'listitem');
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.closeMenu();
    this.cancelPress();
  }

  private toggle(flag: ProgressFlag) {
    this.store.toggle(this.route.id, flag);
  }

  private clickMode(mode: ClimbMode, e: Event) {
    if (this.skipClick) {
      this.skipClick = false;
      return;
    }
    const wasDone = isDone(this.store.get(this.route.id));
    this.toggle(mode);
    // Fêtes de fin d'année : une gerbe de flocons quand la voie devient faite.
    if (!wasDone && isDone(this.store.get(this.route.id))) celebrate(e.currentTarget as Element);
  }

  private startPress(mode: ClimbMode, e: PointerEvent) {
    if (e.button !== 0) return;
    this.skipClick = false;
    this.cancelPress();
    this.pressTimer = setTimeout(() => {
      this.skipClick = true;
      this.openMenu(mode);
    }, LONG_PRESS_MS);
  }

  private cancelPress() {
    clearTimeout(this.pressTimer);
    this.pressTimer = undefined;
  }

  /** Clic droit, ou appui long sur Android qui déclenche aussi contextmenu. */
  private onContextMenu(mode: ClimbMode, e: Event) {
    e.preventDefault();
    this.cancelPress();
    this.skipClick = true;
    this.openMenu(mode);
  }

  private openMenu(mode: ClimbMode) {
    if (this.menu === mode) return;
    this.menu = mode;
    document.addEventListener('pointerdown', this.onOutside, true);
    document.addEventListener('keydown', this.onKey);
    this.updateComplete.then(() => this.renderRoot.querySelector<HTMLInputElement>('.menu input')?.focus());
  }

  private closeMenu(restoreFocus = false) {
    const mode = this.menu;
    if (!mode) return;
    this.menu = null;
    document.removeEventListener('pointerdown', this.onOutside, true);
    document.removeEventListener('keydown', this.onKey);
    if (restoreFocus) {
      this.renderRoot.querySelector<HTMLElement>(mode === 't' ? 'button.lead' : 'button.toprope')?.focus();
    }
  }

  private onOutside = (e: Event) => {
    const menu = this.renderRoot.querySelector('.menu');
    if (menu && !e.composedPath().includes(menu)) this.closeMenu();
  };

  private onKey = (e: KeyboardEvent) => {
    // Une feuille ouverte par-dessus (l'aide) se ferme d'abord.
    if (e.key === 'Escape' && !BottomSheet.anyOpen()) this.closeMenu(true);
  };

  /** Cocher un détail coche aussi la façon de grimper ; appliqué tout de suite. */
  private setDetail(mode: ClimbMode, detail: Detail, on: boolean) {
    const key = detailsKey(mode);
    const details = withDetail(this.store.get(this.route.id)[key], detail, on);
    this.store.edit(this.route.id, { [key]: details, ...(on ? { [mode]: true } : {}) });
  }

  private renderMenu(p: RouteProgress, mode: ClimbMode) {
    const title = mode === 't' ? 'En tête' : 'En moulinette';
    const details = detailsOf(p, mode);
    return html`<div class="menu" role="dialog" aria-label="Détails ${title.toLowerCase()}, ${this.label}">
      <span class="title">${title} ${helpButton(this, () => this.closeMenu(true))}</span>
      ${DETAILS.map(
        (d, i) => html`${i > 0 && d.kind !== DETAILS[i - 1].kind ? html`<hr />` : nothing}<label
          ><input
            type="checkbox"
            class="detail-${d.code}"
            .checked=${details.includes(d.code)}
            @change=${(e: Event) => this.setDetail(mode, d.code, (e.target as HTMLInputElement).checked)}
          />${d.label}</label
        >`,
      )}
    </div>`;
  }

  private openNote() {
    this.dispatchEvent(
      new CustomEvent<OpenNoteDetail>('open-note', {
        detail: { route: this.route },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /** Description complète pour les lecteurs d'écran (« voie verte 6a, mur 1 »). */
  private get label(): string {
    const r = this.route;
    const parts = [`voie ${routeName(r)}`];
    if (r.grade) parts.push(r.grade);
    if (r.traverse) parts.push('traversée');
    parts.push(`mur ${r.wall}`);
    return parts.join(' ');
  }

  /** Flèche de tendance à côté de la cotation : avis des grimpeurs, à partir de quelques votes. */
  private renderFeel() {
    const { trend, total } = this.votes.summary(this.route);
    if (!trend) return nothing;
    const label = `${FEEL[trend].label}, ${total} avis`;
    return html`<span class="feel ${trend}" role="img" title=${label} aria-label=${label}>${trendIcon(trend)}</span>`;
  }

  render() {
    const r = this.route;
    if (!r) return nothing;
    const p = this.store.get(r.id);
    const token = colorToken(r.color);
    const swatch = { '--sw': `var(--c-${token}, #888)`, '--sw-ink': `var(--c-${token}-ink, #fff)` };
    const label = this.label;
    const lead = detailsText(p, 't');
    const toprope = detailsText(p, 'm');
    // Pointillés : ascension avec chute, repos ou partielle (pas à vue / flash).
    const leadFlaw = hasFlaw(p, 't');
    const topropeFlaw = hasFlaw(p, 'm');
    const details = [lead && `Tête : ${lead}`, toprope && `Moul. : ${toprope}`].filter(Boolean).join(' · ');

    return html`<div class="row ${isDone(p) ? 'done' : ''}">
      <span class="color">
        <span class="swatch" style=${styleMap(swatch)}>${r.color}</span>
        ${isNewRoute(r) ? html`<span class="new" aria-hidden="true">NEW</span>` : nothing}
        ${this.showWall && !this.wallFirst ? html`<span class="wall">Mur ${r.wall}</span>` : nothing}
      </span>
      <div class="info">
        <span class="grade-line">
          ${this.wallFirst
            ? html`<span class="grade wall-num"><small>Mur</small> ${r.wall}</span>`
            : html`<span class="grade g${gradeLevel(r.grade)}">${r.grade ?? '—'}</span>`}
          ${this.renderFeel()}
        </span>
        <span class="meta">
          ${r.competition ? html`<span class="badge comp">Compét.</span>` : nothing}
          ${r.traverse ? html`<span class="badge">Traversée</span>` : nothing}
          ${r.setter ? html`<span class="setter">${r.setter}</span>` : nothing}
        </span>
      </div>
      <div class="actions">
        <button
          class="toggle lead ${leadFlaw ? 'detailed' : ''}"
          aria-pressed=${p.t ? 'true' : 'false'}
          aria-label="Faite en tête, ${label}"
          @click=${(e: Event) => this.clickMode('t', e)}
          @pointerdown=${(e: PointerEvent) => this.startPress('t', e)}
          @pointerup=${this.cancelPress}
          @pointerleave=${this.cancelPress}
          @pointercancel=${this.cancelPress}
          @contextmenu=${(e: Event) => this.onContextMenu('t', e)}
        >
          Tête
        </button>
        <button
          class="toggle toprope ${topropeFlaw ? 'detailed' : ''}"
          aria-pressed=${p.m ? 'true' : 'false'}
          aria-label="Faite en moulinette, ${label}"
          @click=${(e: Event) => this.clickMode('m', e)}
          @pointerdown=${(e: PointerEvent) => this.startPress('m', e)}
          @pointerup=${this.cancelPress}
          @pointerleave=${this.cancelPress}
          @pointercancel=${this.cancelPress}
          @contextmenu=${(e: Event) => this.onContextMenu('m', e)}
        >
          Moul.
        </button>
        <button
          class="icon star"
          aria-pressed=${p.s ? 'true' : 'false'}
          aria-label="Favori, ${label}"
          @click=${() => this.toggle('s')}
        >
          ${starIcon(!!p.s)}
        </button>
        <button
          class="icon note-btn ${p.n ? 'has-note' : ''}"
          aria-label="Détails et note, ${label}"
          @click=${this.openNote}
        >
          ${noteIcon}
        </button>
      </div>
      ${this.menu ? this.renderMenu(p, this.menu) : nothing}
      ${details ? html`<p class="details">${details}</p>` : nothing}
      ${p.n ? html`<p class="note">${p.n}</p>` : nothing}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lardy-route-row': RouteRow;
  }
}
