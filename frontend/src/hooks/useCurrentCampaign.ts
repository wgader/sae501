'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getCurrentCampaign } from '@/lib/api/campaigns';
import type { CampaignCurrentResponse } from '@/lib/api/types';
import { logger } from '@/lib/logger';

/** État de la campagne annuelle des salles (ouverte, à venir, clôturée), côté association. */
export function useCurrentCampaign(): CampaignCurrentResponse | null {
  const pathname = usePathname();
  const [state, setState] = useState<CampaignCurrentResponse | null>(null);

  useEffect(() => {
    let active = true;
    const loadCampaign = () => {
      getCurrentCampaign()
        .then((current) => {
          if (active) setState(current);
        })
        .catch((err: unknown) => {
          logger.error('Chargement de la campagne impossible', err);
          if (active) setState({ active: false, campaign: null });
        });
    };

    loadCampaign();
    window.addEventListener('focus', loadCampaign);

    return () => {
      active = false;
      window.removeEventListener('focus', loadCampaign);
    };
  }, [pathname]);

  return state;
}
