import type { LandingStudentGroup } from './landingContent';

const initialsOf = (name: string) =>
  name
    .split(/[\s-]+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

/** Une promotion de contributeurs : chaque nom avec ses initiales, ou « à venir » si la liste est vide. */
export default function ContributorGroup({ group, headingId }: { group: LandingStudentGroup; headingId: string }) {
  return (
    <section aria-labelledby={headingId} className="rounded-card bg-white p-6 shadow-card sm:p-8">
      <h4 id={headingId} className="text-body-lg font-black text-ink">
        {group.title}
      </h4>

      {group.names.length > 0 ? (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {group.names.map((name) => (
            <li key={name} className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-pill bg-primary-soft text-caption font-black text-primary"
              >
                {initialsOf(name)}
              </span>
              <span className="text-body font-bold text-ink">{name}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 rounded-soft border border-dashed border-line px-4 py-5 text-center text-body-sm text-muted">
          Les noms des étudiant·es seront ajoutés prochainement.
        </p>
      )}
    </section>
  );
}
