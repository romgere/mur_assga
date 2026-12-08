import { LitElement, css, html, nothing, type ReactiveController, type ReactiveControllerHost } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { styleMap } from 'lit/directives/style-map.js';
import { festive as defaultFestive, type Festive } from './state';

/**
 * Balises du décor de Noël. Chacune ne rend rien hors saison ou décor coupé,
 * et se met à jour seule quand on le coupe ou le rallume dans les réglages.
 */

/** Repeint l'hôte quand l'état du décor change. */
class FestiveController implements ReactiveController {
  private subscribed?: Festive;
  constructor(
    private readonly host: ReactiveControllerHost,
    private readonly get: () => Festive,
  ) {
    host.addController(this);
  }
  private onChange = () => this.host.requestUpdate();
  hostConnected(): void {
    this.subscribe();
  }
  hostUpdate(): void {
    if (this.subscribed !== this.get()) this.subscribe();
  }
  hostDisconnected(): void {
    this.subscribed?.removeEventListener('change', this.onChange);
    this.subscribed = undefined;
  }
  private subscribe(): void {
    this.subscribed?.removeEventListener('change', this.onChange);
    this.subscribed = this.get();
    this.subscribed.addEventListener('change', this.onChange);
  }
}

class FestiveElement extends LitElement {
  @property({ attribute: false }) festive: Festive = defaultFestive;
  constructor() {
    super();
    new FestiveController(this, () => this.festive);
  }
}

/** Couleur de la neige posée et de son ombre, en thème clair et sombre. */
const snowColors = css`
  :host {
    --snow: light-dark(#ffffff, #eef3f8);
    --snow-shadow: light-dark(rgb(40 80 120 / 0.45), rgb(0 0 0 / 0.6));
  }
`;

/** Bande de neige posée, à bosses, de 16 px de haut. */
const snowBank = css`
  .bank {
    position: absolute;
    left: 0;
    right: 0;
    height: 16px;
    background:
      linear-gradient(var(--snow), var(--snow)) 0 100% / 100% 6px no-repeat,
      radial-gradient(ellipse 11px 7px at 50% 100%, var(--snow) 98%, transparent) 0 100% / 17px 12px repeat-x,
      radial-gradient(ellipse 18px 10px at 50% 100%, var(--snow) 98%, transparent) 9px 100% / 43px 16px repeat-x;
    filter: drop-shadow(0 -1px 1.5px var(--snow-shadow));
    pointer-events: none;
  }
`;

/** Flocons : position (%), taille, durée, décalage et dérive fixes (rendu stable). */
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

/**
 * Neige qui tombe en continu sur tout l'écran, par-dessus le contenu sans
 * bloquer les touches. Animée en transform seulement ; rien si le système
 * demande de réduire les animations.
 */
@customElement('lardy-festive-snowfall')
export class FestiveSnowfall extends FestiveElement {
  static styles = css`
    .snow {
      position: fixed;
      inset: 0;
      z-index: 5;
      overflow: hidden;
      pointer-events: none;
    }

    span {
      position: absolute;
      top: -24px;
      color: light-dark(#6fb0e8, #ffffff);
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

    @media (prefers-reduced-motion: reduce) {
      .snow {
        display: none;
      }
    }
  `;

  render() {
    if (!this.festive.active) return nothing;
    return html`<div class="snow" aria-hidden="true">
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
  }
}

/**
 * Bonnet posé sur le sommet du logo. À placer juste après le logo, dans un
 * conteneur en position relative : l'hôte ne prend pas de place.
 */
@customElement('lardy-festive-hat')
export class FestiveHat extends FestiveElement {
  static styles = css`
    :host {
      position: absolute;
      top: -8px;
      left: 1px;
      width: 24px;
      height: 20px;
      transform: rotate(-14deg);
      pointer-events: none;
    }

    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  `;

  render() {
    if (!this.festive.active) return nothing;
    return html`<svg viewBox="0 0 22 18" aria-hidden="true">
      <path d="M3 13 C5 5 11 1 17 3 C19 4 20 7 19.5 10 L17 8 C15 7 13 9 13 13 Z" fill="#d42a2a" />
      <rect x="1" y="12" width="14" height="4.5" rx="2.25" fill="#fff" stroke="#d9d9d9" stroke-width="0.6" />
      <circle cx="19.5" cy="11" r="2.4" fill="#fff" stroke="#d9d9d9" stroke-width="0.6" />
    </svg>`;
  }
}

/**
 * Sol enneigé, à placer entre deux blocs : sa neige déborde vers le haut,
 * par-dessus le bloc du dessus (et 5 px sur celui du dessous). Avec
 * l'attribut « tree », un sapin et ses cadeaux, plantés dans la neige, passent
 * derrière le contenu du bloc du dessus (le conteneur doit isoler son
 * empilement : isolation: isolate). Avec « bottom », pour le bas de l'écran :
 * l'hôte réserve 10 px et la neige y repose.
 */
@customElement('lardy-festive-floor')
export class FestiveFloor extends FestiveElement {
  @property({ type: Boolean }) tree = false;
  @property({ type: Boolean }) bottom = false;

  static styles = [
    snowColors,
    snowBank,
    css`
      :host {
        position: relative;
        display: block;
        height: 0;
        pointer-events: none;
      }

      :host([bottom][active]) {
        height: 10px;
      }

      .bank {
        bottom: -5px;
        z-index: 2;
      }

      :host([bottom]) .bank {
        bottom: 0;
      }

      .tree {
        position: absolute;
        right: 6px;
        bottom: -2px;
        z-index: -1;
        width: 120px;
        height: 110px;
      }
    `,
  ];

  protected willUpdate(): void {
    this.toggleAttribute('active', this.festive.active);
  }

  render() {
    if (!this.festive.active) return nothing;
    return html`${this.tree ? tree : nothing}<div class="bank" aria-hidden="true"></div>`;
  }
}

/** Sapin décoré et trois cadeaux à son pied. */
const tree = html`<svg class="tree" viewBox="0 0 120 110" aria-hidden="true">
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

/**
 * Section « Décor de Noël » des réglages, seulement pendant les fêtes. Rendue
 * sans shadow DOM pour reprendre le style des autres sections.
 */
@customElement('lardy-festive-settings')
export class FestiveSettings extends FestiveElement {
  protected createRenderRoot() {
    return this;
  }

  render() {
    if (!this.festive.season) return nothing;
    const options = [
      { value: true, label: 'Activé' },
      { value: false, label: 'Désactivé' },
    ];
    return html`<section>
      <h3 id="festive-label">Décor de Noël</h3>
      <p>Neige, sapin, bonnet sur le logo et flocons quand vous cochez une voie, jusqu’au 6 janvier.</p>
      <div class="segmented" role="radiogroup" aria-labelledby="festive-label">
        ${options.map(
          (o) =>
            html`<button
              role="radio"
              data-festive=${o.value ? 'on' : 'off'}
              aria-checked=${o.value === this.festive.enabled ? 'true' : 'false'}
              @click=${() => this.festive.setEnabled(o.value)}
            >
              ${o.label}
            </button>`,
        )}
      </div>
    </section>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lardy-festive-snowfall': FestiveSnowfall;
    'lardy-festive-hat': FestiveHat;
    'lardy-festive-floor': FestiveFloor;
    'lardy-festive-settings': FestiveSettings;
  }
}
