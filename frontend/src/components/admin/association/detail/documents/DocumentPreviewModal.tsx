'use client';

import Dialog from '@/components/ui/Dialog';
import Image from 'next/image';
import type { AssociationDocument } from '@/lib/api';

interface DocumentPreviewModalProps {
  document: AssociationDocument;
  url: string;
  isPdf: boolean;
  onClose: () => void;
}

export default function DocumentPreviewModal({
  document,
  url,
  isPdf,
  onClose,
}: DocumentPreviewModalProps) {
  return (
    <Dialog
      open
      size="lg"
      title={`Aperçu de ${document.typeDocument}`}
      description="Le document est affiché sans être téléchargé."
      onClose={onClose}
    >
      {isPdf ? (
        <iframe
          src={url}
          title={`Aperçu de ${document.typeDocument}`}
          className="h-96 w-full rounded-control border border-line"
        />
      ) : (
        <div className="relative min-h-96 rounded-control border border-line bg-paper p-4">
          <Image
            src={url}
            alt={`Aperçu de ${document.typeDocument}`}
            fill
            sizes="(max-width: 768px) 100vw, 768px"
            unoptimized
            className="object-contain"
          />
        </div>
      )}
    </Dialog>
  );
}
