'use client';

import { useState } from 'react';
import AssociationIdentityCard from '@/components/admin/association/detail/AssociationIdentityCard';
import AssociationRepresentativeCard from '@/components/admin/association/detail/AssociationRepresentativeCard';
import AssociationModulesCard from '@/components/admin/association/detail/AssociationModulesCard';
import AssociationEditDialog from '@/components/admin/association/detail/AssociationEditDialog';
import AssociationAccountActions from '@/components/admin/association/detail/AssociationAccountActions';
import { useAssociationContext } from './AssociationContext';

export default function AssociationInformationsPage() {
  const { association, handleToggleModule, handleSuspend, handleDelete, replaceAssociation, setFeedback } = useAssociationContext();
  const [editing, setEditing] = useState(false);

  if (!association) return null;

  return (
    <section className="space-y-8" aria-label="Informations générales de l'association">
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-6 lg:col-span-7">
          <AssociationIdentityCard association={association} onEdit={() => setEditing(true)} />
          <AssociationRepresentativeCard contact={association.contact} onEdit={association.contact ? () => setEditing(true) : undefined} />
        </section>

        <section className="space-y-6 lg:col-span-5">
          <AssociationModulesCard
            permissions={association.permissions || []}
            onToggleModule={handleToggleModule}
          />
        </section>
      </section>

      <AssociationAccountActions
        nom={association.nom}
        statut={association.statut}
        onSuspend={handleSuspend}
        onDelete={handleDelete}
      />

      {/* Remonté à chaque ouverture : le formulaire repart des valeurs à jour. */}
      {editing && (
        <AssociationEditDialog
          association={association}
          open
          onClose={() => setEditing(false)}
          onPhotoChange={replaceAssociation}
          onSaved={(updated) => {
            replaceAssociation(updated);
            setEditing(false);
            setFeedback('Les informations de l’association ont été mises à jour.');
          }}
        />
      )}
    </section>
  );
}
