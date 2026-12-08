import { LitElement, css, html, nothing } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { copyText } from '../lib/clipboard';
import { progressStore, type ImportResult, type ProgressStore } from '../lib/progress-store';
import { PwaController, pwaState, type InstallMode, type PwaState } from '../lib/pwa';
import { APP_VERSION, RELEASE_NOTES } from '../lib/release-notes';
import { progressSync, type ProgressSync } from '../lib/sync';
import type { FontSize } from '../lib/font-size';
import type { Theme } from '../lib/theme';
import { requestHelp } from './help-sheet';
import { infoIcon } from './icons';
import { requestTutorial } from './tutorial-sheet';
import { showReleaseNotesEvent } from './release-notes-sheet';
import { sharedStyles } from './shared-styles';
import './bottom-sheet';
import './sync-panel';

export interface ThemeChangeDetail {
  theme: Theme;
}

export interface FontSizeChangeDetail {
  fontSize: FontSize;
}

export interface FestiveChangeDetail {
  enabled: boolean;
}

const FESTIVE_OPTIONS: { value: boolean; label: string }[] = [
  { value: true, label: 'Activé' },
  { value: false, label: 'Désactivé' },
];

const FONT_SIZE_OPTIONS: { value: FontSize; label: string }[] = [
  { value: 'small', label: 'Petite' },
  { value: 'medium', label: 'Moyenne' },
  { value: 'large', label: 'Grande' },
];

const THEME_OPTIONS: { value: Theme; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
];

/** Dépôt du code source, pour le lien « Contribuer ». */
export const REPO_URL = 'https://github.com/romgere/mur_assga';
export const AUTHOR_URL = 'https://mestres.fr';

/** Délai pendant lequel le bouton « Remettre à zéro » attend la confirmation. */
export const CLEAR_CONFIRM_MS = 4000;

/**
 * Réglages : thème, taille du texte, installation de l'application, nouveautés de la version, sauvegarde en ligne,
 * sauvegarde manuelle (texte JSON à copier, restauration d'un texte collé et validé ; masquées quand la
 * sauvegarde en ligne est active) et remise à zéro des voies en deux temps.
 */
@customElement('lardy-settings-sheet')
export class SettingsSheet extends LitElement {
  static styles = [
    sharedStyles,
    css`
      section {
        padding: 12px 0;
        border-top: 1px solid var(--border);
      }

      section:first-of-type {
        border-top: 0;
      }

      h3 {
        margin: 0 0 6px;
        font-size: var(--font-lg);
      }

      p {
        margin: 0 0 8px;
        font-size: var(--font-md);
        color: var(--text-muted);
      }

      .segmented {
        display: flex;
        padding: 3px;
        border-radius: 12px;
        background: var(--surface-2);
      }

      .segmented button {
        flex: 1;
        height: 36px;
        border-radius: 9px;
        font-weight: 600;
        color: var(--text-muted);
      }

      .segmented button[aria-checked='true'] {
        background: var(--surface);
        color: var(--text);
        box-shadow: 0 1px 3px rgb(0 0 0 / 0.15);
      }

      textarea {
        min-height: 90px;
        font-family: ui-monospace, Menlo, Consolas, monospace;
        font-size: var(--font-xs);
        background: var(--bg);
      }

      /* Boutons d'action centrés ; leur message s'affiche dessous. */
      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 8px;
        margin-top: 8px;
      }

      .row .feedback:not(:empty) {
        flex-basis: 100%;
        text-align: center;
      }

      .install {
        display: flex;
        margin: 0 auto;
      }

      .feedback {
        font-size: var(--font-md);
        font-weight: 600;
      }

      .feedback.ok {
        color: var(--accent);
      }

      .feedback.error {
        color: var(--danger);
      }

      .warning {
        padding: 8px 10px;
        border-radius: 10px;
        border: 1px solid var(--danger);
        color: var(--danger);
      }

      .version {
        display: flex;
        align-items: center;
        gap: 4px;
        margin: 0;
      }

      .info {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        border-radius: 18px;
        color: var(--accent);
      }

      ol {
        margin: 0;
        padding-left: 22px;
        font-size: var(--font-md);
      }

      ol li + li {
        margin-top: 4px;
      }

      .about {
        font-size: var(--font-sm);
        text-align: center;
      }

      .about p {
        margin: 0 0 4px;
      }

      a,
      .link {
        color: var(--accent);
        font-weight: 600;
      }

      /* Ouvre une feuille : un bouton, mais présenté comme un lien. */
      .link {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 0;
        font-size: var(--font-md);
        text-align: left;
      }

      .link span {
        text-decoration: underline;
      }

      .link svg {
        flex: none;
      }

      .link.tutorial {
        display: flex;
        margin-top: 10px;
      }
    `,
  ];

  @property({ type: Boolean }) open = false;
  @property() theme: Theme = 'auto';
  @property() fontSize: FontSize = 'medium';
  /** Section « Décor de Noël » : seulement pendant les fêtes (1er décembre – 6 janvier). */
  @property({ type: Boolean }) festiveSeason = false;
  @property({ type: Boolean }) festive = true;
  @property({ attribute: false }) store: ProgressStore = progressStore;
  @property({ attribute: false }) pwa: PwaState = pwaState;
  @property({ attribute: false }) sync: ProgressSync = progressSync;

  @state() private exportText = '';
  @state() private copyFeedback = '';
  @state() private importDraft = '';
  @state() private importResult: ImportResult | null = null;
  @state() private confirmingClear = false;
  @state() private clearDone = false;

  @query('textarea.export') private exportField?: HTMLTextAreaElement;

  private clearTimer = 0;
  private subscribedSync?: ProgressSync;
  private onSyncChange = () => this.requestUpdate();

  constructor() {
    super();
    new PwaController(this, () => this.pwa);
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.subscribeSync();
  }

  private subscribeSync() {
    this.subscribedSync?.removeEventListener('change', this.onSyncChange);
    this.subscribedSync = this.sync;
    this.sync.addEventListener('change', this.onSyncChange);
  }

  protected willUpdate(changed: Map<string, unknown>): void {
    if (this.isConnected && this.subscribedSync !== this.sync) this.subscribeSync();
    if (changed.has('open') && this.open) {
      this.exportText = this.store.exportText();
      this.copyFeedback = '';
      this.importDraft = '';
      this.importResult = null;
      this.clearDone = false;
      this.resetClear();
    }
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this.clearTimer);
    this.subscribedSync?.removeEventListener('change', this.onSyncChange);
    this.subscribedSync = undefined;
  }

  private close() {
    this.open = false;
    this.resetClear();
    this.dispatchEvent(new CustomEvent('close'));
  }

  private setTheme(theme: Theme) {
    this.theme = theme;
    this.dispatchEvent(new CustomEvent<ThemeChangeDetail>('theme-change', { detail: { theme } }));
  }

  private setFontSize(fontSize: FontSize) {
    this.fontSize = fontSize;
    this.dispatchEvent(new CustomEvent<FontSizeChangeDetail>('font-size-change', { detail: { fontSize } }));
  }

  private setFestive(enabled: boolean) {
    this.festive = enabled;
    this.dispatchEvent(new CustomEvent<FestiveChangeDetail>('festive-change', { detail: { enabled } }));
  }

  private renderFestive() {
    return html`<section>
      <h3 id="festive-label">Décor de Noël</h3>
      <p>Neige dans l’en-tête, boules de Noël et flocons quand vous cochez une voie, jusqu’au 6 janvier.</p>
      <div class="segmented" role="radiogroup" aria-labelledby="festive-label">
        ${FESTIVE_OPTIONS.map(
          (o) =>
            html`<button
              role="radio"
              data-festive=${o.value ? 'on' : 'off'}
              aria-checked=${o.value === this.festive ? 'true' : 'false'}
              @click=${() => this.setFestive(o.value)}
            >
              ${o.label}
            </button>`,
        )}
      </div>
    </section>`;
  }

  private async copy() {
    const ok = await copyText(this.exportText, this.exportField);
    this.copyFeedback = ok ? 'Copié !' : 'Copie impossible : sélectionnez le texte à la main.';
  }

  private restore() {
    this.importResult = this.store.importText(this.importDraft);
    if (this.importResult.ok) {
      this.importDraft = '';
      this.exportText = this.store.exportText();
    }
  }

  private renderInstall() {
    const mode = this.pwa.installMode;
    if (mode === 'installed') {
      return html`<p class="install-status">L’application est installée sur cet appareil.</p>`;
    }
    return html`<p class="install-intro">Installez l’application pour l’utiliser hors ligne (optionnel).</p>
      ${this.renderInstallSteps(mode)}`;
  }

  private renderInstallSteps(mode: InstallMode) {
    switch (mode) {
      case 'prompt':
        return html`<button class="btn primary install" @click=${() => this.pwa.install()}>
          Installer l’application
        </button>`;
      case 'ios':
        return html`<ol class="ios-steps">
          <li>Ouvrez cette page dans <strong>Safari</strong>.</li>
          <li>Touchez le bouton <strong>Partager</strong> (le carré avec une flèche vers le haut).</li>
          <li>Choisissez <strong>« Sur l’écran d’accueil »</strong>, puis <strong>Ajouter</strong>.</li>
        </ol>`;
      default:
        return html`<p class="install-manual">
          Utilisez le menu de votre navigateur : <strong>« Installer l’application »</strong> ou
          <strong>« Ajouter à l’écran d’accueil »</strong>.
        </p>`;
    }
  }

  /** Premier appui : demande de confirmation ; second appui : effacement. */
  private clear() {
    if (!this.confirmingClear) {
      this.confirmingClear = true;
      this.clearDone = false;
      this.clearTimer = window.setTimeout(() => (this.confirmingClear = false), CLEAR_CONFIRM_MS);
      return;
    }
    this.resetClear();
    this.store.clear();
    this.exportText = this.store.exportText();
    this.clearDone = true;
  }

  private resetClear() {
    clearTimeout(this.clearTimer);
    this.confirmingClear = false;
  }

  /** Sauvegarde manuelle : texte à copier, puis restauration d'un texte collé. */
  private renderLocalBackup() {
    return html`<section>
        <h3>Sauvegarde manuelle</h3>
        ${this.store.persistent
          ? html`<p>
              Vos voies sont enregistrées dans ce navigateur uniquement. Copiez ce texte et gardez-le (notes, mail…)
              pour le restaurer sur un autre appareil.
            </p>`
          : html`<p class="warning" role="alert">
              Le stockage du navigateur est indisponible (navigation privée ?) : vos voies seront perdues à la
              fermeture. Copiez la sauvegarde ci-dessous.
            </p>`}
        <label class="visually-hidden" for="export">Texte de sauvegarde</label>
        <textarea id="export" class="export" readonly .value=${this.exportText}></textarea>
        <div class="row">
          <button class="btn primary copy" @click=${this.copy}>Copier</button>
          <span class="feedback ok" role="status">${this.copyFeedback}</span>
        </div>
      </section>

      <section>
        <h3>Restauration</h3>
        <p>Collez une sauvegarde : elle remplace toutes les données actuelles.</p>
        <label class="visually-hidden" for="import">Sauvegarde à restaurer</label>
        <textarea
          id="import"
          class="import"
          placeholder='{"app":"lardy2026", …}'
          .value=${this.importDraft}
          @input=${(e: Event) => {
            this.importDraft = (e.target as HTMLTextAreaElement).value;
            this.importResult = null;
          }}
        ></textarea>
        <div class="row">
          <button class="btn restore" ?disabled=${!this.importDraft.trim()} @click=${this.restore}>Restaurer</button>
          <span class="feedback ${this.importResult?.ok ? 'ok' : 'error'}" role="status"
            >${this.importResult?.message ?? ''}</span
          >
        </div>
      </section>`;
  }


  render() {
    return html`<lardy-sheet .open=${this.open} heading="Réglages" @close=${this.close}>
      <section>
        <h3 id="theme-label">Thème</h3>
        <div class="segmented" role="radiogroup" aria-labelledby="theme-label">
          ${THEME_OPTIONS.map(
            (o) =>
              html`<button
                role="radio"
                data-theme=${o.value}
                aria-checked=${o.value === this.theme ? 'true' : 'false'}
                @click=${() => this.setTheme(o.value)}
              >
                ${o.label}
              </button>`,
          )}
        </div>
      </section>

      <section>
        <h3 id="font-size-label">Taille du texte</h3>
        <div class="segmented" role="radiogroup" aria-labelledby="font-size-label">
          ${FONT_SIZE_OPTIONS.map(
            (o) =>
              html`<button
                role="radio"
                data-font-size=${o.value}
                aria-checked=${o.value === this.fontSize ? 'true' : 'false'}
                @click=${() => this.setFontSize(o.value)}
              >
                ${o.label}
              </button>`,
          )}
        </div>
      </section>

      ${this.festiveSeason ? this.renderFestive() : nothing}

      <section>
        <h3>Aide</h3>
        <button class="link help" @click=${() => requestHelp(this)}>
          ${infoIcon()}<span>États d’une voie : tête, moulinette, à vue, chute…</span>
        </button>
        <button class="link tutorial" @click=${() => requestTutorial(this)}>
          ${infoIcon()}<span>Revoir le tutoriel de prise en main</span>
        </button>
      </section>

      <section>
        <h3>Application</h3>
        ${this.renderInstall()}
      </section>

      <section>
        <p class="version">
          Version ${APP_VERSION} installée.
          <button
            class="info release-notes"
            aria-label="Voir les nouveautés"
            title="Voir les nouveautés"
            @click=${() => this.dispatchEvent(showReleaseNotesEvent({ heading: 'Nouveautés', notes: RELEASE_NOTES.slice(0, 1) }))}
          >
            ${infoIcon(22)}
          </button>
        </p>
      </section>

      <section>
        <h3>Sauvegarde en ligne</h3>
        <lardy-sync-panel .sync=${this.sync}></lardy-sync-panel>
      </section>

      ${this.sync.enabled ? nothing : this.renderLocalBackup()}

      <section>
        <h3>Remise à zéro</h3>
        <p>
          Décoche toutes les voies et supprime les favoris et les notes de la saison${this.sync.enabled
            ? ', sur cet appareil et dans votre sauvegarde en ligne'
            : ''}.
        </p>
        <div class="row">
          <button class="btn danger clear" @click=${this.clear}>
            ${this.confirmingClear ? 'Confirmer la remise à zéro' : 'Remettre à zéro'}
          </button>
          <span class="feedback ok" role="status"
            >${this.confirmingClear ? 'Appuyez à nouveau pour confirmer.' : this.clearDone ? 'Voies remises à zéro.' : ''}</span
          >
        </div>
      </section>

      <section class="about">
        <p>${this.store.topo.club} · ${this.store.topo.title}</p>
        <p class="credits">
          Clau-codé avec <span role="img" aria-label="amour">❤️</span> par
          <a href=${AUTHOR_URL} target="_blank" rel="noopener">Jérôme</a> -
          <a href=${REPO_URL} target="_blank" rel="noopener">Contribuer</a>
        </p>
      </section>
    </lardy-sheet>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lardy-settings-sheet': SettingsSheet;
  }
}
