import StatusBadge from '@/components/ui/StatusBadge';
import type { CampaignWishStatus } from '@/lib/api';
import { mapRequestStatus, requestStatusToAssociationStatus, REQUEST_STATUS_LABELS } from '@/lib/requestStatus';

export default function WishStatusBadge({ status }: { status: CampaignWishStatus }) {
  const requestStatus = mapRequestStatus(status);
  return (
    <StatusBadge
      status={requestStatusToAssociationStatus(requestStatus)}
      label={REQUEST_STATUS_LABELS[requestStatus]}
    />
  );
}
