import { readSavedLanguage, translateApiError } from './i18n';
import { io, type Socket } from 'socket.io-client';

export type UserRole = 'SUPER_ADMIN' | 'ORGANIZER';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export type EventStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'REGISTRATION_OPEN'
  | 'REGISTRATION_CLOSED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export interface BingoEvent {
  id: string;
  organizerId: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  eventDate: string | null;
  location: string | null;
  status: EventStatus;
  createdAt: string;
  updatedAt: string;
}

export interface EventInput {
  name: string;
  description: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  eventDate: string | null;
  location: string | null;
  status: EventStatus;
}

export type GameStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'REGISTRATION_OPEN'
  | 'REGISTRATION_CLOSED'
  | 'IN_PROGRESS'
  | 'PAUSED'
  | 'COMPLETED';

export type RoundStatus = 'WAITING' | 'ACTIVE' | 'PAUSED' | 'COMPLETED';

export interface GameInput {
  name: string;
  maxPlayers: number;
  totalRounds: number;
  gridSize: 3 | 4 | 5;
  numberMin: number;
  numberMax: number;
  freeCenter: boolean;
  allowMultipleWinners: boolean;
  allowMultiplePatterns: boolean;
  cardMode: 'FIXED_PER_GAME' | 'REGENERATE_EACH_ROUND';
  drawingMode: 'MANUAL' | 'AUTOMATIC';
  drawIntervalSeconds: number;
  soundEnabled: boolean;
  animationMode: 'STANDARD' | 'CINEMATIC' | 'REDUCED';
  theme: 'PURPLE_ROYAL' | 'GOLD_CELEBRATION' | 'WEDDING_LUXURY' | 'NEON_PARTY' | 'CORPORATE_PREMIUM';
}

export interface BingoPattern {
  id: string;
  name: string;
  description: string | null;
  gridSize: number;
  patternType: string;
  cellsJson: number[][] | number[];
  isSystem: boolean;
}

export interface GameRound {
  id: string;
  roundNumber: number;
  status: RoundStatus;
  drawCount: number;
  startedAt: string | null;
  endedAt: string | null;
  patterns: BingoPattern[];
}

export interface BingoGame {
  id: string;
  eventId: string;
  name: string;
  publicToken: string;
  maxPlayers: number;
  playerCount: number;
  totalRounds: number;
  gridSize: number;
  numberMin: number;
  numberMax: number;
  freeCenter: boolean;
  allowMultipleWinners: boolean;
  allowMultiplePatterns: boolean;
  cardMode: GameInput['cardMode'];
  drawingMode: GameInput['drawingMode'];
  drawIntervalSeconds: number;
  soundEnabled: boolean;
  animationMode: GameInput['animationMode'];
  theme: GameInput['theme'];
  status: GameStatus;
  event?: { id: string; name: string; logoUrl: string | null; coverUrl: string | null; location: string | null };
  rounds: GameRound[];
  _count?: { players: number };
}

export interface PublicGameState extends Omit<BingoGame, 'publicToken' | 'eventId' | 'rounds' | 'event'> {
  event: { name: string; logoUrl: string | null; coverUrl: string | null; location?: string | null; eventDate?: string | null };
  rounds: Array<GameRound & {
    patterns: Array<{ id: string; name: string; cells: number[][] | number[] }>;
    drawnNumbers: Array<{ number: number; sequence: number; drawnAt: string }>;
    winners: Array<{
      id: string;
      player: { id: string; displayName: string };
      card: { cardNumber: number; numbersJson: Array<number | null> };
      pattern: { name: string; cellsJson: number[][] | number[] };
      winningCells: number[];
      drawSequence: number;
      verifiedAt: string;
    }>;
  }>;
}

export interface PlayerGameState {
  player: { id: string; displayName: string; status: string; joinedAt: string };
  game: PublicGameState;
  activeRoundId: string | null;
  card: null | {
    id: string;
    cardNumber: number;
    gridSize: number;
    numbersJson: Array<number | null>;
    marks: Array<{ cellIndex: number; number: number }>;
  };
}

export interface GamePlayer {
  id: string;
  displayName: string;
  status: string;
  joinedAt: string;
  lastSeenAt: string;
  cards: Array<{ id: string; cardNumber: number; roundId: string }>;
  winners: Array<{ id: string; roundId: string; verifiedAt: string }>;
}

export interface GameWinner {
  id: string;
  player: { id: string; displayName: string };
  card: { cardNumber: number; numbersJson: Array<number | null> };
  pattern: { name: string; cellsJson: number[][] | number[] };
  round: { id: string; roundNumber: number; drawCount: number };
  winningCellsJson: number[];
  drawSequence: number;
  verifiedAt: string;
}

interface ApiResponse<T> {
  data: T;
}

interface AuthPayload {
  accessToken: string;
  sessionId: string;
  user: User;
}

interface ApiErrorBody {
  error?: { code?: string; message?: string };
}

const API_URL = process.env.NEXT_PUBLIC_API_URL;
let accessToken: string | null = null;
let refreshPromise: Promise<AuthPayload> | null = null;

async function request<T>(
  path: string,
  options: RequestInit = {},
  retry = true,
  requestToken: string | null = accessToken,
): Promise<T> {
  if (!API_URL) {
    throw new Error('NEXT_PUBLIC_API_URL is not configured.');
  }

  const headers = new Headers(options.headers);
  if (options.body) headers.set('Content-Type', 'application/json');
  if (requestToken) headers.set('Authorization', `Bearer ${requestToken}`);

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers,
  });

  if (response.status === 401 && retry && path !== '/auth/login' && path !== '/auth/refresh') {
    const refreshed = await refreshAuthSession();
    return request<T>(path, options, false, refreshed.accessToken);
  }

  if (!response.ok) {
    const result = await response.json().catch(() => null) as ApiErrorBody | null;
    throw new Error(translateApiError(result?.error?.code, readSavedLanguage()));
  }

  if (response.status === 204) return null as T;
  return response.json() as Promise<T>;
}

function refreshAuthSession(): Promise<AuthPayload> {
  if (refreshPromise) return refreshPromise;

  const sessionId = window.sessionStorage.getItem('sessionId');
  if (!sessionId) {
    return Promise.reject(new Error(translateApiError('UNAUTHENTICATED', readSavedLanguage())));
  }

  refreshPromise = request<ApiResponse<AuthPayload>>('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ sessionId }),
  }, false, null)
    .then(({ data }) => {
      accessToken = data.accessToken;
      window.sessionStorage.setItem('sessionId', data.sessionId);
      return data;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

export async function login(email: string, password: string): Promise<User> {
  const result = await request<ApiResponse<AuthPayload>>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }, false);
  accessToken = result.data.accessToken;
  window.sessionStorage.setItem('sessionId', result.data.sessionId);
  return result.data.user;
}

export async function restoreSession(): Promise<User | null> {
  if (!window.sessionStorage.getItem('sessionId')) return null;
  const result = await refreshAuthSession();
  return result.user;
}

export async function logout(): Promise<void> {
  try {
    await request<void>('/auth/logout', { method: 'POST' });
  } finally {
    accessToken = null;
    window.sessionStorage.removeItem('sessionId');
  }
}

export async function getCurrentUser(): Promise<User> {
  const result = await request<ApiResponse<User>>('/auth/me');
  return result.data;
}

export async function listEvents(): Promise<ApiResponse<BingoEvent[]>> {
  return request<ApiResponse<BingoEvent[]>>('/events?page=1&pageSize=100');
}

export async function getEvent(eventId: string) {
  return request<ApiResponse<BingoEvent>>(`/events/${encodeURIComponent(eventId)}`);
}

export async function saveEvent(eventId: string | undefined, event: EventInput): Promise<ApiResponse<BingoEvent>> {
  return request<ApiResponse<BingoEvent>>(eventId ? `/events/${encodeURIComponent(eventId)}` : '/events', {
    method: eventId ? 'PUT' : 'POST',
    body: JSON.stringify(event),
  });
}

export async function deleteEvent(eventId: string): Promise<void> {
  return request<void>(`/events/${encodeURIComponent(eventId)}`, { method: 'DELETE' });
}

export function getAccessToken() {
  return accessToken;
}

function playerToken(gameId: string) {
  return window.sessionStorage.getItem(`bingo-live-player-${gameId}`);
}

export function savePlayerSession(gameId: string, playerId: string, token: string) {
  window.sessionStorage.setItem(`bingo-live-player-${gameId}`, token);
  window.sessionStorage.setItem(`bingo-live-player-id-${gameId}`, playerId);
}

export function clearPlayerSession(gameId: string) {
  window.sessionStorage.removeItem(`bingo-live-player-${gameId}`);
  window.sessionStorage.removeItem(`bingo-live-player-id-${gameId}`);
}

export async function getAdminOverview() {
  return request<ApiResponse<{
    totalEvents: number;
    activeGames: number;
    completedEvents: number;
    players: number;
    winners: number;
    recentActivity: Array<{ id: string; action: string; metadataJson: unknown; createdAt: string; event: { name: string } | null }>;
  }>>('/admin/overview');
}

export async function listGames(eventId: string) {
  return request<ApiResponse<BingoGame[]>>(`/events/${encodeURIComponent(eventId)}/games`);
}

export async function createGame(eventId: string, input: GameInput) {
  return request<ApiResponse<BingoGame>>(`/events/${encodeURIComponent(eventId)}/games`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function getGame(gameId: string) {
  return request<ApiResponse<BingoGame>>(`/games/${encodeURIComponent(gameId)}`);
}

export async function updateGame(gameId: string, input: Partial<GameInput>) {
  return request<ApiResponse<BingoGame>>(`/games/${encodeURIComponent(gameId)}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function publishGame(gameId: string) {
  return request<ApiResponse<BingoGame>>(`/games/${encodeURIComponent(gameId)}/publish`, { method: 'POST' });
}

export async function closeGameRegistration(gameId: string) {
  return request<ApiResponse<BingoGame>>(`/games/${encodeURIComponent(gameId)}/close-registration`, { method: 'POST' });
}

export async function regenerateJoinToken(gameId: string) {
  return request<ApiResponse<{ publicToken: string }>>(`/games/${encodeURIComponent(gameId)}/regenerate-token`, { method: 'POST' });
}

export async function listGameRounds(gameId: string) {
  return request<ApiResponse<GameRound[]>>(`/games/${encodeURIComponent(gameId)}/rounds`);
}

export async function addGameRound(gameId: string) {
  return request<ApiResponse<GameRound>>(`/games/${encodeURIComponent(gameId)}/rounds`, { method: 'POST' });
}

export async function setRoundPatterns(roundId: string, patternIds: string[]) {
  return request<ApiResponse<GameRound>>(`/rounds/${encodeURIComponent(roundId)}/patterns`, {
    method: 'PUT',
    body: JSON.stringify({ patternIds }),
  });
}

export async function gameRoundAction(roundId: string, action: 'start' | 'pause' | 'resume' | 'draw' | 'end' | 'reset') {
  const body = action === 'reset' ? JSON.stringify({ confirm: true }) : undefined;
  return request<ApiResponse<unknown>>(`/rounds/${encodeURIComponent(roundId)}/${action}`, {
    method: 'POST',
    ...(body ? { body } : {}),
  });
}

export async function listGamePatterns(gameId: string) {
  return request<ApiResponse<BingoPattern[]>>(`/games/${encodeURIComponent(gameId)}/patterns`);
}

export async function createGamePattern(gameId: string, input: { name: string; description: string | null; cells: number[] }) {
  return request<ApiResponse<BingoPattern>>(`/games/${encodeURIComponent(gameId)}/patterns`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function validateGamePattern(gameId: string, cells: number[]) {
  return request<ApiResponse<{ valid: boolean; gridSize: number; cells: number[] }>>(`/games/${encodeURIComponent(gameId)}/patterns/validate`, {
    method: 'POST',
    body: JSON.stringify({ cells }),
  });
}

export async function updateGamePattern(patternId: string, input: { name?: string; description?: string | null; cells?: number[] }) {
  return request<ApiResponse<BingoPattern>>(`/patterns/${encodeURIComponent(patternId)}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function deleteGamePattern(patternId: string) {
  return request<void>(`/patterns/${encodeURIComponent(patternId)}`, { method: 'DELETE' });
}

export async function listGamePlayers(gameId: string, search = '') {
  const query = search ? `?search=${encodeURIComponent(search)}` : '';
  return request<ApiResponse<GamePlayer[]>>(`/games/${encodeURIComponent(gameId)}/players${query}`);
}

export async function removeGamePlayer(playerId: string) {
  return request<ApiResponse<GamePlayer>>(`/players/${encodeURIComponent(playerId)}`, { method: 'DELETE' });
}

export async function listGameWinners(gameId: string) {
  return request<ApiResponse<GameWinner[]>>(`/games/${encodeURIComponent(gameId)}/winners`);
}

export async function downloadGameWinners(gameId: string) {
  if (!API_URL) throw new Error('NEXT_PUBLIC_API_URL is not configured.');
  const response = await fetch(`${API_URL}/games/${encodeURIComponent(gameId)}/export`, {
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    credentials: 'include',
  });
  if (!response.ok) {
    const result = await response.json().catch(() => null) as ApiErrorBody | null;
    throw new Error(translateApiError(result?.error?.code, readSavedLanguage()));
  }
  return response.blob();
}

export async function getPlatformSettings() {
  return request<ApiResponse<{
    defaultMaxPlayers: number;
    defaultRounds: number;
    defaultGridSize: 3 | 4 | 5;
    defaultNumberMin: number;
    defaultNumberMax: number;
  }>>('/admin/settings');
}

export async function savePlatformSettings(input: {
  defaultMaxPlayers: number;
  defaultRounds: number;
  defaultGridSize: 3 | 4 | 5;
  defaultNumberMin: number;
  defaultNumberMax: number;
}) {
  return request<ApiResponse<typeof input>>('/admin/settings', { method: 'PUT', body: JSON.stringify(input) });
}

export async function listOrganizers() {
  return request<ApiResponse<Array<{ id: string; name: string; email: string; status: string; createdAt: string; _count: { events: number } }>>>('/admin/organizers');
}

export async function createOrganizer(input: { name: string; email: string; password: string }) {
  return request<ApiResponse<User>>('/admin/organizers', { method: 'POST', body: JSON.stringify(input) });
}

export async function setOrganizerStatus(userId: string, status: 'ACTIVE' | 'DISABLED') {
  return request<ApiResponse<User>>(`/admin/organizers/${encodeURIComponent(userId)}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  });
}

export async function getJoinInfo(token: string) {
  return request<ApiResponse<{
    id: string;
    name: string;
    status: GameStatus;
    maxPlayers: number;
    playerCount: number;
    remainingSeats: number;
    gridSize: number;
    event: { name: string; description: string | null; logoUrl: string | null; coverUrl: string | null; location: string | null; eventDate: string | null };
  }>>(`/join/${encodeURIComponent(token)}`);
}

export async function joinGame(token: string, displayName: string) {
  return request<ApiResponse<{
    player: { id: string; gameId: string; displayName: string };
    playerToken: string;
    cards: Array<{ id: string; roundId: string; cardNumber: number; gridSize: number; numbers: Array<number | null> }>;
  }>>(`/join/${encodeURIComponent(token)}`, {
    method: 'POST',
    body: JSON.stringify({ displayName }),
  }, false, null);
}

export async function getPublicGameState(gameId: string) {
  return request<ApiResponse<PublicGameState>>(`/games/${encodeURIComponent(gameId)}/state`, {}, false, null);
}

export async function getPublicGameResults(gameId: string) {
  return request<ApiResponse<{
    event: { name: string; logoUrl: string | null; coverUrl: string | null };
    game: { id: string; name: string; status: GameStatus; playerCount: number };
    rounds: Array<{ roundNumber: number; drawCount: number; status: RoundStatus; winners: PublicGameState['rounds'][number]['winners'] }>;
  }>>(`/games/${encodeURIComponent(gameId)}/results`, {}, false, null);
}

export async function getPlayerGameState(gameId: string) {
  const token = playerToken(gameId);
  if (!token) throw new Error('PLAYER_SESSION_REQUIRED');
  return request<ApiResponse<PlayerGameState>>('/player/session', {}, false, token);
}

export async function claimPlayerBingo(gameId: string, playerId: string, roundId: string) {
  const token = playerToken(gameId);
  if (!token) throw new Error('PLAYER_SESSION_REQUIRED');
  return request<ApiResponse<GameWinner>>(`/players/${encodeURIComponent(playerId)}/claim-bingo`, {
    method: 'POST',
    body: JSON.stringify({ roundId }),
  }, false, token);
}

export function connectGameSocket(
  gameId: string,
  role: 'admin' | 'player' | 'display',
  credentials: { playerToken?: string } = {},
): Socket {
  const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL
    || API_URL?.replace(/\/api\/v1\/?$/, '');
  if (!socketUrl) throw new Error('NEXT_PUBLIC_SOCKET_URL or NEXT_PUBLIC_API_URL is required.');
  return io(socketUrl, {
    auth: {
      gameId,
      role,
      ...(role === 'admin' ? { accessToken } : {}),
      ...(role === 'player' ? { playerToken: credentials.playerToken } : {}),
    },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelayMax: 5000,
  });
}
