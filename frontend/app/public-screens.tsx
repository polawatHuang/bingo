'use client';

import { useCallback, useState, useSyncExternalStore, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from './toast-provider';
import {
  claimPlayerBingo,
  joinGame,
  savePlayerSession,
  type PlayerGameState,
} from '../lib/api';
import {
  readSavedLanguage,
  readSavedTheme,
  subscribeToPreferenceChanges,
} from '../lib/i18n';
import {
  getServerLanguage,
  getServerTheme,
  JoinScreen,
  PlayerRoom,
  ProjectorScreen,
} from './admin/AdminWorkspace';

export function JoinClient({ token }: { token: string }) {
  const router = useRouter();
  const toast = useToast();
  const language = useSyncExternalStore(subscribeToPreferenceChanges, readSavedLanguage, getServerLanguage);
  const theme = useSyncExternalStore(subscribeToPreferenceChanges, readSavedTheme, getServerTheme);
  const [busy, setBusy] = useState(false);

  const handleSubmit = useCallback(async (event: FormEvent<HTMLFormElement>, joinToken: string) => {
    event.preventDefault();
    setBusy(true);
    try {
      const form = new FormData(event.currentTarget);
      const result = await joinGame(joinToken, String(form.get('displayName') ?? '').trim());
      savePlayerSession(result.data.player.gameId, result.data.player.id, result.data.playerToken);
      router.push(`/player/${result.data.player.gameId}`);
    } catch (joinError) {
      toast.error(joinError instanceof Error ? joinError.message : 'Could not join this game.');
    } finally {
      setBusy(false);
    }
  }, [router, toast]);

  const handleLoadError = useCallback((message: string) => toast.error(message), [toast]);

  return (
    <JoinScreen
      token={token}
      language={language}
      theme={theme}
      onSubmit={handleSubmit}
      onLoadError={handleLoadError}
      busy={busy}
    />
  );
}

export function PlayerClient({ gameId, showCard = false }: { gameId: string; showCard?: boolean }) {
  const toast = useToast();
  const language = useSyncExternalStore(subscribeToPreferenceChanges, readSavedLanguage, getServerLanguage);
  const theme = useSyncExternalStore(subscribeToPreferenceChanges, readSavedTheme, getServerTheme);
  const reportError = useCallback((message: string) => toast.error(message), [toast]);
  const reportSuccess = useCallback((message: string) => toast.success(message), [toast]);

  async function handleClaim(state: PlayerGameState) {
    if (!state.activeRoundId) return;
    try {
      await claimPlayerBingo(state.game.id, state.player.id, state.activeRoundId);
      reportSuccess(language === 'th' ? 'ตรวจสอบบิงโกแล้ว' : 'Your Bingo claim was verified.');
    } catch (claimError) {
      reportError(claimError instanceof Error ? claimError.message : 'Could not verify your Bingo claim.');
    }
  }

  return (
    <PlayerRoom
      gameId={gameId}
      showCard={showCard}
      language={language}
      theme={theme}
      onError={reportError}
      onNotice={reportSuccess}
      onClaim={handleClaim}
    />
  );
}

export function ProjectorClient({ gameId, winnersOnly = false }: { gameId: string; winnersOnly?: boolean }) {
  const language = useSyncExternalStore(subscribeToPreferenceChanges, readSavedLanguage, getServerLanguage);
  const theme = useSyncExternalStore(subscribeToPreferenceChanges, readSavedTheme, getServerTheme);
  return <ProjectorScreen gameId={gameId} winnersOnly={winnersOnly} language={language} theme={theme} />;
}
