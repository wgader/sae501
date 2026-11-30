import { getMediaUrl, type PublicRoom } from '@/lib/api';

/**
 * Éléments DOM de la carte des salles (repère et fiche), construits avec createElement et
 * textContent : aucune donnée n’est jamais interprétée comme du HTML.
 */

export const TYPOLOGIE_LABELS: Record<string, string> = {
  gymnase: 'Gymnase',
  salle_polyvalente: 'Salle polyvalente',
  salle_reunion: 'Salle de réunion',
};

/** Couleur du repère selon la typologie (tokens du thème), choisie parmi des valeurs fixes. */
function pinTone(typologie: PublicRoom['typologie']): string {
  switch (typologie) {
    case 'gymnase':
      return 'bg-primary';
    case 'salle_reunion':
      return 'bg-danger';
    default:
      return 'bg-brand-dot';
  }
}

const SVG_NS = 'http://www.w3.org/2000/svg';
/** Icône de bâtiment : tracés fixes, sans donnée variable. */
const BUILDING_PATHS = ['M3 21h18', 'M5 21V7l7-4 7 4v14', 'M9 10h1', 'M14 10h1', 'M9 14h1', 'M14 14h1'];

/** Applique classes et texte à un élément créé avec une balise fixe. */
function styled<T extends HTMLElement>(node: T, className: string, text?: string): T {
  node.classList.add(...className.split(' ').filter(Boolean));
  if (text !== undefined) node.textContent = text;
  return node;
}

function buildingIcon(className: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', className);
  for (const d of BUILDING_PATHS) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  }
  return svg;
}

/** Repère d’une salle : son nom au-dessus d’une pastille colorée. */
export function createPinElement(room: PublicRoom, isSelected: boolean): HTMLElement {
  const root = styled(document.createElement('div'), 'pointer-events-auto flex -translate-x-1/2 -translate-y-full flex-col items-center');
  root.appendChild(styled(document.createElement('span'),
    `mb-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-caption font-extrabold shadow-xs ${isSelected ? 'bg-primary text-white' : 'bg-white text-ink'}`,
    room.nom,
  ));
  const tone = pinTone(room.typologie);
  const dot = styled(document.createElement('div'),
    `grid size-9 place-items-center rounded-pill border-2 border-white text-white shadow-card transition-transform ${tone} ${isSelected ? 'scale-110 ring-4 ring-primary/35' : ''}`,
  );
  dot.appendChild(buildingIcon('size-4'));
  root.appendChild(dot);
  return root;
}

/** Fiche d’une salle dans la bulle de la carte ; le bouton porte l’identifiant de la salle. */
export function createPopupElement(room: PublicRoom): HTMLElement {
  const root = styled(document.createElement('div'), 'w-68 bg-white p-3.5 text-ink');
  const row = styled(document.createElement('div'), 'flex items-start gap-3');

  const mediaUrl = getMediaUrl(room.imageUrl);
  if (mediaUrl) {
    const image = styled(document.createElement('img'), 'size-16 shrink-0 rounded-soft bg-paper object-cover');
    image.src = mediaUrl;
    image.alt = room.nom;
    row.appendChild(image);
  } else {
    const placeholder = styled(document.createElement('div'), 'grid size-16 shrink-0 place-items-center rounded-soft bg-paper text-muted');
    placeholder.appendChild(buildingIcon('size-6'));
    row.appendChild(placeholder);
  }

  const text = styled(document.createElement('div'), 'min-w-0 flex-1');
  text.appendChild(styled(document.createElement('p'), 'truncate text-sm font-black', room.nom));
  const typology = room.typologie ? TYPOLOGIE_LABELS[room.typologie] ?? 'Salle' : 'Salle';
  text.appendChild(styled(document.createElement('p'), 'mt-0.5 text-xs font-semibold text-muted', `Capacité : ${room.capaciteMax} pers. · ${typology}`));
  text.appendChild(styled(document.createElement('span'),
    'mt-2 inline-block rounded-md bg-primary-soft px-2.5 py-1 text-caption font-extrabold text-primary',
    room.accesPmr ? 'Accès PMR · Disponible' : 'Disponible à la réservation',
  ));
  row.appendChild(text);
  root.appendChild(row);

  const button = styled(document.createElement('button'), 'mt-3 w-full cursor-pointer rounded-control bg-primary px-3.5 py-2.5 text-xs font-extrabold text-white hover:bg-primary-hover', 'Voir la fiche');
  button.type = 'button';
  button.dataset.openRoomId = String(room.id);
  root.appendChild(button);

  return root;
}
