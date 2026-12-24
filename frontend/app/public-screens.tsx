'use client';

import { useCallback, useState, useSyncExternalStore, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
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
  const language = useSyncExternalStore(subscribeToPreferenceChanges, readSavedLanguage, getServerLanguage);
  const theme = useSyncExternalStore(subscribeToPreferenceChanges, readSavedTheme, getServerTheme);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = useCallback(async (event: FormEvent<HTMLFormElement>, joinToken: string) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const form = new FormData(event.currentTarget);
      const result = await joinGame(joinToken, String(form.get('displayName') ?? '').trim());
      savePlayerSession(result.data.player.gameId, result.data.player.id, result.data.playerToken);
      router.push(`/player/${result.data.player.gameId}`);
    } catch (joinError) {
      setError(joinError instanceof Error ? joinError.message : 'Could not join this game.');
    } finally {
      setBusy(false);
    }
  }, [router]);

  const handleLoadError = useCallback((message: string) => setError(message), []);

  return (
    <JoinScreen
      token={token}
      language={language}
      theme={theme}
      onSubmit={handleSubmit}
      onLoadError={handleLoadError}
      busy={busy}
      error={error}
    />
  );
}

export function PlayerClient({ gameId, showCard = false }: { gameId: string; showCard?: boolean }) {
  const language = useSyncExternalStore(subscribeToPreferenceChanges, readSavedLanguage, getServerLanguage);
  const theme = useSyncExternalStore(subscribeToPreferenceChanges, readSavedTheme, getServerTheme);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handleClaim(state: PlayerGameState) {
    if (!state.activeRoundId) return;
    try {
      await claimPlayerBingo(state.game.id, state.player.id, state.activeRoundId);
      setNotice(language === 'th' ? 'ตรวจสอบบิงโกแล้ว' : 'Your Bingo claim was verified.');
    } catch (claimError) {
      setError(claimError instanceof Error ? claimError.message : 'Could not verify your Bingo claim.');
    }
  }

  return (
    <PlayerRoom
      gameId={gameId}
      showCard={showCard}
      language={language}
      theme={theme}
      error={error}
      notice={notice}
      setError={setError}
      setNotice={setNotice}
      onClaim={handleClaim}
    />
  );
}

export function ProjectorClient({ gameId, winnersOnly = false }: { gameId: string; winnersOnly?: boolean }) {
  const language = useSyncExternalStore(subscribeToPreferenceChanges, readSavedLanguage, getServerLanguage);
  const theme = useSyncExternalStore(subscribeToPreferenceChanges, readSavedTheme, getServerTheme);
  return <ProjectorScreen gameId={gameId} winnersOnly={winnersOnly} language={language} theme={theme} />;
}
