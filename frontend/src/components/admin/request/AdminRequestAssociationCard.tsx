import RequestInfoField from '@/components/admin/equipment/request/RequestInfoField';

export interface AdminRequestAssociation {
  nom: string | null;
  contact?: {
    nom: string | null;
    prenom: string | null;
    email: string | null;
    telephone: string | null;
  } | null;
}

export default function AdminRequestAssociationCard({ association }: { association: AdminRequestAssociation }) {
  const contact = association.contact;

  return (
    <section aria-labelledby="request-association-title" className="rounded-card border border-line bg-white p-5 sm:p-6">
      <h2 id="request-association-title" className="text-lg font-black text-ink">Association</h2>
      <dl className="mt-4 grid gap-4 border-t border-line pt-4 sm:grid-cols-2 xl:grid-cols-4">
        <RequestInfoField label="Nom">{association.nom || 'Non renseigné'}</RequestInfoField>
        <RequestInfoField label="Représentant">
          {contact ? `${contact.prenom ?? ''} ${contact.nom ?? ''}`.trim() || 'Non renseigné' : 'Non renseigné'}
        </RequestInfoField>
        <RequestInfoField label="E-mail">{contact?.email || 'Non renseigné'}</RequestInfoField>
        <RequestInfoField label="Téléphone">{contact?.telephone || 'Non renseigné'}</RequestInfoField>
      </dl>
    </section>
  );
}
