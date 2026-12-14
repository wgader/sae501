'use client';

import { MotionConfig } from 'motion/react';
import { useSessionKind } from '@/hooks/useSessionKind';
import { signOut } from '@/lib/api/auth';
import LandingHeader from './LandingHeader';

/** En-tête de l'accueil réutilisé sur les pages publiques, avec l'état de connexion courant. */
export default function PublicHeader() {
  const sessionKind = useSessionKind();

  return (
    <MotionConfig reducedMotion="user">
      <LandingHeader isConnected={sessionKind === 'association'} onLogout={() => void signOut()} />
    </MotionConfig>
  );
}
