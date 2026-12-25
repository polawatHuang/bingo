"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { CSSProperties, FormEvent, ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import QRCode from 'qrcode';
import {
  addGameRound,
  closeGameRegistration,
  createGame,
  createGamePattern,
  createOrganizer,
  deleteEvent,
  downloadGameWinners,
  gameRoundAction,
  getAdminOverview,
  getEvent,
  getGame,
  getPlatformSettings,
  getPublicGameState,
  getPlayerGameState,
  getAccessToken,
  getJoinInfo,
  listEvents,
  listGamePlayers,
  listGamePatterns,
  listGameRounds,
  listGameWinners,
  listGames,
  listOrganizers,
  login,
  logout,
  publishGame,
  regenerateJoinToken,
  removeGamePlayer,
  restoreSession,
  saveEvent,
  savePlatformSettings,
  setOrganizerStatus,
  setRoundPatterns,
  updateGame,
  validateGamePattern,
} from '../../lib/api';
import {
  type BingoEvent,
  type BingoGame,
  type BingoPattern,
  type EventInput,
  type GameInput,
  type GamePlayer,
  type GameRound,
  type GameWinner,
  type PlayerGameState,
  type PublicGameState,
  type User,
} from '../../lib/api';
import {
  getCopy,
  type Language,
  type Theme,
  readSavedLanguage,
  readSavedTheme,
  saveLanguage,
  saveTheme,
  subscribeToPreferenceChanges,
} from '../../lib/i18n';
import { connectGameSocket } from '../../lib/api';

const labels = {
  th: {
    overview: 'ภาพรวม',
    events: 'อีเวนต์',
    games: 'เกมทั้งหมด',
    players: 'ผู้เล่น',
    rounds: 'จัดการรอบ',
    patterns: 'รูปแบบบิงโก',
    control: 'ควบคุมเกมสด',
    results: 'ผลการแข่งขัน',
    settings: 'ตั้งค่าระบบ',
    organizers: 'ผู้จัดงาน',
    workspace: 'พื้นที่ทำงาน',
    signOut: 'ออกจากระบบ',
    login: 'เข้าสู่ระบบผู้จัดงาน',
    email: 'อีเมล',
    password: 'รหัสผ่าน',
    signIn: 'เข้าสู่ระบบ',
    loading: 'กำลังโหลดข้อมูล…',
    save: 'บันทึก',
    cancel: 'ยกเลิก',
    create: 'สร้างใหม่',
    edit: 'แก้ไข',
    delete: 'ลบ',
    eventName: 'ชื่ออีเวนต์',
    description: 'รายละเอียด',
    location: 'สถานที่',
    date: 'วันและเวลา',
    status: 'สถานะ',
    createEvent: 'สร้างอีเวนต์',
    editEvent: 'แก้ไขอีเวนต์',
    manageGames: 'จัดการเกม',
    createGame: 'สร้างเกม',
    gameName: 'ชื่อเกม',
    maximumPlayers: 'จำนวนผู้เล่นสูงสุด',
    roundCount: 'จำนวนรอบ',
    grid: 'ขนาดตาราง',
    numberRange: 'ช่วงหมายเลข',
    minimum: 'ต่ำสุด',
    maximum: 'สูงสุด',
    freeCenter: 'ช่องกลางฟรี',
    multipleWinners: 'รองรับผู้ชนะหลายคน',
    cardMode: 'รูปแบบบัตร',
    fixedCard: 'ใช้บัตรเดิมทุกรอบ',
    newCard: 'สุ่มบัตรใหม่ทุกรอบ',
    drawMode: 'วิธีจับเลข',
    manual: 'ผู้ดูแลจับเลขเอง',
    automatic: 'จับเลขอัตโนมัติ',
    interval: 'ช่วงเวลาจับเลข (วินาที)',
    sound: 'เปิดเสียง',
    animation: 'แอนิเมชัน',
    theme: 'ธีมเกม',
    publish: 'เปิดรับผู้เล่น',
    closeRegistration: 'ปิดรับสมัคร',
    joinLink: 'ลิงก์เข้าร่วมเกม',
    copyLink: 'คัดลอกลิงก์',
    downloadPng: 'ดาวน์โหลด QR PNG',
    downloadSvg: 'ดาวน์โหลด QR SVG',
    rotateQr: 'สร้าง QR ใหม่',
    round: 'รอบ',
    selectPattern: 'เลือกรูปแบบชนะ',
    multiplePatternHint: 'เลือกรูปแบบชนะได้มากกว่า 1 แบบในแต่ละรอบ',
    savePatterns: 'บันทึกรูปแบบรอบ',
    customPattern: 'รูปแบบกำหนดเอง',
    patternName: 'ชื่อรูปแบบ',
    patternHint: 'เลือกช่องที่ต้องครบเพื่อชนะ',
    addPattern: 'บันทึกรูปแบบใหม่',
    start: 'เริ่มรอบ',
    pause: 'พักเกม',
    resume: 'เล่นต่อ',
    draw: 'จับเลข',
    end: 'จบรอบ',
    reset: 'รีเซ็ตรอบ',
    confirmReset: 'ยืนยันการรีเซ็ตรอบนี้? ประวัติการจับเลขและผู้ชนะจะถูกล้าง แต่บันทึกการรีเซ็ตจะยังอยู่',
    search: 'ค้นหาผู้เล่น',
    removePlayer: 'นำผู้เล่นออก',
    removeConfirm: 'นำผู้เล่นออกก่อนเริ่มเกม?',
    player: 'ผู้เล่น',
    joined: 'เวลาเข้าร่วม',
    connection: 'สถานะการเชื่อมต่อ',
    card: 'บัตร',
    winners: 'ผู้ชนะ',
    winner: 'ผู้ชนะ',
    pattern: 'รูปแบบ',
    verified: 'เวลายืนยัน',
    exportCsv: 'ดาวน์โหลด CSV',
    printPdf: 'พิมพ์ / บันทึก PDF',
    maxDefault: 'จำนวนผู้เล่นเริ่มต้น',
    roundsDefault: 'จำนวนรอบเริ่มต้น',
    gridDefault: 'ตารางเริ่มต้น',
    rangeDefault: 'ช่วงหมายเลขเริ่มต้น',
    saveSettings: 'บันทึกค่าเริ่มต้น',
    addOrganizer: 'เพิ่มผู้จัดงาน',
    organizerName: 'ชื่อผู้จัดงาน',
    organizerPassword: 'รหัสผ่านชั่วคราว (อย่างน้อย 12 ตัว)',
    disable: 'ปิดใช้งาน',
    enable: 'เปิดใช้งาน',
    activeGames: 'เกมที่กำลังเล่น',
    totalPlayers: 'ผู้เล่นทั้งหมด',
    totalWinners: 'ผู้ชนะทั้งหมด',
    completedEvents: 'อีเวนต์ที่จบแล้ว',
    recentActivity: 'กิจกรรมล่าสุด',
    noEvents: 'ยังไม่มีอีเวนต์ สร้างอีเวนต์แรกเพื่อเริ่มต้น',
    createEventFirst: 'สร้างอีเวนต์ก่อน แล้วจึงเริ่มสร้างเกมและตั้งค่ารอบได้',
    noGames: 'อีเวนต์นี้ยังไม่มีเกม สร้างเกมเพื่อเริ่มตั้งค่ารอบและบัตรบิงโก',
    noPlayers: 'ยังไม่มีผู้เล่น',
    noWinners: 'ยังไม่มีผู้ชนะที่ยืนยันแล้ว',
    eventGames: 'เกมในอีเวนต์นี้',
    gameStatus: 'สถานะเกม',
    playerCount: 'ผู้เล่น',
    openPatterns: 'กำหนดรูปแบบ',
    openRounds: 'ดูรอบ',
    openPlayers: 'ดูผู้เล่น',
    openControl: 'เปิดแผงควบคุม',
    next: 'ถัดไป',
    back: 'ย้อนกลับ',
    ready: 'ระบบพร้อมใช้งาน',
    connectionLabel: 'การเชื่อมต่อ',
    fullscreen: 'เต็มจอ',
    requestFailed: 'ดำเนินการไม่สำเร็จ',
    eventDateToBeAnnounced: 'ยังไม่กำหนดวัน',
    topWorkspace: 'BINGODEE · คอนโซลผู้จัดงาน',
    footer: 'BINGODEE · เล่นไปด้วยกัน',
    unauthorized: 'กรุณาเข้าสู่ระบบด้วยบัญชีผู้จัดงาน',
    needRoundPattern: 'กำหนดรูปแบบชนะให้ครบทุก round ก่อนเปิดเกม',
    registrationOpen: 'เปิดรับสมัคร',
    roundStatus: 'สถานะรอบ',
    recentNumbers: 'เลขล่าสุด',
    progress: 'ความคืบหน้าบัตร',
    activeRound: 'รอบปัจจุบัน',
    bingo: 'BINGO!',
    claimChecking: 'กำลังตรวจสอบบัตร…',
    claimVerified: 'ยืนยันผู้ชนะแล้ว!',
    scanJoin: 'สแกนเพื่อเข้าร่วมเกม',
    qrNotReady: 'QR จะใช้งานได้หลังเปิดรับสมัคร',
    draftJoinHint: 'เกมยังเป็นฉบับร่าง ผู้เล่นยังเข้าร่วมไม่ได้ ตั้งค่ารูปแบบให้ครบทุกรอบ แล้วกดเปิดรับผู้เล่น',
    patternsBeforePublish: 'ต้องกำหนดรูปแบบชนะอย่างน้อย 1 แบบให้ทุกรอบก่อนเปิดรับสมัคร',
  },
  en: {
    overview: 'Overview',
    events: 'Events',
    games: 'All games',
    players: 'Players',
    rounds: 'Round management',
    patterns: 'Bingo patterns',
    control: 'Live control',
    results: 'Results',
    settings: 'System settings',
    organizers: 'Organizers',
    workspace: 'Workspace',
    signOut: 'Sign out',
    login: 'Organizer sign in',
    email: 'Email address',
    password: 'Password',
    signIn: 'Sign in',
    loading: 'Loading workspace…',
    save: 'Save',
    cancel: 'Cancel',
    create: 'Create',
    edit: 'Edit',
    delete: 'Delete',
    eventName: 'Event name',
    description: 'Description',
    location: 'Location',
    date: 'Date and time',
    status: 'Status',
    createEvent: 'Create event',
    editEvent: 'Edit event',
    manageGames: 'Manage games',
    createGame: 'Create game',
    gameName: 'Game name',
    maximumPlayers: 'Maximum players',
    roundCount: 'Number of rounds',
    grid: 'Grid size',
    numberRange: 'Number range',
    minimum: 'Minimum',
    maximum: 'Maximum',
    freeCenter: 'Free center cell',
    multipleWinners: 'Allow multiple winners',
    cardMode: 'Card assignment',
    fixedCard: 'Same card each round',
    newCard: 'New card each round',
    drawMode: 'Number drawing',
    manual: 'Manual drawing',
    automatic: 'Automatic drawing',
    interval: 'Draw interval (seconds)',
    sound: 'Enable sound',
    animation: 'Animation',
    theme: 'Game theme',
    publish: 'Open registration',
    closeRegistration: 'Close registration',
    joinLink: 'Game join link',
    copyLink: 'Copy link',
    downloadPng: 'Download QR PNG',
    downloadSvg: 'Download QR SVG',
    rotateQr: 'Regenerate QR',
    round: 'Round',
    selectPattern: 'Choose winning pattern',
    multiplePatternHint: 'Select more than one winning pattern for each round.',
    savePatterns: 'Save round patterns',
    customPattern: 'Custom pattern',
    patternName: 'Pattern name',
    patternHint: 'Select every cell required to win',
    addPattern: 'Save new pattern',
    start: 'Start round',
    pause: 'Pause game',
    resume: 'Resume',
    draw: 'Draw number',
    end: 'End round',
    reset: 'Reset round',
    confirmReset: 'Reset this round? Draw history and winners will be cleared, but the audit log will remain.',
    search: 'Search players',
    removePlayer: 'Remove player',
    removeConfirm: 'Remove this player before the game starts?',
    player: 'Player',
    joined: 'Joined',
    connection: 'Connection status',
    card: 'Card',
    winners: 'Winners',
    winner: 'Winner',
    pattern: 'Pattern',
    verified: 'Verified at',
    exportCsv: 'Download CSV',
    printPdf: 'Print / Save PDF',
    maxDefault: 'Default player limit',
    roundsDefault: 'Default rounds',
    gridDefault: 'Default grid size',
    rangeDefault: 'Default number range',
    saveSettings: 'Save defaults',
    addOrganizer: 'Add organizer',
    organizerName: 'Organizer name',
    organizerPassword: 'Temporary password (12+ characters)',
    disable: 'Disable',
    enable: 'Enable',
    activeGames: 'Active games',
    totalPlayers: 'Total players',
    totalWinners: 'Total winners',
    completedEvents: 'Completed events',
    recentActivity: 'Recent activity',
    noEvents: 'No events yet. Create your first event to get started.',
    createEventFirst: 'Create an event first, then add games and configure rounds.',
    noGames: 'This event has no games yet. Create a game to configure rounds and Bingo cards.',
    noPlayers: 'No players have joined yet.',
    noWinners: 'No verified winners yet.',
    eventGames: 'Games for this event',
    gameStatus: 'Game status',
    playerCount: 'Players',
    openPatterns: 'Configure patterns',
    openRounds: 'View rounds',
    openPlayers: 'View players',
    openControl: 'Open game controls',
    next: 'Next',
    back: 'Back',
    ready: 'System operational',
    connectionLabel: 'Connection',
    fullscreen: 'Fullscreen',
    requestFailed: 'The request could not be completed.',
    eventDateToBeAnnounced: 'Date to be announced',
    topWorkspace: 'BINGODEE · Organizer console',
    footer: 'BINGODEE · Play together',
    unauthorized: 'Sign in with an organizer account to continue.',
    needRoundPattern: 'Assign a winning pattern to each round before publishing.',
    registrationOpen: 'Registration open',
    roundStatus: 'Round status',
    recentNumbers: 'Recent numbers',
    progress: 'Card progress',
    activeRound: 'Active round',
    bingo: 'BINGO!',
    claimChecking: 'Verifying your card…',
    claimVerified: 'Winner verified!',
    scanJoin: 'Scan to join the game',
    qrNotReady: 'QR is available after registration opens',
    draftJoinHint: 'This game is still a draft. Configure every round, then open registration before players can join.',
    patternsBeforePublish: 'Assign at least one winning pattern to every round before opening registration.',
  },
} satisfies Record<Language, Record<string, string>>;

const initialGameInput: GameInput = {
  name: '',
  maxPlayers: 500,
  totalRounds: 3,
  gridSize: 5,
  numberMin: 1,
  numberMax: 75,
  freeCenter: true,
  allowMultipleWinners: true,
  allowMultiplePatterns: true,
  cardMode: 'FIXED_PER_GAME',
  drawingMode: 'MANUAL',
  drawIntervalSeconds: 8,
  soundEnabled: true,
  animationMode: 'CINEMATIC',
  theme: 'PURPLE_ROYAL',
};

export function getServerLanguage(): Language {
  return 'th';
}

export function getServerTheme(): Theme {
  return 'dark';
}

function groupsFromPattern(cells: number[][] | number[]) {
  if (cells.length === 0) return [];
  return Array.isArray(cells[0]) ? cells as number[][] : [cells as number[]];
}

function readableError(error: unknown, language: Language) {
  if (error instanceof Error && error.message !== 'PLAYER_SESSION_REQUIRED') return error.message;
  return language === 'th' ? 'เกิดข้อผิดพลาด กรุณาลองอีกครั้ง' : 'An error occurred. Please try again.';
}

function LanguageSwitcher({ language, onChange }: { language: Language; onChange: (value: Language) => void }) {
  const copy = getCopy(language);
  return (
    <div className="language-control" role="group" aria-label={copy.languageGroup}>
      <span className="language-label">{copy.languageLabel}</span>
      {(['th', 'en'] as const).map((option) => (
        <button
          className={`language-option${language === option ? ' selected' : ''}`}
          key={option}
          type="button"
          aria-pressed={language === option}
          onClick={() => onChange(option)}
        >
          {option.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

function ThemeSwitcher({ theme, language, onToggle }: { theme: Theme; language: Language; onToggle: () => void }) {
  const copy = getCopy(language);
  const label = theme === 'dark' ? copy.lightTheme : copy.darkTheme;
  return (
    <button className="theme-toggle" type="button" onClick={onToggle} aria-label={label}>
      <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
      <span>{label}</span>
    </button>
  );
}

function FormField({ label, children }: { label: string; children: ReactNode }) {
  return <label className="admin-field">{label}{children}</label>;
}

function BingoCard({
  numbers,
  gridSize,
  marked = [],
  winning = [],
}: {
  numbers: Array<number | null>;
  gridSize: number;
  marked?: number[];
  winning?: number[];
}) {
  return (
    <div className="bingo-board" style={{ '--grid-size': gridSize } as CSSProperties}>
      <div className="bingo-board-head">{['B', 'I', 'N', 'G', 'O'].slice(0, gridSize).map((letter, index) => <span className={`bingo-letter bingo-letter-${index}`} key={letter}>{letter}</span>)}</div>
      <div className="bingo-board-grid">
        {numbers.map((number, index) => (
          <span
            className={`bingo-cell${number === null ? ' free' : ''}${marked.includes(index) ? ' matched' : ''}${winning.includes(index) ? ' winning' : ''}`}
            key={index}
          >
            {number === null ? <span className="free-star">✦</span> : marked.includes(index) ? <span className="bingo-marker">★</span> : number}
          </span>
        ))}
      </div>
    </div>
  );
}

export function AdminWorkspace({ segments }: { segments: string[] }) {
  const router = useRouter();
  const language = useSyncExternalStore(subscribeToPreferenceChanges, readSavedLanguage, getServerLanguage);
  const theme = useSyncExternalStore(subscribeToPreferenceChanges, readSavedTheme, getServerTheme);
  const copy = getCopy(language);
  const text = labels[language];
  const route = segments.join('/');
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [pageLoading, setPageLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [creatingGameForEventId, setCreatingGameForEventId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [overview, setOverview] = useState<Awaited<ReturnType<typeof getAdminOverview>>['data'] | null>(null);
  const [events, setEvents] = useState<BingoEvent[]>([]);
  const [event, setEvent] = useState<BingoEvent | null>(null);
  const [games, setGames] = useState<BingoGame[]>([]);
  const [game, setGame] = useState<BingoGame | null>(null);
  const [patterns, setPatterns] = useState<BingoPattern[]>([]);
  const [rounds, setRounds] = useState<GameRound[]>([]);
  const [players, setPlayers] = useState<GamePlayer[]>([]);
  const [winners, setWinners] = useState<GameWinner[]>([]);
  const [gameState, setGameState] = useState<PublicGameState | null>(null);
  const [settings, setSettings] = useState({
    defaultMaxPlayers: 500,
    defaultRounds: 3,
    defaultGridSize: 5 as 3 | 4 | 5,
    defaultNumberMin: 1,
    defaultNumberMax: 75,
  });
  const [organizers, setOrganizers] = useState<Array<{ id: string; name: string; email: string; status: string; createdAt: string; _count: { events: number } }>>([]);
  const [search, setSearch] = useState('');
  const [selectedRoundId, setSelectedRoundId] = useState('');
  const [selectedPatternIds, setSelectedPatternIds] = useState<string[]>([]);
  const [selectedCells, setSelectedCells] = useState<number[]>([]);
  const [customPatternName, setCustomPatternName] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [newOrganizer, setNewOrganizer] = useState({ name: '', email: '', password: '' });
  const gameId = segments[1] && segments[0] === 'games' ? segments[1] : '';
  const eventId = segments[1] && segments[0] === 'events' && segments[1] !== 'create' ? segments[1] : '';
  const joinUrl = game?.publicToken && typeof window !== 'undefined'
    ? `${window.location.origin}/join/${game.publicToken}`
    : '';

  useEffect(() => {
    let mounted = true;
    restoreSession()
      .then((restored) => {
        if (mounted) setUser(restored);
      })
      .catch((restoreError: unknown) => {
        if (mounted) setError(readableError(restoreError, readSavedLanguage()));
      })
      .finally(() => {
        if (mounted) setAuthLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!user || route === 'login') return;
    let mounted = true;
    async function loadPage() {
      setPageLoading(true);
      setError('');
      try {
        if (route === '' || route === 'dashboard') {
          const [overviewResult, eventResult] = await Promise.all([getAdminOverview(), listEvents()]);
          if (!mounted) return;
          setOverview(overviewResult.data);
          setEvents(eventResult.data);
        } else if (route === 'events') {
          const result = await listEvents();
          if (mounted) setEvents(result.data);
        } else if (route === 'games') {
          const eventResult = await listEvents();
          const gameResults = await Promise.all(eventResult.data.map((item) => listGames(item.id)));
          if (!mounted) return;
          setEvents(eventResult.data);
          setGames(gameResults.flatMap((result) => result.data));
        } else if (eventId && route === `events/${eventId}`) {
          const [eventResult, gamesResult] = await Promise.all([getEvent(eventId), listGames(eventId)]);
          if (!mounted) return;
          setEvent(eventResult.data);
          setGames(gamesResult.data);
        } else if (gameId) {
          const gameResult = await getGame(gameId);
          if (!mounted) return;
          setGame(gameResult.data);
          if (route.endsWith('/patterns')) {
            const [patternResult, roundResult] = await Promise.all([listGamePatterns(gameId), listGameRounds(gameId)]);
            if (!mounted) return;
            setPatterns(patternResult.data);
            setRounds(roundResult.data);
            const initialRound = roundResult.data[0];
            setSelectedRoundId(initialRound?.id ?? '');
            setSelectedPatternIds(initialRound?.patterns.map((pattern) => pattern.id) ?? []);
          } else if (route.endsWith('/rounds')) {
            const roundResult = await listGameRounds(gameId);
            if (mounted) setRounds(roundResult.data);
          } else if (route.endsWith('/players')) {
            const result = await listGamePlayers(gameId, search);
            if (mounted) setPlayers(result.data);
          } else if (route.endsWith('/control')) {
            const roundResult = await listGameRounds(gameId);
            if (!mounted) return;
            setGameState(gameResult.data.status === 'DRAFT' ? null : (await getPublicGameState(gameId)).data);
            setRounds(roundResult.data);
          } else if (route.endsWith('/results')) {
            const result = await listGameWinners(gameId);
            if (mounted) setWinners(result.data);
          } else if (route === `games/${gameId}`) {
            const roundResult = await listGameRounds(gameId);
            if (mounted) setRounds(roundResult.data);
          }
        } else if (route === 'settings') {
          const settingsResult = await getPlatformSettings();
          if (!mounted) return;
          setSettings(settingsResult.data);
          if (user?.role === 'SUPER_ADMIN') {
            const organizersResult = await listOrganizers();
            if (mounted) setOrganizers(organizersResult.data);
          }
        }
      } catch (loadError) {
        if (mounted) setError(readableError(loadError, readSavedLanguage()));
      } finally {
        if (mounted) setPageLoading(false);
      }
    }
    loadPage();
    return () => { mounted = false; };
  }, [user, route, eventId, gameId, search]);

  useEffect(() => {
    if (!game?.publicToken || !route.startsWith(`games/${game.id}`)) return;
    QRCode.toDataURL(`${window.location.origin}/join/${game.publicToken}`, {
      width: 380,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: { dark: '#251742', light: '#fffaf0' },
    }).then(setQrDataUrl).catch((qrError: unknown) => setError(readableError(qrError, language)));
  }, [game?.id, game?.publicToken, route, language]);

  useEffect(() => {
    if (!gameId || !route.endsWith('/control') || !getAccessToken()) return;
    const socket = connectGameSocket(gameId, 'admin');
    socket.on('game:state', (nextState: PublicGameState) => setGameState(nextState));
    socket.on('round:started', () => setNotice(language === 'th' ? 'เริ่มรอบแล้ว' : 'Round started'));
    socket.on('number:drawn', (draw: { number: number }) => setNotice(language === 'th' ? `จับได้เลข ${draw.number}` : `Number ${draw.number} was drawn`));
    socket.on('winner:revealed', () => {
      setNotice(language === 'th' ? 'มีผู้ชนะแล้ว!' : 'A winner has been verified!');
      listGameWinners(gameId).then((result) => setWinners(result.data)).catch((loadError: unknown) => setError(readableError(loadError, language)));
    });
    socket.on('connect_error', () => setError(language === 'th' ? 'เชื่อมต่อเกมสดไม่สำเร็จ' : 'Could not connect to the live game.'));
    return () => { socket.disconnect(); };
  }, [gameId, route, language]);

  async function handleLogin(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    setBusy(true);
    setError('');
    try {
      setUser(await login(email, password));
      setPassword('');
      router.replace('/admin/dashboard');
    } catch (loginError) {
      setError(readableError(loginError, language));
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    try {
      await logout();
    } catch (logoutError) {
      setError(readableError(logoutError, language));
    } finally {
      setUser(null);
      router.replace('/admin/login');
    }
  }

  async function submitEvent(formEvent: FormEvent<HTMLFormElement>, current: BingoEvent | null) {
    formEvent.preventDefault();
    const form = new FormData(formEvent.currentTarget);
    const date = String(form.get('eventDate') ?? '');
    const input: EventInput = {
      name: String(form.get('name') ?? '').trim(),
      description: String(form.get('description') ?? '').trim() || null,
      logoUrl: String(form.get('logoUrl') ?? '').trim() || null,
      coverUrl: String(form.get('coverUrl') ?? '').trim() || null,
      eventDate: date ? new Date(date).toISOString() : null,
      location: String(form.get('location') ?? '').trim() || null,
      status: (String(form.get('status') ?? 'DRAFT') as EventInput['status']),
    };
    setBusy(true);
    setError('');
    try {
      const saved = await saveEvent(current?.id, input);
      setEvent(saved.data);
      setNotice(language === 'th' ? 'บันทึกอีเวนต์แล้ว' : 'Event saved.');
      router.push(`/admin/events/${saved.data.id}`);
    } catch (saveError) {
      setError(readableError(saveError, language));
    } finally {
      setBusy(false);
    }
  }

  async function submitGame(formEvent: FormEvent<HTMLFormElement>, eventForGame: string) {
    formEvent.preventDefault();
    const form = new FormData(formEvent.currentTarget);
    const input: GameInput = {
      name: String(form.get('name') ?? '').trim(),
      maxPlayers: Number(form.get('maxPlayers')),
      totalRounds: Number(form.get('totalRounds')),
      gridSize: Number(form.get('gridSize')) as 3 | 4 | 5,
      numberMin: Number(form.get('numberMin')),
      numberMax: Number(form.get('numberMax')),
      freeCenter: form.get('freeCenter') === 'on',
      allowMultipleWinners: form.get('allowMultipleWinners') === 'on',
      allowMultiplePatterns: true,
      cardMode: String(form.get('cardMode')) as GameInput['cardMode'],
      drawingMode: String(form.get('drawingMode')) as GameInput['drawingMode'],
      drawIntervalSeconds: Number(form.get('drawIntervalSeconds')),
      soundEnabled: form.get('soundEnabled') === 'on',
      animationMode: String(form.get('animationMode')) as GameInput['animationMode'],
      theme: String(form.get('theme')) as GameInput['theme'],
    };
    setBusy(true);
    setError('');
    try {
      const result = await createGame(eventForGame, input);
      setGame(result.data);
      setCreatingGameForEventId(null);
      router.push(`/admin/games/${result.data.id}/patterns`);
    } catch (createError) {
      setError(readableError(createError, language));
    } finally {
      setBusy(false);
    }
  }

  async function saveGameSettings(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    if (!game) return;
    const form = new FormData(formEvent.currentTarget);
    const input: GameInput = {
      name: String(form.get('name') ?? '').trim(),
      maxPlayers: Number(form.get('maxPlayers')),
      totalRounds: Number(form.get('totalRounds')),
      gridSize: Number(form.get('gridSize')) as 3 | 4 | 5,
      numberMin: Number(form.get('numberMin')),
      numberMax: Number(form.get('numberMax')),
      freeCenter: form.get('freeCenter') === 'on',
      allowMultipleWinners: form.get('allowMultipleWinners') === 'on',
      allowMultiplePatterns: true,
      cardMode: String(form.get('cardMode')) as GameInput['cardMode'],
      drawingMode: String(form.get('drawingMode')) as GameInput['drawingMode'],
      drawIntervalSeconds: Number(form.get('drawIntervalSeconds')),
      soundEnabled: form.get('soundEnabled') === 'on',
      animationMode: String(form.get('animationMode')) as GameInput['animationMode'],
      theme: String(form.get('theme')) as GameInput['theme'],
    };
    setBusy(true);
    try {
      const result = await updateGame(game.id, input);
      setGame(result.data);
      setNotice(language === 'th' ? 'บันทึกการตั้งค่าแล้ว' : 'Game settings saved.');
    } catch (saveError) {
      setError(readableError(saveError, language));
    } finally {
      setBusy(false);
    }
  }

  async function handlePublish() {
    if (!game) return;
    setBusy(true);
    setError('');
    try {
      const result = await publishGame(game.id);
      setGame(result.data);
    } catch (publishError) {
      setError(readableError(publishError, language));
    } finally {
      setBusy(false);
    }
  }

  async function handleCloseRegistration() {
    if (!game) return;
    setBusy(true);
    setError('');
    try {
      const result = await closeGameRegistration(game.id);
      setGame(result.data);
    } catch (closeError) {
      setError(readableError(closeError, language));
    } finally {
      setBusy(false);
    }
  }

  async function handleRegenerateJoinToken() {
    if (!game) return;
    setBusy(true);
    setError('');
    try {
      const result = await regenerateJoinToken(game.id);
      setGame((current) => current ? { ...current, publicToken: result.data.publicToken } : current);
    } catch (regenerateError) {
      setError(readableError(regenerateError, language));
    } finally {
      setBusy(false);
    }
  }

  async function handleRoundAction(roundId: string, action: 'start' | 'pause' | 'resume' | 'draw' | 'end' | 'reset') {
    if (action === 'reset' && !window.confirm(text.confirmReset)) return;
    setBusy(true);
    setError('');
    try {
      await gameRoundAction(roundId, action);
      if (gameId) {
        const [nextRounds, nextState] = await Promise.all([listGameRounds(gameId), getPublicGameState(gameId)]);
        setRounds(nextRounds.data);
        setGameState(nextState.data);
      }
      setNotice(language === 'th' ? 'อัปเดตสถานะเกมแล้ว' : 'Game state updated.');
    } catch (actionError) {
      setError(readableError(actionError, language));
    } finally {
      setBusy(false);
    }
  }

  async function assignPatterns() {
    const round = rounds.find((item) => item.id === selectedRoundId);
    if (!round) {
      setError(language === 'th' ? 'ไม่พบรอบของเกมนี้ กรุณาเลือกอีกรอบ' : 'The selected round is no longer available. Please select it again.');
      return;
    }
    if (selectedPatternIds.length === 0) return;
    setBusy(true);
    setError('');
    try {
      await setRoundPatterns(round.id, selectedPatternIds);
      const refreshed = await listGameRounds(gameId);
      setRounds(refreshed.data);
      setNotice(language === 'th' ? 'บันทึกรูปแบบรอบแล้ว' : 'Round patterns saved.');
    } catch (saveError) {
      setError(readableError(saveError, language));
    } finally {
      setBusy(false);
    }
  }

  async function saveCustomPattern() {
    if (!game || !customPatternName.trim() || selectedCells.length === 0) return;
    setBusy(true);
    try {
      await validateGamePattern(game.id, selectedCells);
      const result = await createGamePattern(game.id, {
        name: customPatternName.trim(),
        description: null,
        cells: selectedCells,
      });
      setPatterns((current) => [...current, result.data]);
      setSelectedPatternIds((current) => [...new Set([...current, result.data.id])]);
      setCustomPatternName('');
      setSelectedCells([]);
      setNotice(language === 'th' ? 'สร้างรูปแบบกำหนดเองแล้ว' : 'Custom pattern created.');
    } catch (saveError) {
      setError(readableError(saveError, language));
    } finally {
      setBusy(false);
    }
  }

  async function updateSelectedRound(roundId: string) {
    setSelectedRoundId(roundId);
    const round = rounds.find((item) => item.id === roundId);
    setSelectedPatternIds(round?.patterns.map((pattern) => pattern.id) ?? []);
  }

  async function handleDeleteEvent(id: string) {
    if (!window.confirm(language === 'th' ? 'ลบอีเวนต์นี้หรือไม่?' : 'Delete this event?')) return;
    try {
      await deleteEvent(id);
      setEvents((current) => current.filter((item) => item.id !== id));
    } catch (deleteError) {
      setError(readableError(deleteError, language));
    }
  }

  async function downloadQr(type: 'png' | 'svg') {
    if (!joinUrl) return;
    const content = type === 'png'
      ? await QRCode.toDataURL(joinUrl, { width: 1200, margin: 3, errorCorrectionLevel: 'H' })
      : await QRCode.toString(joinUrl, { type: 'svg', width: 480, margin: 3, errorCorrectionLevel: 'H' });
    const anchor = document.createElement('a');
    anchor.href = type === 'png' ? content : URL.createObjectURL(new Blob([content], { type: 'image/svg+xml' }));
    anchor.download = `bingo-${game?.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'game'}-qr.${type}`;
    anchor.click();
    if (type === 'svg') URL.revokeObjectURL(anchor.href);
  }

  async function copyJoinLink() {
    if (!joinUrl) return;
    try {
      await navigator.clipboard.writeText(joinUrl);
      setNotice(language === 'th' ? 'คัดลอกลิงก์แล้ว' : 'Join link copied.');
    } catch (copyError) {
      setError(readableError(copyError, language));
    }
  }

  async function exportWinners() {
    if (!gameId) return;
    try {
      const blob = await downloadGameWinners(gameId);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${game?.name ?? 'bingo'}-winners.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (exportError) {
      setError(readableError(exportError, language));
    }
  }

  async function saveDefaults(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const form = new FormData(formEvent.currentTarget);
    const updated = {
      defaultMaxPlayers: Number(form.get('defaultMaxPlayers')),
      defaultRounds: Number(form.get('defaultRounds')),
      defaultGridSize: Number(form.get('defaultGridSize')) as 3 | 4 | 5,
      defaultNumberMin: Number(form.get('defaultNumberMin')),
      defaultNumberMax: Number(form.get('defaultNumberMax')),
    };
    try {
      const result = await savePlatformSettings(updated);
      setSettings(result.data);
      setNotice(language === 'th' ? 'บันทึกค่าเริ่มต้นแล้ว' : 'Defaults saved.');
    } catch (saveError) {
      setError(readableError(saveError, language));
    }
  }

  async function submitOrganizer(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    try {
      await createOrganizer(newOrganizer);
      setNewOrganizer({ name: '', email: '', password: '' });
      setOrganizers((await listOrganizers()).data);
    } catch (createError) {
      setError(readableError(createError, language));
    }
  }

  async function toggleOrganizer(id: string, status: string) {
    try {
      await setOrganizerStatus(id, status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE');
      setOrganizers((await listOrganizers()).data);
    } catch (changeError) {
      setError(readableError(changeError, language));
    }
  }

  function navigate(path: string) {
    router.push(path);
  }

  if (authLoading) return <main className={`center-screen theme-${theme}`}><div className="loader" /><span>{text.loading}</span></main>;

  if (!user) {
    return (
      <main className={`login-shell theme-${theme}`}>
        <section className="login-card admin-login-card">
          <div className="login-header">
            <Link className="brand" href="/"><span className="brand-mark">B</span><span>BINGO<span className="brand-light">DEE</span></span></Link>
            <ThemeSwitcher theme={theme} language={language} onToggle={() => saveTheme(theme === 'dark' ? 'light' : 'dark')} />
            <LanguageSwitcher language={language} onChange={saveLanguage} />
          </div>
          <span className="eyebrow">{copy.login.eyebrow}</span>
          <h1>{text.login}</h1>
          <p className="muted">{copy.login.description}</p>
          {error && <div className="alert" role="alert">{error}</div>}
          <form className="login-form" onSubmit={handleLogin}>
            <FormField label={text.email}><input name="email" type="email" autoComplete="username" required value={email} onChange={(input) => setEmail(input.target.value)} /></FormField>
            <FormField label={text.password}><input name="password" type="password" autoComplete="current-password" required value={password} onChange={(input) => setPassword(input.target.value)} /></FormField>
            <button className="button-primary full-width" type="submit" disabled={busy}>{busy ? copy.login.submitting : text.signIn}<span aria-hidden="true">→</span></button>
          </form>
          <span className="login-note">{copy.login.tagline}</span>
        </section>
        <aside className="login-art" aria-hidden="true">
          <div className="art-glow" /><div className="art-ball ball-one">B<span>12</span></div><div className="art-ball ball-two">I<span>28</span></div><div className="art-ball ball-three">N<span>44</span></div>
          <div className="art-caption"><span>{copy.login.experienceLabel}</span><p>{copy.login.experienceLineFirst}<br />{copy.login.experienceLineSecond}</p></div>
        </aside>
      </main>
    );
  }

  const title = route === 'dashboard' || route === ''
    ? text.overview
    : route.startsWith('events') ? text.events
      : route === 'games' ? text.games
        : route.endsWith('/patterns') ? text.patterns
          : route.endsWith('/rounds') ? text.rounds
            : route.endsWith('/players') ? text.players
              : route.endsWith('/control') ? text.control
                : route.endsWith('/results') ? text.results
                  : route === 'settings' ? text.settings
                    : game?.name ?? event?.name ?? text.workspace;

  return (
    <main className={`dashboard admin-dashboard theme-${theme}`}>
      <aside className="sidebar">
        <Link className="brand" href="/admin/dashboard"><span className="brand-mark">B</span><span>BINGO<span className="brand-light">DEE</span></span></Link>
        <div className="sidebar-label">{text.workspace.toUpperCase()}</div>
        <Link className={`nav-item${route.startsWith('dashboard') || route === '' ? ' active' : ''}`} href="/admin/dashboard"><span>⌂</span>{text.overview}</Link>
        <Link className={`nav-item${route.startsWith('events') ? ' active' : ''}`} href="/admin/events"><span>▦</span>{text.events}</Link>
        <Link className={`nav-item${route.startsWith('games') ? ' active' : ''}`} href="/admin/games"><span>✦</span>{text.games}</Link>
        {user.role === 'SUPER_ADMIN' && <Link className={`nav-item${route === 'settings' ? ' active' : ''}`} href="/admin/settings"><span>⚙</span>{text.settings}</Link>}
        <div className="sidebar-bottom">
          <div className="avatar">{user.name.slice(0, 1).toUpperCase()}</div>
          <div className="user-meta"><strong>{user.name}</strong><span>{user.role === 'SUPER_ADMIN' ? copy.sidebar.superAdmin : copy.sidebar.organizer}</span></div>
          <button className="icon-button logout-button" onClick={handleLogout} aria-label={text.signOut}>↗</button>
        </div>
      </aside>
      <section className="main-panel">
        <header className="topbar">
          <span>{text.topWorkspace} <span className="slash">/</span> {title}</span>
          <div className="topbar-actions">
            <span className="live-pill"><i />{text.ready}</span>
            <ThemeSwitcher theme={theme} language={language} onToggle={() => saveTheme(theme === 'dark' ? 'light' : 'dark')} />
            <LanguageSwitcher language={language} onChange={saveLanguage} />
          </div>
        </header>
        <div className="content admin-content">
          {error && <div className="alert" role="alert">{error}</div>}
          {notice && <div className="notice-banner" role="status">{notice}<button type="button" onClick={() => setNotice('')}>×</button></div>}
          {pageLoading ? <div className="center-screen inline-loading"><div className="loader" /><span>{text.loading}</span></div> : (
            <>
              {(route === '' || route === 'dashboard') && <DashboardView overview={overview} events={events} text={text} language={language} onNavigate={navigate} />}
              {route === 'events' && <EventsView events={events} text={text} language={language} onNavigate={navigate} onDelete={handleDeleteEvent} />}
              {route === 'events/create' && <EventFormView copy={copy} text={text} busy={busy} onSubmit={(form) => submitEvent(form, null)} />}
              {eventId && route === `events/${eventId}` && event && (
                <EventDetailView event={event} games={games} text={text} language={language} onSubmit={(form) => submitEvent(form, event)} onCreateGame={() => setCreatingGameForEventId(event.id)} onNavigate={navigate} onDeleteEvent={() => handleDeleteEvent(event.id)} />
              )}
              {route === 'games' && <GamesView games={games} events={events} text={text} onNavigate={navigate} onCreateGame={setCreatingGameForEventId} />}
              {gameId && route === `games/${gameId}` && game && <GameDetailView game={game} rounds={rounds} text={text} busy={busy} joinUrl={joinUrl} qrDataUrl={qrDataUrl} onSubmit={saveGameSettings} onPublish={handlePublish} onClose={handleCloseRegistration} onRegenerate={handleRegenerateJoinToken} onCopy={copyJoinLink} onQrDownload={downloadQr} onNavigate={navigate} />}
              {gameId && route.endsWith('/patterns') && game && (
                <PatternsView
                  game={game}
                  rounds={rounds}
                  patterns={patterns}
                  selectedRoundId={selectedRoundId}
                  selectedPatternIds={selectedPatternIds}
                  selectedCells={selectedCells}
                  customPatternName={customPatternName}
                  text={text}
                  busy={busy}
                  onRoundChange={updateSelectedRound}
                  onPatternToggle={(patternId) => setSelectedPatternIds((current) => current.includes(patternId)
                    ? current.filter((id) => id !== patternId)
                    : [...current, patternId])}
                  onCellToggle={(cell) => setSelectedCells((current) => current.includes(cell) ? current.filter((item) => item !== cell) : [...current, cell])}
                  onNameChange={setCustomPatternName}
                  onAssign={() => assignPatterns()}
                  onCreate={saveCustomPattern}
                  onNavigate={navigate}
                />
              )}
              {gameId && route.endsWith('/rounds') && game && <RoundsView game={game} rounds={rounds} text={text} onNavigate={navigate} onAdd={async () => { await addGameRound(game.id); setRounds((await listGameRounds(game.id)).data); }} onAction={handleRoundAction} />}
              {gameId && route.endsWith('/players') && game && <PlayersView game={game} players={players} search={search} text={text} onSearch={setSearch} onRemove={async (id) => { if (!window.confirm(text.removeConfirm)) return; await removeGamePlayer(id); setPlayers((await listGamePlayers(game.id, search)).data); }} />}
              {gameId && route.endsWith('/control') && game && <ControlView game={game} state={gameState} rounds={rounds} winners={winners} text={text} busy={busy} onAction={handleRoundAction} onNavigate={navigate} />}
              {gameId && route.endsWith('/results') && game && <ResultsView game={game} winners={winners} text={text} onExport={exportWinners} />}
              {route === 'settings' && user.role === 'SUPER_ADMIN' && <SettingsView settings={settings} organizers={organizers} newOrganizer={newOrganizer} text={text} onSettings={saveDefaults} onOrganizerChange={setNewOrganizer} onOrganizerSubmit={submitOrganizer} onOrganizerStatus={toggleOrganizer} />}
            </>
          )}
        </div>
      </section>
      {creatingGameForEventId && (
        <div className="modal-backdrop">
          <form className="event-form game-create-form" onSubmit={(form) => submitGame(form, creatingGameForEventId)}>
            <div className="form-heading"><div><span className="eyebrow">{text.createGame}</span><h2>{text.gameName}</h2></div><button className="icon-button" type="button" onClick={() => setCreatingGameForEventId(null)}>×</button></div>
            <GameFields initial={initialGameInput} text={text} />
            <div className="form-actions"><button className="button-secondary" type="button" onClick={() => setCreatingGameForEventId(null)}>{text.cancel}</button><button className="button-primary" type="submit" disabled={busy}>{text.createGame}</button></div>
          </form>
        </div>
      )}
    </main>
  );
}

function DashboardView({
  overview,
  events,
  text,
  language,
  onNavigate,
}: {
  overview: Awaited<ReturnType<typeof getAdminOverview>>['data'] | null;
  events: BingoEvent[];
  text: typeof labels[Language];
  language: Language;
  onNavigate: (path: string) => void;
}) {
  const copy = getCopy(language);
  return (
    <>
      <div className="welcome-row"><div><span className="eyebrow">{copy.dashboard.eyebrow}</span><h1>{copy.dashboard.headlineFirst}<br />{copy.dashboard.headlineSecond}</h1><p className="muted">{copy.dashboard.description}</p></div><button className="button-primary" onClick={() => onNavigate('/admin/events/create')}>＋ {text.createEvent}</button></div>
      <div className="stats-row admin-stats">
        <Stat label={copy.dashboard.totalEvents} value={overview?.totalEvents ?? 0} foot={copy.dashboard.totalFoot} />
        <Stat label={text.activeGames} value={overview?.activeGames ?? 0} foot={text.gameStatus} />
        <Stat label={text.totalPlayers} value={overview?.players ?? 0} foot={copy.dashboard.upcomingFoot} />
        <Stat label={text.totalWinners} value={overview?.winners ?? 0} foot={text.winners} />
        <Stat label={text.completedEvents} value={overview?.completedEvents ?? 0} foot={copy.dashboard.management} />
      </div>
      <div className="events-heading"><div><span className="eyebrow">{copy.dashboard.management}</span><h2>{copy.dashboard.events} <span>{events.length}</span></h2></div><button className="button-secondary" onClick={() => onNavigate('/admin/events')}>{text.events} →</button></div>
      <EventsTable events={events.slice(0, 5)} text={text} language={language} onNavigate={onNavigate} />
      <div className="events-heading"><div><span className="eyebrow">{text.recentActivity}</span><h2>{text.recentActivity}</h2></div></div>
      <div className="activity-list">
        {(overview?.recentActivity ?? []).map((activity) => (
          <div className="activity-item" key={activity.id}><span className="activity-dot" /><span><strong>{activity.action.replaceAll('_', ' ')}</strong><small>{activity.event?.name ?? 'BINGODEE'} · {new Date(activity.createdAt).toLocaleString(language === 'th' ? 'th-TH' : 'en-US')}</small></span></div>
        ))}
        {!overview?.recentActivity.length && <p className="muted">{text.noEvents}</p>}
      </div>
    </>
  );
}

function Stat({ label, value, foot }: { label: string; value: number; foot: string }) {
  return <div className="stat-card"><span className="stat-label">{label}</span><strong>{value.toLocaleString()}</strong><span className="stat-foot">{foot}</span></div>;
}

function EventsView({
  events,
  text,
  language,
  onNavigate,
  onDelete,
}: {
  events: BingoEvent[];
  text: typeof labels[Language];
  language: Language;
  onNavigate: (path: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <>
      <div className="welcome-row admin-page-title"><div><span className="eyebrow">BINGODEE</span><h1>{text.events}</h1></div><button className="button-primary" onClick={() => onNavigate('/admin/events/create')}>＋ {text.createEvent}</button></div>
      <EventsTable events={events} text={text} language={language} onNavigate={onNavigate} onDelete={onDelete} />
    </>
  );
}

function EventsTable({
  events,
  text,
  language,
  onNavigate,
  onDelete,
}: {
  events: BingoEvent[];
  text: typeof labels[Language];
  language: Language;
  onNavigate: (path: string) => void;
  onDelete?: (id: string) => void;
}) {
  if (events.length === 0) return <div className="empty-state"><div className="empty-icon">✦</div><h3>{text.noEvents}</h3><button className="button-primary" onClick={() => onNavigate('/admin/events/create')}>{text.createEvent} →</button></div>;
  const copy = getCopy(language);
  return (
    <div className="event-list">
      {events.map((item, index) => (
        <article className="event-card admin-event-card" key={item.id}>
          <div className={`event-index index-${index % 3}`}>{String(index + 1).padStart(2, '0')}</div>
          <button className="event-info event-info-button" onClick={() => onNavigate(`/admin/events/${item.id}`)}><h3>{item.name}</h3><span>{item.eventDate ? new Date(item.eventDate).toLocaleString(language === 'th' ? 'th-TH' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }) : text.eventDateToBeAnnounced}{item.location ? ` · ${item.location}` : ''}</span></button>
          <span className={`status-badge status-${item.status.toLowerCase()}`}>{copy.statuses[item.status]}</span>
          <div className="event-actions"><button onClick={() => onNavigate(`/admin/events/${item.id}`)}>{text.edit}</button>{onDelete && <button className="delete-action" onClick={() => onDelete(item.id)}>{text.delete}</button>}</div>
        </article>
      ))}
    </div>
  );
}

function EventFormView({
  copy,
  text,
  busy,
  onSubmit,
}: {
  copy: ReturnType<typeof getCopy>;
  text: typeof labels[Language];
  busy: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form className="event-form admin-inline-form" onSubmit={onSubmit}>
      <div className="form-heading"><div><span className="eyebrow">{copy.eventForm.eyebrow}</span><h2>{text.createEvent}</h2></div></div>
      <FormField label={text.eventName}><input name="name" required maxLength={160} /></FormField>
      <FormField label={text.description}><textarea name="description" rows={3} maxLength={10000} /></FormField>
      <div className="form-row"><FormField label={copy.eventForm.logo}><input name="logoUrl" type="url" maxLength={2048} /></FormField><FormField label={copy.eventForm.cover}><input name="coverUrl" type="url" maxLength={2048} /></FormField></div>
      <div className="form-row"><FormField label={text.date}><input name="eventDate" type="datetime-local" /></FormField><FormField label={text.location}><input name="location" maxLength={255} /></FormField></div>
      <FormField label={text.status}><select name="status" defaultValue="DRAFT">{(['DRAFT', 'PUBLISHED', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] as const).map((status) => <option key={status} value={status}>{copy.statuses[status]}</option>)}</select></FormField>
      <div className="form-actions"><Link className="button-secondary" href="/admin/events">{text.cancel}</Link><button className="button-primary" type="submit" disabled={busy}>{busy ? copy.eventForm.saving : text.createEvent}</button></div>
    </form>
  );
}

function EventDetailView({
  event,
  games,
  text,
  language,
  onSubmit,
  onCreateGame,
  onNavigate,
  onDeleteEvent,
}: {
  event: BingoEvent;
  games: BingoGame[];
  text: typeof labels[Language];
  language: Language;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCreateGame: () => void;
  onNavigate: (path: string) => void;
  onDeleteEvent: () => void;
}) {
  const copy = getCopy(language);
  return (
    <>
      <div className="welcome-row admin-page-title"><div><span className="eyebrow">{text.events}</span><h1>{event.name}</h1></div><div className="admin-button-row"><button className="button-secondary delete-action" onClick={onDeleteEvent}>{text.delete}</button><button className="button-primary" onClick={onCreateGame}>＋ {text.createGame}</button></div></div>
      <form className="event-form admin-inline-form" onSubmit={onSubmit}>
        <div className="form-heading"><div><span className="eyebrow">{copy.eventForm.eyebrow}</span><h2>{text.editEvent}</h2></div></div>
        <FormField label={text.eventName}><input name="name" required maxLength={160} defaultValue={event.name} /></FormField>
        <FormField label={text.description}><textarea name="description" rows={3} maxLength={10000} defaultValue={event.description ?? ''} /></FormField>
        <div className="form-row"><FormField label={copy.eventForm.logo}><input name="logoUrl" type="url" maxLength={2048} defaultValue={event.logoUrl ?? ''} /></FormField><FormField label={copy.eventForm.cover}><input name="coverUrl" type="url" maxLength={2048} defaultValue={event.coverUrl ?? ''} /></FormField></div>
        <div className="form-row"><FormField label={text.date}><input name="eventDate" type="datetime-local" defaultValue={event.eventDate ? new Date(new Date(event.eventDate).getTime() - new Date(event.eventDate).getTimezoneOffset() * 60_000).toISOString().slice(0, 16) : ''} /></FormField><FormField label={text.location}><input name="location" maxLength={255} defaultValue={event.location ?? ''} /></FormField></div>
        <FormField label={text.status}><select name="status" defaultValue={event.status}>{(['DRAFT', 'PUBLISHED', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] as const).map((status) => <option key={status} value={status}>{copy.statuses[status]}</option>)}</select></FormField>
        <div className="form-actions"><button className="button-primary" type="submit">{text.save}</button></div>
      </form>
      <div className="events-heading"><div><span className="eyebrow">{text.manageGames}</span><h2>{text.eventGames} <span>{games.length}</span></h2></div></div>
      <GameList games={games} text={text} onNavigate={onNavigate} onCreateGame={onCreateGame} />
    </>
  );
}

function GameList({
  games,
  text,
  onNavigate,
  onCreateGame,
}: {
  games: BingoGame[];
  text: typeof labels[Language];
  onNavigate: (path: string) => void;
  onCreateGame: () => void;
}) {
  if (games.length === 0) return <div className="empty-state games-empty-state"><div className="empty-icon">✧</div><div><h3>{text.createGame}</h3><p>{text.noGames}</p></div><button className="button-primary" type="button" onClick={onCreateGame}>＋ {text.createGame}</button></div>;
  return (
    <div className="game-card-grid">
      {games.map((item) => (
        <article className="game-card" key={item.id}>
          <div className="game-card-top"><span className="game-orb">✦</span><span className={`status-badge status-${item.status.toLowerCase()}`}>{item.status.replaceAll('_', ' ')}</span></div>
          <h3>{item.name}</h3><p>{item.totalRounds} {text.rounds.toLowerCase()} · {item.playerCount ?? item._count?.players ?? 0}/{item.maxPlayers} {text.playerCount.toLowerCase()}</p>
          <div className="game-card-actions"><button className="button-secondary" onClick={() => onNavigate(`/admin/games/${item.id}`)}>{text.edit}</button><button className="button-primary" onClick={() => onNavigate(`/admin/games/${item.id}/control`)}>{text.openControl}</button></div>
        </article>
      ))}
    </div>
  );
}

function GamesView({
  games,
  events,
  text,
  onNavigate,
  onCreateGame,
}: {
  games: BingoGame[];
  events: BingoEvent[];
  text: typeof labels[Language];
  onNavigate: (path: string) => void;
  onCreateGame: (eventId: string) => void;
}) {
  return (
    <>
      <div className="welcome-row admin-page-title"><div><span className="eyebrow">BINGODEE</span><h1>{text.games}</h1></div></div>
      {events.length === 0 && (
        <div className="empty-state games-empty-state">
          <div className="empty-icon">✦</div>
          <div><h3>{text.noEvents}</h3><p>{text.createEventFirst}</p></div>
          <button className="button-primary" onClick={() => onNavigate('/admin/events/create')}>＋ {text.createEvent}</button>
        </div>
      )}
      {events.map((event) => {
        const eventGames = games.filter((game) => game.eventId === event.id);
        return (
          <section className="game-section" key={event.id}>
            <div className="events-heading">
              <div><span className="eyebrow">{text.events}</span><h2>{event.name} <span>{eventGames.length}</span></h2></div>
              <div className="admin-button-row">
                <button className="button-secondary" onClick={() => onNavigate(`/admin/events/${event.id}`)}>{text.manageGames}</button>
                  <button className="button-primary" type="button" onClick={() => onCreateGame(event.id)}>＋ {text.createGame}</button>
              </div>
            </div>
            <GameList games={eventGames} text={text} onNavigate={onNavigate} onCreateGame={() => onCreateGame(event.id)} />
          </section>
        );
      })}
    </>
  );
}

function GameFields({ initial, text }: { initial: GameInput; text: typeof labels[Language] }) {
  return (
    <div className="game-fields">
      <FormField label={text.gameName}><input name="name" required maxLength={120} defaultValue={initial.name} /></FormField>
      <div className="form-row">
        <FormField label={text.maximumPlayers}><input name="maxPlayers" type="number" min={1} max={500} defaultValue={initial.maxPlayers} /></FormField>
        <FormField label={text.roundCount}><input name="totalRounds" type="number" min={1} max={10} defaultValue={initial.totalRounds} /></FormField>
      </div>
      <div className="form-row">
        <FormField label={text.grid}><select name="gridSize" defaultValue={initial.gridSize}><option value={3}>3 × 3</option><option value={4}>4 × 4</option><option value={5}>5 × 5</option></select></FormField>
        <FormField label={text.interval}><input name="drawIntervalSeconds" type="number" min={3} max={120} defaultValue={initial.drawIntervalSeconds} /></FormField>
      </div>
      <div className="form-row">
        <FormField label={text.numberRange}><div className="range-fields"><input aria-label={`${text.numberRange} ${text.minimum}`} name="numberMin" type="number" min={1} max={999} defaultValue={initial.numberMin} /><input aria-label={`${text.numberRange} ${text.maximum}`} name="numberMax" type="number" min={2} max={1000} defaultValue={initial.numberMax} /></div></FormField>
        <FormField label={text.drawMode}><select name="drawingMode" defaultValue={initial.drawingMode}><option value="MANUAL">{text.manual}</option><option value="AUTOMATIC">{text.automatic}</option></select></FormField>
      </div>
      <div className="form-row">
        <FormField label={text.cardMode}><select name="cardMode" defaultValue={initial.cardMode}><option value="FIXED_PER_GAME">{text.fixedCard}</option><option value="REGENERATE_EACH_ROUND">{text.newCard}</option></select></FormField>
        <FormField label={text.theme}><select name="theme" defaultValue={initial.theme}><option value="PURPLE_ROYAL">Purple Royal</option><option value="GOLD_CELEBRATION">Gold Celebration</option><option value="WEDDING_LUXURY">Wedding Luxury</option><option value="NEON_PARTY">Neon Party</option><option value="CORPORATE_PREMIUM">Corporate Premium</option></select></FormField>
      </div>
      <div className="form-row">
        <FormField label={text.animation}><select name="animationMode" defaultValue={initial.animationMode}><option value="STANDARD">Standard</option><option value="CINEMATIC">Cinematic</option><option value="REDUCED">Reduced motion</option></select></FormField>
        <div className="checkbox-list">
          <label><input name="freeCenter" type="checkbox" defaultChecked={initial.freeCenter} />{text.freeCenter}</label>
          <label><input name="allowMultipleWinners" type="checkbox" defaultChecked={initial.allowMultipleWinners} />{text.multipleWinners}</label>
          <label><input name="soundEnabled" type="checkbox" defaultChecked={initial.soundEnabled} />{text.sound}</label>
        </div>
      </div>
    </div>
  );
}

function GameDetailView({
  game,
  rounds,
  text,
  busy,
  joinUrl,
  qrDataUrl,
  onSubmit,
  onPublish,
  onClose,
  onRegenerate,
  onCopy,
  onQrDownload,
  onNavigate,
}: {
  game: BingoGame;
  rounds: GameRound[];
  text: typeof labels[Language];
  busy: boolean;
  joinUrl: string;
  qrDataUrl: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onPublish: () => void;
  onClose: () => void;
  onRegenerate: () => void;
  onCopy: () => void;
  onQrDownload: (type: 'png' | 'svg') => void;
  onNavigate: (path: string) => void;
}) {
  const allRoundsReady = rounds.length === game.totalRounds && rounds.every((round) => round.patterns.length > 0);
  const initial: GameInput = {
    name: game.name,
    maxPlayers: game.maxPlayers,
    totalRounds: game.totalRounds,
    gridSize: game.gridSize as 3 | 4 | 5,
    numberMin: game.numberMin,
    numberMax: game.numberMax,
    freeCenter: game.freeCenter,
    allowMultipleWinners: game.allowMultipleWinners,
    allowMultiplePatterns: game.allowMultiplePatterns,
    cardMode: game.cardMode,
    drawingMode: game.drawingMode,
    drawIntervalSeconds: game.drawIntervalSeconds,
    soundEnabled: game.soundEnabled,
    animationMode: game.animationMode,
    theme: game.theme,
  };
  return (
    <>
      <div className="welcome-row admin-page-title"><div><span className="eyebrow">{game.event?.name}</span><h1>{game.name}</h1><p className="muted">{game.playerCount}/{game.maxPlayers} {text.playerCount} · {game.totalRounds} {text.rounds}</p></div><span className={`status-badge status-${game.status.toLowerCase()}`}>{game.status.replaceAll('_', ' ')}</span></div>
      <div className="game-tools-grid">
        <form className="event-form game-settings-form" onSubmit={onSubmit}>
          <div className="form-heading"><div><span className="eyebrow">{text.settings}</span><h2>{text.gameName}</h2></div></div>
          <GameFields initial={initial} text={text} />
          <div className="form-actions"><button className="button-primary" type="submit" disabled={busy || game.status !== 'DRAFT'}>{text.save}</button></div>
        </form>
        <section className="qr-card">
          <span className="eyebrow">{game.status === 'DRAFT' ? text.qrNotReady : text.scanJoin}</span>
          {qrDataUrl ? <img className="game-qr" src={qrDataUrl} alt={text.scanJoin} /> : <div className="qr-placeholder">QR</div>}
          <label className="admin-field">{text.joinLink}<input readOnly value={joinUrl} /></label>
          <div className="qr-actions"><button className="button-secondary" onClick={onCopy}>{text.copyLink}</button><button className="button-secondary" onClick={() => onQrDownload('png')}>{text.downloadPng}</button><button className="button-secondary" onClick={() => onQrDownload('svg')}>{text.downloadSvg}</button></div>
          {game.status === 'DRAFT' && (
            <div className="qr-draft-state">
              <p>{text.draftJoinHint}</p>
              <div className="qr-actions">
                <button className="button-secondary" type="button" onClick={() => onNavigate(`/admin/games/${game.id}/patterns`)}>{text.patterns}</button>
                <button className="button-primary" type="button" onClick={onPublish} disabled={busy || !allRoundsReady}>{text.publish}</button>
              </div>
              {!allRoundsReady && <p className="qr-draft-hint">{text.patternsBeforePublish}</p>}
            </div>
          )}
          {game.status === 'DRAFT' && <button className="text-action" onClick={onRegenerate}>{text.rotateQr}</button>}
          <div className="seat-meter"><div><span>{text.playerCount}</span><strong>{game.playerCount} / {game.maxPlayers}</strong></div><progress max={game.maxPlayers} value={game.playerCount} /></div>
        </section>
      </div>
      <div className="game-card-actions game-section-actions">
        {game.status === 'REGISTRATION_OPEN' && <button className="button-secondary" onClick={onClose}>{text.closeRegistration}</button>}
        <button className="button-secondary" onClick={() => onNavigate(`/admin/games/${game.id}/patterns`)}>{text.openPatterns}</button>
        <button className="button-secondary" onClick={() => onNavigate(`/admin/games/${game.id}/rounds`)}>{text.openRounds}</button>
        <button className="button-secondary" onClick={() => onNavigate(`/admin/games/${game.id}/players`)}>{text.openPlayers}</button>
        <button className="button-secondary" onClick={() => onNavigate(`/admin/games/${game.id}/control`)}>{text.openControl}</button>
        <button className="button-secondary" onClick={() => onNavigate(`/admin/games/${game.id}/results`)}>{text.results}</button>
      </div>
      <div className="round-list">
        {rounds.map((round) => <article className="round-card" key={round.id}><div><span className="eyebrow">{text.round} {round.roundNumber}</span><h3>{round.patterns.map((pattern) => pattern.name).join(' · ') || text.selectPattern}</h3><span className={`status-badge status-${round.status.toLowerCase()}`}>{round.status}</span></div><button className="button-secondary" onClick={() => onNavigate(`/admin/games/${game.id}/patterns`)}>{text.patterns}</button></article>)}
      </div>
    </>
  );
}

function PatternsView({
  game,
  rounds,
  patterns,
  selectedRoundId,
  selectedPatternIds,
  selectedCells,
  customPatternName,
  text,
  busy,
  onRoundChange,
  onPatternToggle,
  onCellToggle,
  onNameChange,
  onAssign,
  onCreate,
  onNavigate,
}: {
  game: BingoGame;
  rounds: GameRound[];
  patterns: BingoPattern[];
  selectedRoundId: string;
  selectedPatternIds: string[];
  selectedCells: number[];
  customPatternName: string;
  text: typeof labels[Language];
  busy: boolean;
  onRoundChange: (id: string) => void;
  onPatternToggle: (id: string) => void;
  onCellToggle: (index: number) => void;
  onNameChange: (name: string) => void;
  onAssign: () => void;
  onCreate: () => void;
  onNavigate: (path: string) => void;
}) {
  const gridCells = Array.from({ length: game.gridSize ** 2 }, (_, index) => index);
  return (
    <>
      <div className="welcome-row admin-page-title"><div><span className="eyebrow">{game.name}</span><h1>{text.patterns}</h1><p className="muted">{text.patternHint}</p></div><button className="button-secondary" onClick={() => onNavigate(`/admin/games/${game.id}`)}>{text.back}</button></div>
      <section className="event-form pattern-editor">
        <div className="form-heading"><div><span className="eyebrow">{text.rounds}</span><h2>{text.selectPattern}</h2><p className="muted">{text.multiplePatternHint}</p></div><select aria-label={text.round} value={selectedRoundId} onChange={(event) => onRoundChange(event.target.value)}>{rounds.map((round) => <option key={round.id} value={round.id}>{text.round} {round.roundNumber}</option>)}</select></div>
        <div className="pattern-options">
          {patterns.map((pattern) => (
            <button
              className={`pattern-option${selectedPatternIds.includes(pattern.id) ? ' selected' : ''}`}
              key={pattern.id}
              type="button"
              aria-pressed={selectedPatternIds.includes(pattern.id)}
              onClick={() => onPatternToggle(pattern.id)}
            >
              <PatternMini cells={groupsFromPattern(pattern.cellsJson)[0] ?? []} gridSize={game.gridSize} />
              <span><strong>{pattern.name}</strong><small>{pattern.isSystem ? pattern.patternType.replaceAll('_', ' ') : 'CUSTOM'}</small></span>
              <i>{selectedPatternIds.includes(pattern.id) ? '✓' : '+'}</i>
            </button>
          ))}
        </div>
        <div className="form-actions"><button className="button-primary" disabled={busy || !selectedRoundId || selectedPatternIds.length === 0} onClick={onAssign}>{text.savePatterns}</button></div>
      </section>
      <section className="event-form custom-pattern-editor">
        <div className="form-heading"><div><span className="eyebrow">{text.customPattern}</span><h2>{text.patternHint}</h2></div></div>
        <div className="pattern-custom-layout">
          <div className="pattern-grid" style={{ '--grid-size': game.gridSize } as CSSProperties}>
            {gridCells.map((cell) => (
              <button
                className={`pattern-cell${selectedCells.includes(cell) ? ' selected' : ''}${game.freeCenter && cell === Math.floor(game.gridSize ** 2 / 2) ? ' free' : ''}`}
                key={cell}
                onClick={() => onCellToggle(cell)}
                type="button"
                aria-pressed={selectedCells.includes(cell)}
                aria-label={`${text.patternHint} ${cell + 1}`}
              >
                {game.freeCenter && cell === Math.floor(game.gridSize ** 2 / 2) ? '✦' : selectedCells.includes(cell) ? '★' : cell + 1}
              </button>
            ))}
          </div>
          <div className="pattern-custom-form">
            <FormField label={text.patternName}><input value={customPatternName} onChange={(event) => onNameChange(event.target.value)} maxLength={100} /></FormField>
            <button className="button-primary" onClick={onCreate} disabled={busy || !customPatternName.trim() || selectedCells.length === 0}>{text.addPattern}</button>
          </div>
        </div>
      </section>
    </>
  );
}

function PatternMini({ cells, gridSize }: { cells: number[]; gridSize: number }) {
  return <span className="pattern-mini" style={{ '--grid-size': gridSize } as CSSProperties}>{Array.from({ length: gridSize ** 2 }, (_, index) => <i className={cells.includes(index) ? 'selected' : ''} key={index} />)}</span>;
}

function RoundsView({
  game,
  rounds,
  text,
  onNavigate,
  onAdd,
  onAction,
}: {
  game: BingoGame;
  rounds: GameRound[];
  text: typeof labels[Language];
  onNavigate: (path: string) => void;
  onAdd: () => void;
  onAction: (id: string, action: 'start' | 'pause' | 'resume' | 'draw' | 'end' | 'reset') => void;
}) {
  return (
    <>
      <div className="welcome-row admin-page-title"><div><span className="eyebrow">{game.name}</span><h1>{text.rounds}</h1></div><div className="admin-button-row">{game.status === 'DRAFT' && <button className="button-secondary" onClick={onAdd}>＋ {text.create}</button>}<button className="button-primary" onClick={() => onNavigate(`/admin/games/${game.id}/patterns`)}>{text.patterns}</button></div></div>
      <div className="round-list">
        {rounds.map((round) => (
          <article className="round-management-card" key={round.id}>
            <div className="round-card-heading"><div><span className="eyebrow">{text.round} {round.roundNumber}</span><h2>{round.patterns.map((pattern) => pattern.name).join(' · ') || text.selectPattern}</h2></div><span className={`status-badge status-${round.status.toLowerCase()}`}>{round.status}</span></div>
            <div className="round-card-meta"><span>{text.roundStatus}: {round.status}</span><span>{text.recentNumbers}: {round.drawCount}</span></div>
            <div className="admin-button-row">
              {round.status === 'WAITING' && game.status !== 'DRAFT' && <button className="button-primary" onClick={() => onAction(round.id, 'start')}>{text.start}</button>}
              {round.status === 'ACTIVE' && <><button className="button-primary" onClick={() => onAction(round.id, 'draw')}>{text.draw}</button><button className="button-secondary" onClick={() => onAction(round.id, 'pause')}>{text.pause}</button><button className="button-secondary" onClick={() => onAction(round.id, 'end')}>{text.end}</button></>}
              {round.status === 'PAUSED' && <><button className="button-primary" onClick={() => onAction(round.id, 'resume')}>{text.resume}</button><button className="button-secondary" onClick={() => onAction(round.id, 'end')}>{text.end}</button></>}
              <button className="button-secondary" onClick={() => onAction(round.id, 'reset')}>{text.reset}</button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

function PlayersView({
  game,
  players,
  search,
  text,
  onSearch,
  onRemove,
}: {
  game: BingoGame;
  players: GamePlayer[];
  search: string;
  text: typeof labels[Language];
  onSearch: (value: string) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <>
      <div className="welcome-row admin-page-title"><div><span className="eyebrow">{game.name}</span><h1>{text.players} <span className="accent-dot">{game.playerCount}/{game.maxPlayers}</span></h1></div><input className="player-search" aria-label={text.search} placeholder={text.search} value={search} onChange={(event) => onSearch(event.target.value)} /></div>
      {players.length === 0 ? <div className="empty-state"><h3>{text.noPlayers}</h3></div> : (
        <div className="event-list player-list">
          {players.map((player, index) => (
            <article className="event-card player-row" key={player.id}>
              <div className={`event-index index-${index % 3}`}>{String(index + 1).padStart(2, '0')}</div>
              <div className="event-info"><h3>{player.displayName}</h3><span>{text.player}: {player.id.slice(-8)} · {new Date(player.joinedAt).toLocaleString()}</span></div>
              <span className={`status-badge status-${player.status.toLowerCase()}`}>{player.status}</span>
              <span className="player-card-count">{player.cards.length} {text.card}</span>
              <span className="player-card-count">{player.winners.length} {text.winners}</span>
              {game.status === 'REGISTRATION_OPEN' && <button className="text-action delete-action" onClick={() => onRemove(player.id)}>{text.removePlayer}</button>}
            </article>
          ))}
        </div>
      )}
    </>
  );
}

function ControlView({
  game,
  state,
  rounds,
  winners,
  text,
  busy,
  onAction,
  onNavigate,
}: {
  game: BingoGame;
  state: PublicGameState | null;
  rounds: GameRound[];
  winners: GameWinner[];
  text: typeof labels[Language];
  busy: boolean;
  onAction: (id: string, action: 'start' | 'pause' | 'resume' | 'draw' | 'end' | 'reset') => void;
  onNavigate: (path: string) => void;
}) {
  const round = rounds.find((item) => ['ACTIVE', 'PAUSED'].includes(item.status)) ?? rounds.find((item) => item.status === 'WAITING');
  const stateRound = state?.rounds.find((item) => item.id === round?.id);
  const latest = stateRound?.drawnNumbers[0]?.number;
  return (
    <>
      <div className="welcome-row admin-page-title"><div><span className="eyebrow">{game.event?.name}</span><h1>{game.name}</h1><p className="muted">{game.playerCount}/{game.maxPlayers} {text.playerCount} · {round ? `${text.round} ${round.roundNumber}` : text.gameStatus}</p></div><button className="button-secondary" onClick={() => onNavigate(`/display/${game.id}`)}>{text.fullscreen} ↗</button></div>
      <div className="control-stage">
        <div className={`control-number-ball${latest ? ' revealed' : ''}`}><span>{latest ? 'BINGO' : text.activeRound}</span><strong>{latest ?? '—'}</strong></div>
        <div className="control-stage-info"><span className={`status-badge status-${game.status.toLowerCase()}`}>{game.status.replaceAll('_', ' ')}</span><h2>{stateRound?.patterns.map((pattern) => pattern.name).join(' · ') || text.selectPattern}</h2><p>{text.recentNumbers}: {stateRound?.drawnNumbers.map((item) => item.number).join(' · ') || '—'}</p><p>{text.winners}: {stateRound?.winners.length ?? winners.length}</p></div>
      </div>
      <div className="control-actions">
        {round?.status === 'WAITING' && <button className="button-primary" onClick={() => onAction(round.id, 'start')} disabled={busy || game.status === 'DRAFT'}>{text.start}</button>}
        {round?.status === 'ACTIVE' && <><button className="button-primary draw-button" onClick={() => onAction(round.id, 'draw')} disabled={busy}>{text.draw} <span>✦</span></button><button className="button-secondary" onClick={() => onAction(round.id, 'pause')}>{text.pause}</button><button className="button-secondary" onClick={() => onAction(round.id, 'end')}>{text.end}</button></>}
        {round?.status === 'PAUSED' && <><button className="button-primary" onClick={() => onAction(round.id, 'resume')}>{text.resume}</button><button className="button-secondary" onClick={() => onAction(round.id, 'end')}>{text.end}</button></>}
        <button className="button-secondary" onClick={() => onNavigate(`/admin/games/${game.id}/rounds`)}>{text.rounds}</button><button className="button-secondary" onClick={() => onNavigate(`/admin/games/${game.id}/results`)}>{text.results}</button>
      </div>
      <div className="events-heading"><div><span className="eyebrow">{text.winners}</span><h2>{text.winners} <span>{stateRound?.winners.length ?? 0}</span></h2></div></div>
      <div className="winner-strip">{stateRound?.winners.map((winner) => <div className="winner-chip" key={winner.id}>♛ {winner.player.displayName}</div>)}</div>
    </>
  );
}

function ResultsView({
  game,
  winners,
  text,
  onExport,
}: {
  game: BingoGame;
  winners: GameWinner[];
  text: typeof labels[Language];
  onExport: () => void;
}) {
  return (
    <>
      <div className="welcome-row admin-page-title"><div><span className="eyebrow">{game.name}</span><h1>{text.results}</h1></div><div className="admin-button-row"><button className="button-secondary" onClick={() => window.print()}>{text.printPdf}</button><button className="button-primary" onClick={onExport}>{text.exportCsv}</button></div></div>
      {winners.length === 0 ? <div className="empty-state"><div className="empty-icon">♛</div><h3>{text.noWinners}</h3></div> : (
        <div className="winner-results">
          {winners.map((winner) => (
            <article className="winner-result-card" key={winner.id}>
              <div className="winner-result-heading"><div><span className="eyebrow">{text.round} {winner.round.roundNumber}</span><h2>♛ {winner.player.displayName}</h2><p>{winner.pattern.name} · {text.draw}: {winner.drawSequence}</p></div><span className="winner-crown">♛</span></div>
              <BingoCard numbers={winner.card.numbersJson} gridSize={game.gridSize} winning={winner.winningCellsJson} />
              <span className="muted">{text.verified}: {new Date(winner.verifiedAt).toLocaleString()}</span>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

function SettingsView({
  settings,
  organizers,
  newOrganizer,
  text,
  onSettings,
  onOrganizerChange,
  onOrganizerSubmit,
  onOrganizerStatus,
}: {
  settings: { defaultMaxPlayers: number; defaultRounds: number; defaultGridSize: 3 | 4 | 5; defaultNumberMin: number; defaultNumberMax: number };
  organizers: Array<{ id: string; name: string; email: string; status: string; createdAt: string; _count: { events: number } }>;
  newOrganizer: { name: string; email: string; password: string };
  text: typeof labels[Language];
  onSettings: (event: FormEvent<HTMLFormElement>) => void;
  onOrganizerChange: (value: { name: string; email: string; password: string }) => void;
  onOrganizerSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onOrganizerStatus: (id: string, status: string) => void;
}) {
  return (
    <>
      <div className="welcome-row admin-page-title"><div><span className="eyebrow">SUPER ADMIN</span><h1>{text.settings}</h1></div></div>
      <form className="event-form settings-form" onSubmit={onSettings}>
        <div className="form-heading"><div><span className="eyebrow">{text.games}</span><h2>{text.saveSettings}</h2></div></div>
        <div className="form-row"><FormField label={text.maxDefault}><input name="defaultMaxPlayers" type="number" min={1} max={500} defaultValue={settings.defaultMaxPlayers} /></FormField><FormField label={text.roundsDefault}><input name="defaultRounds" type="number" min={1} max={10} defaultValue={settings.defaultRounds} /></FormField></div>
        <div className="form-row"><FormField label={text.gridDefault}><select name="defaultGridSize" defaultValue={settings.defaultGridSize}><option value={3}>3 × 3</option><option value={4}>4 × 4</option><option value={5}>5 × 5</option></select></FormField><FormField label={text.rangeDefault}><div className="range-fields"><input name="defaultNumberMin" type="number" min={1} max={999} defaultValue={settings.defaultNumberMin} /><input name="defaultNumberMax" type="number" min={2} max={1000} defaultValue={settings.defaultNumberMax} /></div></FormField></div>
        <div className="form-actions"><button className="button-primary" type="submit">{text.saveSettings}</button></div>
      </form>
      <div className="events-heading"><div><span className="eyebrow">RBAC</span><h2>{text.organizers}</h2></div></div>
      <form className="event-form organizer-form" onSubmit={onOrganizerSubmit}>
        <FormField label={text.organizerName}><input required value={newOrganizer.name} onChange={(event) => onOrganizerChange({ ...newOrganizer, name: event.target.value })} /></FormField>
        <div className="form-row"><FormField label={text.email}><input type="email" required value={newOrganizer.email} onChange={(event) => onOrganizerChange({ ...newOrganizer, email: event.target.value })} /></FormField><FormField label={text.organizerPassword}><input type="password" minLength={12} required value={newOrganizer.password} onChange={(event) => onOrganizerChange({ ...newOrganizer, password: event.target.value })} /></FormField></div>
        <div className="form-actions"><button className="button-primary" type="submit">{text.addOrganizer}</button></div>
      </form>
      <div className="event-list">
        {organizers.map((organizer) => <article className="event-card" key={organizer.id}><div className="avatar">{organizer.name.slice(0, 1).toUpperCase()}</div><div className="event-info"><h3>{organizer.name}</h3><span>{organizer.email} · {organizer._count.events} {text.events}</span></div><span className={`status-badge status-${organizer.status.toLowerCase()}`}>{organizer.status}</span><button className="button-secondary" onClick={() => onOrganizerStatus(organizer.id, organizer.status)}>{organizer.status === 'ACTIVE' ? text.disable : text.enable}</button></article>)}
      </div>
    </>
  );
}

export function JoinScreen({
  token,
  language,
  theme,
  onSubmit,
  onLoadError,
  busy,
  error,
}: {
  token: string;
  language: Language;
  theme: Theme;
  onSubmit: (event: FormEvent<HTMLFormElement>, token: string) => void;
  onLoadError: (message: string) => void;
  busy: boolean;
  error: string;
}) {
  const text = labels[language];
  const [info, setInfo] = useState<Awaited<ReturnType<typeof getJoinInfo>>['data'] | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let mounted = true;
    getJoinInfo(token).then((result) => { if (mounted) setInfo(result.data); })
      .catch((loadError: unknown) => { if (mounted) { setInfo(null); onLoadError(readableError(loadError, language)); } })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [token, language, onLoadError]);
  if (loading) return <main className={`center-screen theme-${theme}`}><div className="loader" /><span>{text.loading}</span></main>;
  if (!info) return <main className={`public-game-shell theme-${theme}`}><div className="public-panel"><span className="eyebrow">BINGODEE</span><h1>{error || (language === 'th' ? 'ไม่พบเกมนี้' : 'Game not found')}</h1><Link className="button-primary" href="/">{text.back}</Link></div></main>;
  return (
    <main className={`public-game-shell theme-${theme}`}>
      <section className="join-panel">
        {info.event.coverUrl && <img className="join-cover" src={info.event.coverUrl} alt="" />}
        {info.event.logoUrl && <img className="join-logo" src={info.event.logoUrl} alt="" />}
        <span className="eyebrow">{info.event.name}</span><h1>{info.name}</h1>
        <p>{info.event.description}</p>
        <div className="join-count"><span>{text.playerCount}</span><strong>{info.playerCount} / {info.maxPlayers}</strong><progress max={info.maxPlayers} value={info.playerCount} /></div>
        {error && <div className="alert" role="alert">{error}</div>}
        {info.status === 'REGISTRATION_OPEN' && info.remainingSeats > 0
          ? <form className="join-form" onSubmit={(event) => onSubmit(event, token)}><FormField label={language === 'th' ? 'ชื่อที่ใช้ในเกม' : 'Display name'}><input name="displayName" required maxLength={120} autoComplete="nickname" /></FormField><button className="button-primary full-width" type="submit" disabled={busy}>{busy ? text.loading : language === 'th' ? 'เข้าร่วมเกม' : 'Join the game'}<span>→</span></button></form>
          : <div className="alert" role="status">{info.status === 'REGISTRATION_OPEN' ? (language === 'th' ? 'ผู้เล่นครบจำนวนแล้ว' : 'The game is full') : (language === 'th' ? 'เกมยังไม่เปิดรับสมัคร' : 'Registration is closed')}</div>}
      </section>
      <div className="public-floating-ball">✦</div>
    </main>
  );
}

export function PlayerRoom({
  gameId,
  showCard,
  language,
  theme,
  error,
  notice,
  setError,
  setNotice,
  onClaim,
}: {
  gameId: string;
  showCard: boolean;
  language: Language;
  theme: Theme;
  error: string;
  notice: string;
  setError: (message: string) => void;
  setNotice: (message: string) => void;
  onClaim: (state: PlayerGameState) => void;
}) {
  const text = labels[language];
  const [state, setState] = useState<PlayerGameState | null>(null);
  const [loading, setLoading] = useState(true);
  const [sound, setSound] = useState(false);
  const soundRef = useRef(sound);
  const [reveal, setReveal] = useState<number | null>(null);
  const [countdown, setCountdown] = useState<number | 'GO!' | null>(null);
  const [connected, setConnected] = useState(false);
  useEffect(() => { soundRef.current = sound; }, [sound]);
  useEffect(() => {
    let mounted = true;
    const token = window.sessionStorage.getItem(`bingo-live-player-${gameId}`);
    const countdownTimers: number[] = [];
    let socket: ReturnType<typeof connectGameSocket> | null = null;
    getPlayerGameState(gameId)
      .then((result) => {
        if (!mounted) return;
        setState(result.data);
        if (!token) return;
        socket = connectGameSocket(gameId, 'player', { playerToken: token });
        socket.on('connect', () => setConnected(true));
        socket.on('disconnect', () => setConnected(false));
        socket.on('game:state', (nextState: PublicGameState) => {
          setState((current) => current ? { ...current, game: nextState } : current);
        });
        socket.on('round:started', () => {
          countdownTimers.push(...triggerCountdown(setCountdown));
          getPlayerGameState(gameId)
            .then((nextState) => { if (mounted) setState(nextState.data); })
            .catch((loadError: unknown) => { if (mounted) setError(readableError(loadError, language)); });
        });
        socket.on('number:drawn', (draw: { number: number }) => {
          setReveal(draw.number);
          window.setTimeout(() => setReveal(null), 1800);
          if (soundRef.current) playTone();
          setState((current) => {
            if (!current?.card) return current;
            const marks = new Map(current.card.marks.map((mark) => [mark.cellIndex, mark]));
            current.card.numbersJson.forEach((value, cellIndex) => {
              if (value === draw.number) marks.set(cellIndex, { cellIndex, number: draw.number });
            });
            return { ...current, card: { ...current.card, marks: [...marks.values()] } };
          });
        });
        socket.on('winner:revealed', () => setNotice(text.claimVerified));
      })
      .catch((loadError: unknown) => {
        if (mounted) setError(readableError(loadError, language));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
      countdownTimers.forEach((timer) => window.clearTimeout(timer));
      socket?.disconnect();
    };
  }, [gameId, language, setError, setNotice, text.claimVerified]);
  if (loading) return <main className={`center-screen theme-${theme}`}><div className="loader" /><span>{text.loading}</span></main>;
  if (!state) return <main className={`public-game-shell theme-${theme}`}><div className="public-panel"><span className="eyebrow">BINGODEE</span><h1>{text.unauthorized}</h1><Link className="button-primary" href="/">{text.back}</Link></div></main>;
  const round = state.game.rounds.find((item) => item.id === state.activeRoundId) ?? state.game.rounds[0];
  const marked = state.card?.marks.map((mark) => mark.cellIndex) ?? [];
  const drawn = round?.drawnNumbers.map((item) => item.number) ?? [];
  const matchedCount = state.card?.marks.filter((mark) => state.card?.numbersJson[mark.cellIndex] !== null).length ?? 0;
  const cardProgressMax = state.card?.numbersJson.filter((number) => number !== null).length ?? 0;
  return (
    <main className={`player-shell theme-${theme} theme-${state.game.theme.toLowerCase().replaceAll('_', '-')}`}>
      <header className="player-topbar"><Link className="brand" href="/"><span className="brand-mark">B</span><span>BINGO<span className="brand-light">DEE</span></span></Link><div><span className={`connection-dot${connected ? ' online' : ''}`} /><span>{connected ? 'LIVE' : text.connectionLabel}</span><button className="sound-switch" onClick={() => setSound((value) => !value)}>{sound ? '♪' : '🔇'}</button></div></header>
      <section className="player-heading"><span className="eyebrow">{state.game.event.name}</span><h1>{state.game.name}</h1><p>{text.round} {round?.roundNumber ?? '—'} · {round?.status ?? state.game.status.replaceAll('_', ' ')}</p></section>
      {error && <div className="alert" role="alert">{error}</div>}{notice && <div className="winner-toast" role="status">♛ {notice}</div>}
      {reveal !== null && <div className="cinematic-reveal"><div className="reveal-ball"><span>{bingoLetter(reveal)}</span><strong>{reveal}</strong></div></div>}
      <div className={`player-game-layout${showCard ? ' card-focus' : ''}`}>
        <section className="player-card-panel"><div className="player-card-title"><div><span className="eyebrow">{text.card} #{state.card?.cardNumber}</span><h2>{language === 'th' ? 'บัตรบิงโกของคุณ' : 'Your Bingo card'}</h2></div><Link href={`/player/${gameId}/card`} className="text-action">{text.fullscreen} ↗</Link></div>
          {state.card && <BingoCard numbers={state.card.numbersJson} gridSize={state.card.gridSize} marked={marked} />}
          <div className="card-progress"><span>{text.progress}</span><strong>{matchedCount} / {cardProgressMax}</strong><progress max={cardProgressMax || 1} value={matchedCount} /></div>
          <button className="bingo-claim-button" onClick={() => onClaim(state)} disabled={round?.status !== 'ACTIVE'}><span>✦</span>{text.bingo}<small>{language === 'th' ? 'กดเพื่อให้ระบบตรวจสอบ' : 'Tap to verify your card'}</small></button>
        </section>
        <aside className="player-status-panel"><div className="number-ball-small">{drawn[0] ?? '—'}</div><span className="eyebrow">{text.recentNumbers}</span><div className="draw-history">{drawn.slice(0, 15).map((number, index) => <span className={index === 0 ? 'recent' : ''} key={`${number}-${index}`}>{number}</span>)}</div><div className="player-progress"><span>{text.playerCount}</span><strong>{state.game.playerCount}/{state.game.maxPlayers}</strong></div><div className="game-status-pill">{state.game.status.replaceAll('_', ' ')}</div></aside>
      </div>
      {showCard && <div className="player-card-back"><Link href={`/player/${gameId}`}>← {text.back}</Link></div>}
      {countdown !== null && <div className="game-countdown" role="status" aria-live="assertive"><span>{countdown === 'GO!' ? '✦' : text.activeRound}</span><strong>{countdown}</strong></div>}
    </main>
  );
}

function bingoLetter(number: number) {
  if (number <= 15) return 'B';
  if (number <= 30) return 'I';
  if (number <= 45) return 'N';
  if (number <= 60) return 'G';
  return 'O';
}

function triggerCountdown(setCountdown: (value: number | 'GO!' | null) => void) {
  const steps: Array<number | 'GO!' | null> = [3, 2, 1, 'GO!', null];
  return steps.map((value, index) => window.setTimeout(
    () => setCountdown(value),
    index * 750,
  ));
}

function playTone() {
  const AudioContextConstructor = window.AudioContext;
  if (!AudioContextConstructor) return;
  const context = new AudioContextConstructor();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.value = 660;
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.15, context.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.35);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.36);
  oscillator.onended = () => { context.close(); };
}

export function ProjectorScreen({
  gameId,
  winnersOnly,
  language,
  theme,
}: {
  gameId: string;
  winnersOnly: boolean;
  language: Language;
  theme: Theme;
}) {
  const text = labels[language];
  const [state, setState] = useState<PublicGameState | null>(null);
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(false);
  const [reveal, setReveal] = useState<number | null>(null);
  const [countdown, setCountdown] = useState<number | 'GO!' | null>(null);
  const [sound, setSound] = useState(false);
  const soundRef = useRef(sound);
  useEffect(() => { soundRef.current = sound; }, [sound]);
  useEffect(() => {
    let mounted = true;
    const countdownTimers: number[] = [];
    let socket: ReturnType<typeof connectGameSocket> | null = null;
    getPublicGameState(gameId)
      .then((result) => {
        if (!mounted) return;
        setState(result.data);
        socket = connectGameSocket(gameId, 'display');
        socket.on('connect', () => setConnected(true));
        socket.on('disconnect', () => setConnected(false));
        socket.on('game:state', (nextState: PublicGameState) => setState(nextState));
        socket.on('round:started', () => {
          countdownTimers.push(...triggerCountdown(setCountdown));
        });
        socket.on('number:drawn', (draw: { number: number }) => {
          setReveal(draw.number);
          window.setTimeout(() => setReveal(null), 2200);
          if (soundRef.current) playTone();
        });
      })
      .catch((loadError: unknown) => {
        if (mounted) setError(readableError(loadError, language));
      });
    return () => {
      mounted = false;
      countdownTimers.forEach((timer) => window.clearTimeout(timer));
      socket?.disconnect();
    };
  }, [gameId, language]);
  const activeRound = state?.rounds.find((round) => ['ACTIVE', 'PAUSED'].includes(round.status)) ?? state?.rounds[state.rounds.length - 1];
  const currentNumber = reveal ?? activeRound?.drawnNumbers[0]?.number ?? null;
  const winners = state?.rounds.flatMap((round) => round.winners.map((winner) => ({ ...winner, roundNumber: round.roundNumber }))) ?? [];
  if (winnersOnly) {
    return (
      <main className={`winner-display theme-${theme}`}>
        <div className="winner-display-header"><span className="eyebrow">{state?.event.name ?? 'BINGODEE'}</span><h1>{text.winners}</h1><span>{winners.length} {text.winners}</span></div>
        <div className="winner-display-grid">
          {winners.map((winner) => <article className="winner-display-card" key={winner.id}><div className="winner-crown">♛</div><span className="eyebrow">{text.round} {winner.roundNumber} · {winner.pattern.name}</span><h2>{winner.player.displayName}</h2><BingoCard numbers={winner.card.numbersJson} gridSize={state?.gridSize ?? 5} winning={winner.winningCells} /></article>)}
          {!winners.length && <div className="winner-waiting"><span>✦</span><h2>{language === 'th' ? 'เตรียมลุ้นผู้ชนะ' : 'The winners are yet to be revealed'}</h2><p>{state?.name}</p></div>}
        </div>
      </main>
    );
  }
  return (
    <main className={`projector-shell theme-${theme} theme-${state?.theme.toLowerCase().replaceAll('_', '-') ?? ''}`}>
      <header className="projector-toolbar"><Link className="brand" href="/"><span className="brand-mark">B</span><span>BINGO<span className="brand-light">DEE</span></span></Link><span>{state?.event.name ?? 'BINGODEE'}</span><div><span className={`connection-dot${connected ? ' online' : ''}`} />{connected ? 'LIVE' : text.connectionLabel}<button className="sound-switch" onClick={() => setSound((value) => !value)}>{sound ? '♪' : '🔇'}</button><button className="sound-switch" onClick={() => document.documentElement.requestFullscreen()}>{text.fullscreen}</button></div></header>
      {error && <div className="alert" role="alert">{error}</div>}
      {winners.length > 0 && <div className="projector-winner-banner"><span>♛</span><div><span className="eyebrow">{text.winner}</span><strong>{winners.map((winner) => winner.player.displayName).join(' · ')}</strong></div><Link href={`/display/${gameId}/winners`}>{text.results} →</Link></div>}
      <section className="projector-main">
        <aside className="projector-round-info"><span className="eyebrow">{text.activeRound}</span><strong>{activeRound?.roundNumber ?? '—'} / {state?.totalRounds ?? '—'}</strong><div className="projector-pattern">{activeRound?.patterns.map((pattern) => <span key={pattern.id}>{pattern.name}</span>)}</div><span className={`status-badge status-${activeRound?.status.toLowerCase() ?? 'draft'}`}>{activeRound?.status ?? state?.status}</span></aside>
        <div className={`projector-number-ball${reveal !== null ? ' number-exploding' : ''}`}><span>{currentNumber === null ? 'BINGODEE' : bingoLetter(currentNumber)}</span><strong>{currentNumber ?? '✦'}</strong></div>
        <aside className="projector-history"><span className="eyebrow">{text.recentNumbers}</span><div className="projector-history-grid">{activeRound?.drawnNumbers.slice(0, 15).map((item, index) => <span className={index === 0 ? 'current' : ''} key={item.sequence}>{item.number}</span>)}</div><div className="projector-player-count"><span>{text.playerCount}</span><strong>{state?.playerCount ?? 0}<small> / {state?.maxPlayers ?? 0}</small></strong></div></aside>
      </section>
      <footer className="projector-footer"><span>{state?.event.location ?? text.topWorkspace}</span><Link href={`/display/${gameId}/winners`}>{text.winners} ↗</Link><span>{text.footer}</span></footer>
      {reveal !== null && <div className="projector-reveal"><span>{bingoLetter(reveal)}</span><strong>{reveal}</strong></div>}
      {countdown !== null && <div className="game-countdown projector-countdown" role="status" aria-live="assertive"><span>{countdown === 'GO!' ? '✦' : text.activeRound}</span><strong>{countdown}</strong></div>}
    </main>
  );
}
