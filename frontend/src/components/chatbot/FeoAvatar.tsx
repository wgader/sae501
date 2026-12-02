import { cn } from '@/lib/utils';

/** Arrondi identique côté serveur et navigateur (cos et sin peuvent différer au dernier chiffre). */
const round = (value: number) => Math.round(value * 100) / 100;

/** Positions des mèches de la crinière, autour du visage. */
const MANE_TUFTS = Array.from({ length: 12 }, (_, index) => {
  const angle = (index / 12) * Math.PI * 2;
  return { key: index, cx: round(32 + Math.cos(angle) * 21), cy: round(33 + Math.sin(angle) * 21) };
});

type FeoAvatarProps = {
  className?: string;
};

/** Féo, le lion mascotte de l'assistant. Décoratif : son nom est toujours écrit à côté. */
export default function FeoAvatar({ className }: FeoAvatarProps) {
  return (
    <svg viewBox="0 0 64 64" className={cn('h-10 w-10', className)} aria-hidden="true" focusable="false">
      <g className="fill-feo-mane">
        <circle cx="32" cy="33" r="22" />
        {MANE_TUFTS.map((tuft) => (
          <circle key={tuft.key} cx={tuft.cx} cy={tuft.cy} r="8" />
        ))}
      </g>
      <g className="fill-feo-face">
        <circle cx="20.5" cy="21" r="5" />
        <circle cx="43.5" cy="21" r="5" />
        <circle cx="32" cy="35" r="16" />
      </g>
      <circle cx="20.5" cy="21" r="2.4" className="fill-feo-mane" />
      <circle cx="43.5" cy="21" r="2.4" className="fill-feo-mane" />
      <circle cx="22.5" cy="40" r="3" className="fill-module-grants" />
      <circle cx="41.5" cy="40" r="3" className="fill-module-grants" />
      <ellipse cx="32" cy="42" rx="7.5" ry="5.5" className="fill-feo-muzzle" />
      <g className="fill-ink">
        <circle cx="26" cy="33" r="2.3" />
        <circle cx="38" cy="33" r="2.3" />
        <path d="M28.8 38.2h6.4a.6.6 0 0 1 .45 1l-3.2 3.1a.6.6 0 0 1-.9 0l-3.2-3.1a.6.6 0 0 1 .45-1Z" />
      </g>
      <circle cx="26.8" cy="32.2" r=".8" className="fill-white" />
      <circle cx="38.8" cy="32.2" r=".8" className="fill-white" />
      <path
        d="M32 42.4v1.4m0 0c-.9 1.4-2.6 1.8-3.8 1m3.8-1c.9 1.4 2.6 1.8 3.8 1"
        className="fill-none stroke-ink"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}
