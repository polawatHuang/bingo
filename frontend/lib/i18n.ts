import type { EventStatus } from './api';

export type Language = 'th' | 'en';
export type Theme = 'dark' | 'light';

export const LANGUAGE_STORAGE_KEY = 'bingo-live-language';
export const THEME_STORAGE_KEY = 'bingo-live-theme';
const PREFERENCE_CHANGE_EVENT = 'bingo-live-preference-change';

export interface Copy {
  languageLabel: string;
  loading: string;
  languageGroup: string;
  lightTheme: string;
  darkTheme: string;
  login: {
    eyebrow: string;
    headlineFirst: string;
    headlineSecond: string;
    description: string;
    email: string;
    password: string;
    submit: string;
    submitting: string;
    tagline: string;
    experienceLabel: string;
    experienceLineFirst: string;
    experienceLineSecond: string;
  };
  eventForm: {
    eyebrow: string;
    edit: string;
    create: string;
    close: string;
    name: string;
    namePlaceholder: string;
    description: string;
    descriptionPlaceholder: string;
    logo: string;
    logoPlaceholder: string;
    cover: string;
    coverPlaceholder: string;
    date: string;
    location: string;
    locationPlaceholder: string;
    status: string;
    cancel: string;
    save: string;
    saving: string;
  };
  sidebar: {
    workspace: string;
    events: string;
    superAdmin: string;
    organizer: string;
    signOut: string;
  };
  topbar: {
    workspace: string;
    operational: string;
  };
  dashboard: {
    eyebrow: string;
    headlineFirst: string;
    headlineSecond: string;
    description: string;
    newEvent: string;
    totalEvents: string;
    totalFoot: string;
    upcoming: string;
    upcomingFoot: string;
    letsPlay: string;
    playFoot: string;
    management: string;
    events: string;
    listHint: string;
    emptyTitle: string;
    emptyDescription: string;
    createFirst: string;
    dateToBeAnnounced: string;
    deleteConfirmation: string;
    edit: string;
    delete: string;
  };
  statuses: Record<EventStatus, string>;
  errors: {
    unexpected: string;
    requestFailed: string;
  };
}

const copy: Record<Language, Copy> = {
  th: {
    languageLabel: 'ภาษา',
    loading: 'กำลังเตรียมพื้นที่ทำงาน…',
    languageGroup: 'เลือกภาษา',
    lightTheme: 'ธีมสว่าง',
    darkTheme: 'ธีมมืด',
    login: {
      eyebrow: 'พื้นที่ผู้จัดงาน',
      headlineFirst: 'เปลี่ยนทุกงาน',
      headlineSecond: 'ให้เป็นช่วงเวลาพิเศษ',
      description: 'เข้าสู่ระบบเพื่อสร้างอีเวนต์และพาทุกคนมาร่วมสนุก',
      email: 'อีเมล',
      password: 'รหัสผ่าน',
      submit: 'เข้าสู่แดชบอร์ด',
      submitting: 'กำลังเข้าสู่ระบบ…',
      tagline: 'ทุกอีเวนต์ของคุณ พร้อมสร้างความทรงจำที่น่าประทับใจ',
      experienceLabel: '01 / ประสบการณ์',
      experienceLineFirst: 'เปลี่ยนทุกการรวมตัว',
      experienceLineSecond: 'ให้เป็นเกมไนต์',
    },
    eventForm: {
      eyebrow: 'รายละเอียดอีเวนต์',
      edit: 'แก้ไขอีเวนต์',
      create: 'สร้างอีเวนต์',
      close: 'ปิดแบบฟอร์ม',
      name: 'ชื่ออีเวนต์',
      namePlaceholder: 'เช่น งานฉลองประจำปี',
      description: 'รายละเอียด',
      descriptionPlaceholder: 'บอกเล่าว่าแขกจะได้พบกับอะไร',
      logo: 'ลิงก์โลโก้อีเวนต์',
      logoPlaceholder: 'https://…',
      cover: 'ลิงก์ภาพหน้าปก',
      coverPlaceholder: 'https://…',
      date: 'วันและเวลา',
      location: 'สถานที่',
      locationPlaceholder: 'สถานที่จัดงานหรือออนไลน์',
      status: 'สถานะ',
      cancel: 'ยกเลิก',
      save: 'บันทึกอีเวนต์',
      saving: 'กำลังบันทึก…',
    },
    sidebar: {
      workspace: 'พื้นที่ทำงาน',
      events: 'อีเวนต์',
      superAdmin: 'ผู้ดูแลระบบสูงสุด',
      organizer: 'ผู้จัดงาน',
      signOut: 'ออกจากระบบ',
    },
    topbar: {
      workspace: 'พื้นที่ทำงาน',
      operational: 'ระบบพร้อมใช้งาน',
    },
    dashboard: {
      eyebrow: 'พื้นที่จัดการอีเวนต์',
      headlineFirst: 'เริ่มต้นช่วงเวลาดีๆ',
      headlineSecond: 'ได้ที่นี่',
      description: 'สร้างอีเวนต์ ชวนทุกคน แล้วเริ่มสนุกไปด้วยกัน',
      newEvent: 'อีเวนต์ใหม่',
      totalEvents: 'อีเวนต์ทั้งหมด',
      totalFoot: 'ในพื้นที่ทำงานของคุณ',
      upcoming: 'อีเวนต์ที่กำลังจะมาถึง',
      upcomingFoot: 'พร้อมเริ่มต้นความสนุก',
      letsPlay: 'พร้อมเล่นหรือยัง',
      playFoot: 'ค่ำคืนที่น่าจดจำรออยู่',
      management: 'จัดการอีเวนต์',
      events: 'อีเวนต์ของคุณ',
      listHint: 'ทั้งหมด · เรียงตามวันที่',
      emptyTitle: 'เวทีนี้พร้อมแล้ว',
      emptyDescription: 'สร้างอีเวนต์แรก แล้วเริ่มต้นประสบการณ์ที่แขกของคุณจะจดจำ',
      createFirst: 'สร้างอีเวนต์แรก',
      dateToBeAnnounced: 'ยังไม่กำหนดวัน',
      deleteConfirmation: 'ต้องการลบอีเวนต์นี้หรือไม่? อีเวนต์ที่มีประวัติเกมจะไม่สามารถลบได้',
      edit: 'แก้ไข',
      delete: 'ลบ',
    },
    statuses: {
      DRAFT: 'ฉบับร่าง',
      PUBLISHED: 'เผยแพร่แล้ว',
      REGISTRATION_OPEN: 'เปิดรับสมัคร',
      REGISTRATION_CLOSED: 'ปิดรับสมัคร',
      IN_PROGRESS: 'กำลังดำเนินงาน',
      COMPLETED: 'เสร็จสิ้น',
      CANCELLED: 'ยกเลิก',
    },
    errors: {
      unexpected: 'เกิดข้อผิดพลาดที่ไม่คาดคิด',
      requestFailed: 'ทำรายการไม่สำเร็จ กรุณาลองอีกครั้ง',
    },
  },
  en: {
    languageLabel: 'Language',
    loading: 'Preparing your workspace…',
    languageGroup: 'Choose language',
    lightTheme: 'Light theme',
    darkTheme: 'Dark theme',
    login: {
      eyebrow: 'Organizer console',
      headlineFirst: 'Make it a',
      headlineSecond: 'moment.',
      description: 'Sign in to create events and bring your guests into the game.',
      email: 'Email address',
      password: 'Password',
      submit: 'Sign in to dashboard',
      submitting: 'Signing in…',
      tagline: 'Your events. Your stage. One unforgettable game.',
      experienceLabel: '01 / THE EXPERIENCE',
      experienceLineFirst: 'Turn every gathering',
      experienceLineSecond: 'into game night.',
    },
    eventForm: {
      eyebrow: 'Event details',
      edit: 'Edit event',
      create: 'Create an event',
      close: 'Close form',
      name: 'Event name',
      namePlaceholder: 'e.g. Annual celebration',
      description: 'Description',
      descriptionPlaceholder: 'Tell guests what to expect',
      logo: 'Event logo URL',
      logoPlaceholder: 'https://…',
      cover: 'Cover image URL',
      coverPlaceholder: 'https://…',
      date: 'Date and time',
      location: 'Location',
      locationPlaceholder: 'Venue or online',
      status: 'Status',
      cancel: 'Cancel',
      save: 'Save event',
      saving: 'Saving…',
    },
    sidebar: {
      workspace: 'Workspace',
      events: 'Events',
      superAdmin: 'Super admin',
      organizer: 'Organizer',
      signOut: 'Sign out',
    },
    topbar: {
      workspace: 'Workspace',
      operational: 'System operational',
    },
    dashboard: {
      eyebrow: 'Your event studio',
      headlineFirst: 'Good things',
      headlineSecond: 'start here.',
      description: 'Create an event, invite your crowd, and let the numbers roll.',
      newEvent: 'New event',
      totalEvents: 'Total events',
      totalFoot: 'Across your workspace',
      upcoming: 'Upcoming',
      upcomingFoot: 'Ready for the spotlight',
      letsPlay: 'Let’s play',
      playFoot: 'Your next great night awaits',
      management: 'Event management',
      events: 'Your events',
      listHint: 'All events · Sorted by date',
      emptyTitle: 'The stage is yours.',
      emptyDescription: 'Create your first event and start building an experience your guests will remember.',
      createFirst: 'Create your first event',
      dateToBeAnnounced: 'Date to be announced',
      deleteConfirmation: 'Delete this event? Events connected to game history cannot be deleted.',
      edit: 'Edit',
      delete: 'Delete',
    },
    statuses: {
      DRAFT: 'Draft',
      PUBLISHED: 'Published',
      REGISTRATION_OPEN: 'Registration open',
      REGISTRATION_CLOSED: 'Registration closed',
      IN_PROGRESS: 'In progress',
      COMPLETED: 'Completed',
      CANCELLED: 'Cancelled',
    },
    errors: {
      unexpected: 'An unexpected error occurred.',
      requestFailed: 'The request failed. Please try again.',
    },
  },
};

const apiErrors: Record<string, Record<Language, string>> = {
  VALIDATION_ERROR: {
    th: 'ข้อมูลที่กรอกไม่ถูกต้อง กรุณาตรวจสอบแล้วลองอีกครั้ง',
    en: 'Some information is invalid. Check it and try again.',
  },
  UNAUTHENTICATED: {
    th: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง',
    en: 'Your session has expired. Please sign in again.',
  },
  INVALID_CREDENTIALS: {
    th: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
    en: 'Email or password is incorrect.',
  },
  FORBIDDEN: {
    th: 'คุณไม่มีสิทธิ์ดำเนินการนี้',
    en: 'You do not have permission to do this.',
  },
  NOT_FOUND: {
    th: 'ไม่พบข้อมูลที่ต้องการ',
    en: 'The requested item could not be found.',
  },
  GAME_NOT_OPEN: {
    th: 'เกมนี้ยังไม่เปิดรับสมัคร ผู้จัดต้องกด “เปิดรับผู้เล่น” ก่อนจึงจะเข้าร่วมได้',
    en: 'This game is not open for registration yet. Ask the organizer to open registration before joining.',
  },
  CONFLICT: {
    th: 'ไม่สามารถบันทึกได้ เนื่องจากข้อมูลมีการเปลี่ยนแปลงหรือถูกใช้งานอยู่',
    en: 'This item cannot be changed because it is in use or has changed.',
  },
  RATE_LIMITED: {
    th: 'มีคำขอมากเกินไป กรุณารอสักครู่แล้วลองอีกครั้ง',
    en: 'Too many requests. Please wait and try again.',
  },
  FORBIDDEN_ORIGIN: {
    th: 'ไม่อนุญาตให้ส่งคำขอจากแหล่งนี้',
    en: 'Requests from this origin are not allowed.',
  },
  INVALID_JSON: {
    th: 'รูปแบบข้อมูลไม่ถูกต้อง',
    en: 'The request body is not valid JSON.',
  },
  INTERNAL_SERVER_ERROR: {
    th: 'ระบบขัดข้องชั่วคราว กรุณาลองใหม่อีกครั้ง',
    en: 'A server error occurred. Please try again.',
  },
};

export function getCopy(language: Language): Copy {
  return copy[language];
}

export function readSavedLanguage(): Language {
  if (typeof window === 'undefined') return 'th';
  return window.localStorage.getItem(LANGUAGE_STORAGE_KEY) === 'en' ? 'en' : 'th';
}

export function saveLanguage(language: Language): void {
  window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  window.dispatchEvent(new Event(PREFERENCE_CHANGE_EVENT));
}

export function readSavedTheme(): Theme {
  if (typeof window === 'undefined') return 'dark';
  return window.localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
}

export function saveTheme(theme: Theme): void {
  window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  window.dispatchEvent(new Event(PREFERENCE_CHANGE_EVENT));
}

export function subscribeToPreferenceChanges(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', onChange);
  window.addEventListener(PREFERENCE_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(PREFERENCE_CHANGE_EVENT, onChange);
  };
}

export function translateApiError(code: string | undefined, language: Language): string {
  return (code && apiErrors[code]?.[language]) || getCopy(language).errors.requestFailed;
}
