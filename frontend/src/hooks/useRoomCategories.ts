'use client';

import { useEffect, useState } from 'react';
import { getRoomCategories, type RoomCategory } from '@/lib/api';
import { logger } from '@/lib/logger';

export function useRoomCategories() {
  const [categories, setCategories] = useState<RoomCategory[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    getRoomCategories()
      .then((result) => {
        if (active) setCategories(result);
      })
      .catch((error: unknown) => {
        logger.error('Chargement des typologies de salles impossible', error);
        if (active) setFailed(true);
      });

    return () => {
      active = false;
    };
  }, []);

  return { categories, failed };
}
