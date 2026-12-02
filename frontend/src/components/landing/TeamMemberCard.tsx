'use client';

import { useState } from 'react';
import Image from 'next/image';
import { cva } from 'class-variance-authority';
import type { TeamMember } from './landingContent';

/** Fond du portrait (et des initiales) aux couleurs des modules. */
const portraitVariants = cva('relative grid aspect-square w-full place-items-center overflow-hidden rounded-card', {
  variants: {
    tone: {
      grants: 'bg-module-grants text-ink',
      rooms: 'bg-module-rooms text-ink',
      equipment: 'bg-module-equipment text-white',
      events: 'bg-module-events text-ink',
    },
  },
});

const initialsOf = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase();

/** Un membre de l'équipe : portrait (ou initiales tant qu'il manque), nom et rôles. */
export default function TeamMemberCard({ member }: { member: TeamMember }) {
  const [hasPhoto, setHasPhoto] = useState(true);

  return (
    <article className="text-center">
      <div className={portraitVariants({ tone: member.tone })}>
        {hasPhoto ? (
          <Image
            src={member.photo}
            alt={`Portrait de ${member.name}`}
            fill
            unoptimized
            sizes="(min-width: 1024px) 18rem, (min-width: 640px) 45vw, 90vw"
            className="object-cover"
            onError={() => setHasPhoto(false)}
          />
        ) : (
          <span className="text-5xl font-black tracking-heading" aria-hidden="true">
            {initialsOf(member.name)}
          </span>
        )}
      </div>
      <h3 className="mt-5 text-xl font-black text-ink">{member.name}</h3>
      <ul className="mt-2 flex flex-wrap justify-center gap-2" aria-label={`Rôles de ${member.name}`}>
        {member.roles.map((role) => (
          <li key={role} className="rounded-pill bg-paper px-3 py-1 text-xs font-bold text-muted">
            {role}
          </li>
        ))}
      </ul>
    </article>
  );
}
