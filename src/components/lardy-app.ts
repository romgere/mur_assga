import { LitElement, css, html } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { keyed } from 'lit/directives/keyed.js';
import { styleMap } from 'lit/directives/style-map.js';
import { progressStore, type ProgressStore } from '../lib/progress-store';
import { pwaState, type PwaState } from '../lib/pwa';
import { takeUnseenNotes } from '../lib/release-notes';
import { storage as defaultStorage, type KeyValueStorage } from '../lib/storage';
import { applyFontSize, loadFontSize, saveFontSize, type FontSize } from '../lib/font-size';
import { applyFestive, isFestiveSeason, loadFestive, saveFestive } from '../lib/festive';
import { applyTheme, loadTheme, saveTheme, type Theme } from '../lib/theme';
import { markTutorialSeen, tutorialSeen } from '../lib/tutorial';
import type { Route } from '../lib/topo';
import { defaultFilters, loadUiState, saveUiState, type UiState } from '../lib/ui-state';
import { gradePages, wallPages, type Page } from '../lib/views';
import type { FiltersChangeDetail } from './all-routes-view';
import type { ModeChangeDetail } from './mode-tabs';
import type { PageSelectDetail } from './pager-dots';
import type { OpenNoteDetail } from './route-row';
import type { ShowReleaseNotesDetail } from './release-notes-sheet';
import type { PageChangeDetail, RoutePager } from './route-pager';
import type { FestiveChangeDetail, FontSizeChangeDetail, ThemeChangeDetail } from './settings-sheet';
import type { ShowRoutesDetail, StatsCountChangeDetail } from './stats-view';
import { sharedStyles } from './shared-styles';
import './all-routes-view';
import './favorites-view';
import './mode-tabs';
import { OPEN_HELP } from './help-sheet';
import { gearIcon } from './icons';
import './note-sheet';
import './pager-dots';
import './release-notes-sheet';
import './route-pager';
import './settings-sheet';
import './stats-view';
import { ONBOARDING, OPEN_TUTORIAL, type OpenTutorialDetail } from './tutorial-sheet';
import './update-banner';

/** Flocons de l'en-tête : position, taille, durée, décalage et dérive fixes (rendu stable). */
const FLAKES = [
  [2, 19, 11.5, 5.1, 12],
  [7, 19, 10.3, 3.5, -20],
  [11, 21, 10.2, 3.7, -20],
  [16, 13, 10.1, 0.9, 20],
  [20, 13, 10.6, 2.4, 12],
  [25, 21, 10.8, 3.7, 20],
  [29, 13, 8.7, 1.1, -20],
  [34, 21, 8.6, 2.8, 12],
  [39, 21, 11.4, 3.1, 30],
  [43, 17, 10.2, 4.0, 12],
  [48, 17, 9.9, 3.3, -30],
  [52, 17, 9.6, 1.4, -12],
  [57, 13, 8.7, 4.6, 12],
  [61, 13, 11.5, 2.3, -30],
  [66, 13, 9.2, 5.6, -30],
  [71, 19, 9.8, 4.3, 12],
  [75, 13, 10.5, 1.2, 30],
  [80, 17, 9.7, 1.9, -30],
  [84, 19, 11.2, 0.7, -20],
  [89, 13, 8.5, 2.8, 12],
  [93, 15, 10.9, 1.1, 20],
  [98, 15, 11.9, 4.6, 12],
];

const snow = html`<div class="snow" aria-hidden="true">
  ${FLAKES.map(
    ([left, size, duration, delay, drift]) =>
      html`<span
        style=${styleMap({
          left: `${left}%`,
          fontSize: `${size}px`,
          animationDuration: `${duration}s`,
          animationDelay: `${delay}s`,
          '--drift': `${drift}px`,
        })}
        >❄</span
      >`,
  )}
</div>`;

/** Guirlande : 18 ampoules de quatre couleurs le long d'un fil qui ondule. */
const BULBS = ['#ff3b30', '#ffcc00', '#34c759', '#3d8bff'];
const GARLAND_BULBS = 18;
const garland = html`<div class="garland" aria-hidden="true">
  <svg viewBox="0 0 180 10" preserveAspectRatio="none">
    <path
      d="M0 2 ${Array.from({ length: GARLAND_BULBS }, (_, i) => `Q ${i * 10 + 5} 9 ${(i + 1) * 10} 2`).join(' ')}"
      fill="none"
      stroke="#6b6f66"
      stroke-width="0.8"
      vector-effect="non-scaling-stroke"
    />
  </svg>
  ${Array.from(
    { length: GARLAND_BULBS },
    (_, i) =>
      html`<i
        style=${styleMap({
          left: `${((i + 0.5) / GARLAND_BULBS) * 100}%`,
          '--bulb': BULBS[i % BULBS.length],
          animationDelay: `${(i % 3) * 0.3}s`,
        })}
      ></i>`,
  )}
</div>`;

/** Sapin décoré et trois cadeaux à son pied. */
const scene = html`<svg class="scene" viewBox="0 0 120 110" aria-hidden="true">
  <rect x="55" y="88" width="10" height="14" fill="#7a4a24" />
  <path d="M60 14 L84 50 H72 L92 74 H78 L98 96 H22 L42 74 H28 L48 50 H36 Z" fill="#1f7a3a" />
  <path d="M60 14 L84 50 H72 L92 74 H78 L98 96 H60 Z" fill="#17652f" />
  <path d="M44 56 Q60 64 76 54 M36 80 Q60 90 86 78" fill="none" stroke="#f3d36b" stroke-width="1.6" />
  <circle cx="52" cy="44" r="3" fill="#e8483b" />
  <circle cx="68" cy="62" r="3" fill="#3d8bff" />
  <circle cx="48" cy="70" r="3" fill="#ffcc00" />
  <circle cx="74" cy="86" r="3" fill="#e8483b" />
  <circle cx="44" cy="90" r="3" fill="#ffffff" />
  <path d="M60 4 L62.6 10 L69 10.4 L64 14.4 L65.7 20.6 L60 17 L54.3 20.6 L56 14.4 L51 10.4 L57.4 10 Z" fill="#ffcc00" />
  <rect x="8" y="86" width="22" height="20" rx="2" fill="#d42a2a" />
  <rect x="17" y="86" width="4" height="20" fill="#f3d36b" />
  <rect x="6" y="82" width="26" height="6" rx="1.5" fill="#e8483b" />
  <path d="M19 82 Q12 74 15 79 Q16 82 19 82 Q26 74 23 79 Q22 82 19 82" fill="none" stroke="#f3d36b" stroke-width="2" />
  <rect x="84" y="92" width="16" height="14" rx="2" fill="#3d8bff" />
  <rect x="90.5" y="92" width="3" height="14" fill="#ffffff" />
  <rect x="98" y="84" width="18" height="22" rx="2" fill="#34a853" />
  <rect x="105.5" y="84" width="3" height="22" fill="#e8483b" />
  <rect x="98" y="93" width="18" height="3" fill="#e8483b" />
</svg>`;

/** Bonnet rouge à pompon, posé sur le sommet du logo. */
const hatIcon = html`<svg class="hat" viewBox="0 0 22 18" aria-hidden="true">
  <path d="M3 13 C5 5 11 1 17 3 C19 4 20 7 19.5 10 L17 8 C15 7 13 9 13 13 Z" fill="#d42a2a" />
  <rect x="1" y="12" width="14" height="4.5" rx="2.25" fill="#fff" stroke="#d9d9d9" stroke-width="0.6" />
  <circle cx="19.5" cy="11" r="2.4" fill="#fff" stroke="#d9d9d9" stroke-width="0.6" />
</svg>`;

/**
 * Racine de l'application : en-tête (compteurs, modes, réglages), vue
 * courante, barre de pastilles et feuilles modales. Un clic sur une voie ne
 * repeint que sa ligne et les compteurs (voir StoreController) : le pager
 * n'est reconstruit qu'au changement de mode.
 */
@customElement('lardy-app')
export class LardyApp extends LitElement {
  static styles = [
    sharedStyles,
    css`
      :host {
        display: flex;
        flex-direction: column;
        height: 100%;
        background: var(--bg);
        color: var(--text);
      }

      header {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 14px;
        padding: max(10px, env(safe-area-inset-top)) var(--gutter-right) 8px var(--gutter-left);
      }

      header > :not(.snow, .garland) {
        position: relative;
      }

      .title {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      /* Logo du club : version verte en clair, blanche en sombre (tokens). */
      .logo {
        flex: none;
        height: 44px;
        width: auto;
      }

      .logo-wrap {
        position: relative;
        flex: none;
        display: flex;
      }

      /* Fêtes de fin d'année : bonnet posé sur le sommet du logo. */
      .hat {
        display: var(--festive-display, none);
        position: absolute;
        top: -8px;
        left: 1px;
        width: 24px;
        height: 20px;
        transform: rotate(-14deg);
        pointer-events: none;
      }

      /*
       * Neige sur tout l'écran, par-dessus les voies sans bloquer les touches,
       * en continu. Une vingtaine de flocons animés en transform seulement
       * (composité, sans repeindre la page). Se coupe dans les réglages ; rien
       * si le système demande de réduire les animations.
       */
      .snow {
        display: var(--festive-display, none);
        position: fixed;
        inset: 0;
        z-index: 5;
        overflow: hidden;
        pointer-events: none;
      }

      .snow span {
        position: absolute;
        top: -12px;
        color: var(--festive-flake);
        text-shadow: 0 0 2px rgb(0 0 0 / 0.25);
        opacity: 0;
        line-height: 1;
        animation: snowfall linear infinite both;
      }

      @keyframes snowfall {
        0% {
          transform: translate(0, 0) rotate(0deg);
          opacity: 0;
        }
        10% {
          opacity: 1;
        }
        90% {
          opacity: 0.9;
        }
        100% {
          transform: translate(var(--drift), calc(100vh + 24px)) rotate(240deg);
          opacity: 0;
        }
      }

      /* Guirlande lumineuse sous l'en-tête, qui clignote en continu. */
      .garland {
        display: var(--festive-display, none);
        position: absolute;
        left: 0;
        right: 0;
        bottom: -9px;
        z-index: 2;
        height: 18px;
        pointer-events: none;
      }

      .garland svg {
        position: absolute;
        inset: 0 0 auto;
        width: 100%;
        height: 10px;
      }

      .garland i {
        position: absolute;
        top: 4px;
        width: 7px;
        height: 11px;
        margin-left: -3.5px;
        border-radius: 50% 50% 50% 50% / 40% 40% 60% 60%;
        background: var(--bulb);
        box-shadow: 0 0 6px 1px var(--bulb);
        animation: twinkle 0.9s ease-in-out infinite alternate;
      }

      .garland i::before {
        content: '';
        position: absolute;
        top: -2px;
        left: 1.5px;
        width: 4px;
        height: 3px;
        border-radius: 1px;
        background: #6b6f66;
      }

      /* Neige posée tout en bas de l'écran et sur la barre du bas, sans bloquer les touches. */
      footer::before,
      .ground {
        display: var(--festive-display, none);
        position: fixed;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 4;
        height: 16px;
        background:
          linear-gradient(var(--festive-snow), var(--festive-snow)) 0 100% / 100% 6px no-repeat,
          radial-gradient(ellipse 11px 7px at 50% 100%, var(--festive-snow) 98%, transparent) 0 100% / 17px 12px repeat-x,
          radial-gradient(ellipse 18px 10px at 50% 100%, var(--festive-snow) 98%, transparent) 9px 100% / 43px 16px repeat-x;
        filter: drop-shadow(0 -1px 1.5px var(--festive-snow-shadow));
        pointer-events: none;
      }

      footer::before {
        content: '';
        position: absolute;
        top: -11px;
        bottom: auto;
        z-index: 2;
      }

      @keyframes twinkle {
        to {
          opacity: 0.35;
          box-shadow: none;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .snow {
          display: none;
        }

        .garland i {
          animation: none;
        }
      }

      .logo.light {
        display: var(--logo-light-display);
      }

      .logo.dark {
        display: var(--logo-dark-display);
      }

      h1 {
        flex: 1;
        min-width: 0;
        margin: 0;
        font-size: var(--font-xl);
        line-height: 1.2;
        text-align: center;
      }

      h1,
      h1 small {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      h1 small {
        display: block;
        font-size: var(--font-xs);
        font-weight: 600;
        color: var(--text-muted);
      }

      /* Très petits écrans (320 px) : titre et sous-titre sur une ligne. */
      @media (max-width: 359px) {
        h1 {
          font-size: var(--font-lg);
        }

        h1 small {
          font-size: var(--font-xs);
        }
      }

      .settings {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 44px;
        height: 44px;
        border-radius: 22px;
        color: var(--text-muted);
      }

      main {
        position: relative;
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: column;
      }

      main > :not(.scene) {
        position: relative;
        z-index: 1;
        flex: 1;
        min-height: 0;
      }

      /*
       * Fêtes de fin d'année : sapin et cadeaux posés en bas de la vue (juste
       * au-dessus de la barre des murs, ou au bord de l'écran), derrière le contenu.
       */
      .scene {
        display: var(--festive-display, none);
        position: absolute;
        right: 6px;
        /* Pied du sapin et cadeaux plantés dans la neige, qui passe devant. */
        bottom: -2px;
        z-index: 0;
        width: 120px;
        height: 110px;
        pointer-events: none;
      }



      footer {
        position: relative;
        border-top: 1px solid var(--border);
        background: var(--surface);
        /* Pendant les fêtes, place pour la neige posée en bas de l'écran. */
        padding-bottom: max(env(safe-area-inset-bottom), var(--festive-ground, 0px));
      }
    `,
  ];

  @property({ attribute: false }) store: ProgressStore = progressStore;
  @property({ attribute: false }) storage: KeyValueStorage = defaultStorage;
  @property({ attribute: false }) pwa: PwaState = pwaState;

  @state() private ui!: UiState;
  @state() private theme: Theme = 'auto';
  @state() private fontSize: FontSize = 'medium';
  /** Décor des fêtes : saison en cours (calculée au lancement) et choix de l'utilisateur. */
  @state() private festiveSeason = false;
  @state() private festive = true;
  @state() private noteRoute: Route | null = null;
  @state() private settingsOpen = false;
  @state() private releaseNotes: ShowReleaseNotesDetail | null = null;
  @state() private helpOpen = false;
  /** Tutoriel ouvert : ses étapes, et s'il s'agit de la prise en main. */
  @state() private tutorial: { steps: string[]; onboarding: boolean } | null = null;

  @query('lardy-route-pager') private pager?: RoutePager;

  private wallPages: Page[] = [];
  private gradePages: Page[] = [];

  connectedCallback(): void {
    super.connectedCallback();
    const topo = this.store.topo;
    this.wallPages = wallPages(topo);
    this.gradePages = gradePages(topo);
    this.ui = loadUiState(topo.grades.length, this.storage);
    this.ui.wallPage = Math.min(this.ui.wallPage, this.wallPages.length - 1);
    this.ui.gradePage = Math.min(this.ui.gradePage, this.gradePages.length - 1);
    this.theme = loadTheme(this.storage);
    this.fontSize = loadFontSize(this.storage);
    this.festiveSeason = isFestiveSeason();
    this.festive = loadFestive(this.storage);
    // Avant tout enregistrement : takeUnseenNotes reconnaît un nouvel utilisateur à son stockage vide.
    const unseen = takeUnseenNotes(this.storage);
    // Tutoriel à tous ceux qui ne l'ont pas vu, anciens utilisateurs compris. Il
    // présente déjà l'application : les nouveautés (déjà marquées vues) attendent.
    if (!tutorialSeen(this.storage)) this.tutorial = { steps: ONBOARDING, onboarding: true };
    else if (unseen.length) this.releaseNotes = { heading: 'Application mise à jour', notes: unseen };
    // L'aide peut être demandée de partout : lignes, détails d'une voie, réglages, tutoriel.
    this.addEventListener(OPEN_HELP, this.onOpenHelp);
    this.addEventListener(OPEN_TUTORIAL, this.onOpenTutorial);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener(OPEN_HELP, this.onOpenHelp);
    this.removeEventListener(OPEN_TUTORIAL, this.onOpenTutorial);
  }

  private onOpenHelp = () => {
    this.helpOpen = true;
  };

  /** Depuis les réglages (prise en main) ou une note de version (étapes dédiées). */
  private onOpenTutorial = (e: Event) => {
    const steps = (e as CustomEvent<OpenTutorialDetail>).detail?.steps;
    this.settingsOpen = false;
    this.releaseNotes = null;
    this.tutorial = steps ? { steps, onboarding: false } : { steps: ONBOARDING, onboarding: true };
  };

  /** Passée ou terminée, la prise en main ne se rouvre plus toute seule. */
  private onTutorialClose() {
    if (this.tutorial?.onboarding) markTutorialSeen(this.storage);
    this.tutorial = null;
  }

  private get pages(): Page[] {
    return this.ui.mode === 'grade' ? this.gradePages : this.wallPages;
  }

  private get pageIndex(): number {
    return this.ui.mode === 'grade' ? this.ui.gradePage : this.ui.wallPage;
  }

  private persistUi(next: UiState) {
    this.ui = next;
    saveUiState(next, this.storage);
  }

  private onModeChange(e: CustomEvent<ModeChangeDetail>) {
    this.persistUi({ ...this.ui, mode: e.detail.mode });
  }

  /** Le pager suit le doigt ; on ne fait que mémoriser la page pour les pastilles. */
  private onPageChange(e: CustomEvent<PageChangeDetail>) {
    const key = this.ui.mode === 'grade' ? 'gradePage' : 'wallPage';
    this.persistUi({ ...this.ui, [key]: e.detail.index });
  }

  private onPageSelect(e: CustomEvent<PageSelectDetail>) {
    this.pager?.goTo(e.detail.index);
  }

  private onStatsCountChange(e: CustomEvent<StatsCountChangeDetail>) {
    this.persistUi({ ...this.ui, statsCount: e.detail.count });
  }

  /** Raccourci des stats : « Toutes », filtré sur le statut, du plus dur au plus facile. */
  private onShowRoutes(e: CustomEvent<ShowRoutesDetail>) {
    const filters = { ...defaultFilters(this.store.topo.grades.length), status: e.detail.status, sort: 'desc' as const };
    this.persistUi({ ...this.ui, mode: 'all', filters });
  }

  private onFiltersChange(e: CustomEvent<FiltersChangeDetail>) {
    this.persistUi({ ...this.ui, filters: e.detail.filters });
  }

  private onOpenNote(e: CustomEvent<OpenNoteDetail>) {
    this.noteRoute = e.detail.route;
  }

  private onThemeChange(e: CustomEvent<ThemeChangeDetail>) {
    this.theme = e.detail.theme;
    applyTheme(this.theme);
    saveTheme(this.theme, this.storage);
  }

  private onFontSizeChange(e: CustomEvent<FontSizeChangeDetail>) {
    this.fontSize = e.detail.fontSize;
    applyFontSize(this.fontSize);
    saveFontSize(this.fontSize, this.storage);
  }

  private onFestiveChange(e: CustomEvent<FestiveChangeDetail>) {
    this.festive = e.detail.enabled;
    applyFestive(this.festiveSeason && this.festive);
    saveFestive(this.festive, this.storage);
  }

  private onShowReleaseNotes(e: CustomEvent<ShowReleaseNotesDetail>) {
    this.settingsOpen = false;
    this.releaseNotes = e.detail;
  }

  private renderView() {
    if (this.ui.mode === 'favorites') {
      return html`<lardy-favorites-view .store=${this.store}></lardy-favorites-view>`;
    }
    if (this.ui.mode === 'stats') {
      return html`<lardy-stats-view
        .store=${this.store}
        count=${this.ui.statsCount}
        @count-change=${this.onStatsCountChange}
        @show-routes=${this.onShowRoutes}
      ></lardy-stats-view>`;
    }
    if (this.ui.mode === 'all') {
      return html`<lardy-all-routes-view
        .routes=${this.store.topo.routes}
        .grades=${this.store.topo.grades}
        .filters=${this.ui.filters}
        .store=${this.store}
        @filters-change=${this.onFiltersChange}
      ></lardy-all-routes-view>`;
    }
    // Clé = mode : un nouveau pager est créé à chaque changement de mode.
    return keyed(
      this.ui.mode,
      html`<lardy-route-pager
        data-mode=${this.ui.mode}
        .pages=${this.pages}
        .initialIndex=${this.pageIndex}
        .store=${this.store}
        @page-change=${this.onPageChange}
      ></lardy-route-pager>`,
    );
  }

  render() {
    const topo = this.store.topo;
    const paged = this.ui.mode === 'wall' || this.ui.mode === 'grade';
    return html`${this.festiveSeason ? snow : ''}<header>
        ${this.festiveSeason ? garland : ''}
        <div class="title">
          <span class="logo-wrap">
            <img class="logo light" src="/logo-header-light.png" alt="" width="38" height="44" />
            <img class="logo dark" src="/logo-header-dark.png" alt="" width="37" height="44" />
            ${this.festiveSeason ? hatIcon : ''}
          </span>
          <h1>Mur d'escalade de Lardy<small>${topo.club} · ${topo.title}</small></h1>
          <button class="settings" aria-label="Réglages" @click=${() => (this.settingsOpen = true)}>${gearIcon}</button>
        </div>
        <lardy-mode-tabs .mode=${this.ui.mode} @mode-change=${this.onModeChange}></lardy-mode-tabs>
        <lardy-update-banner .pwa=${this.pwa} @show-release-notes=${this.onShowReleaseNotes}></lardy-update-banner>
      </header>
      <main @open-note=${this.onOpenNote}>${this.festiveSeason ? scene : ''}${this.renderView()}</main>
      ${paged
        ? html`<footer>
            <lardy-pager-dots
              .pages=${this.pages}
              .index=${this.pageIndex}
              .store=${this.store}
              label=${this.ui.mode === 'grade' ? 'Cotations' : 'Murs'}
              @page-select=${this.onPageSelect}
            ></lardy-pager-dots>
          </footer>`
        : ''}
      ${this.festiveSeason ? html`<div class="ground" aria-hidden="true"></div>` : ''}
      <lardy-note-sheet
        .route=${this.noteRoute}
        .store=${this.store}
        @close=${() => (this.noteRoute = null)}
      ></lardy-note-sheet>
      <lardy-settings-sheet
        .pwa=${this.pwa}
        .open=${this.settingsOpen}
        .theme=${this.theme}
        .fontSize=${this.fontSize}
        .festiveSeason=${this.festiveSeason}
        .festive=${this.festive}
        .store=${this.store}
        @theme-change=${this.onThemeChange}
        @font-size-change=${this.onFontSizeChange}
        @festive-change=${this.onFestiveChange}
        @show-release-notes=${this.onShowReleaseNotes}
        @close=${() => (this.settingsOpen = false)}
      ></lardy-settings-sheet>
      <lardy-release-notes-sheet
        .open=${!!this.releaseNotes}
        heading=${this.releaseNotes?.heading ?? ''}
        .notes=${this.releaseNotes?.notes ?? []}
        @close=${() => (this.releaseNotes = null)}
      ></lardy-release-notes-sheet>
      <lardy-tutorial-sheet
        .open=${!!this.tutorial}
        .steps=${this.tutorial?.steps ?? ONBOARDING}
        finishLabel=${this.tutorial?.onboarding === false ? 'Compris' : 'C’est parti !'}
        @close=${this.onTutorialClose}
      ></lardy-tutorial-sheet>
      <lardy-help-sheet .open=${this.helpOpen} @close=${() => (this.helpOpen = false)}></lardy-help-sheet>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lardy-app': LardyApp;
  }
}
