/**
 * Décor de Noël (1er décembre – 6 janvier), isolé dans ce dossier. Le reste de
 * l'application n'y touche que par :
 * - main.ts : import de ce module et startFestive(progressStore) ;
 * - lardy-app.ts : les balises <lardy-festive-hat> (logo) et
 *   <lardy-festive-floor tree> (sous le contenu, au-dessus de la barre du bas) ;
 * - settings-sheet.ts : la balise <lardy-festive-settings>.
 * Supprimer ce dossier et ces lignes retire le décor.
 */
import type { ProgressStore } from '../lib/progress-store';
import { watchClimbs } from './burst';
import './components';

export { festive } from './state';

/** Gerbe de flocons quand une voie devient faite. */
export function startFestive(store: ProgressStore): () => void {
  return watchClimbs(store);
}
