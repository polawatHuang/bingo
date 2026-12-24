"use client";

import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import {
  readSavedLanguage,
  readSavedTheme,
  saveLanguage,
  saveTheme,
  subscribeToPreferenceChanges,
  type Language,
  type Theme,
} from '../lib/i18n';

const landingCopy = {
  th: {
    eyebrow: 'BINGO LIVE · INTERACTIVE GAME SHOW',
    headline: 'เปลี่ยนทุกงาน',
    headlineAccent: 'ให้เป็นช่วงเวลาที่น่าจดจำ',
    description: 'สร้างเกมบิงโกสดสำหรับงานของคุณ ให้แขกสแกน QR แล้วร่วมสนุกได้ทันที',
    create: 'เริ่มสร้างเกม',
    explore: 'ดูวิธีเล่น',
    live: 'เกมสด · ผู้เล่นสูงสุด 500 คน',
    how: 'สนุกด้วยกันได้ใน 3 ขั้นตอน',
    scan: 'สแกน QR Code',
    scanText: 'เปิดเกมบนมือถือได้ทันที ไม่ต้องติดตั้งแอป',
    play: 'เล่นพร้อมกัน',
    playText: 'รับบัตรบิงโก แล้วติดตามเลขที่ออกแบบเรียลไทม์',
    celebrate: 'ฉลองผู้ชนะ',
    celebrateText: 'ลุ้นไปพร้อมกันบนจอใหญ่ พร้อมประกาศผู้ชนะสุดตื่นตา',
    footer: 'PLAY TOGETHER. WIN TOGETHER.',
    light: 'ธีมสว่าง',
    dark: 'ธีมมืด',
    language: 'ภาษา',
  },
  en: {
    eyebrow: 'BINGO LIVE · INTERACTIVE GAME SHOW',
    headline: 'Make every event',
    headlineAccent: 'a moment to remember.',
    description: 'Create a live Bingo game for your event. Guests scan a QR code and play instantly.',
    create: 'Create your game',
    explore: 'See how it works',
    live: 'Live games · Up to 500 players',
    how: 'Three steps to play together',
    scan: 'Scan the QR code',
    scanText: 'Open the game on any phone. No app installation required.',
    play: 'Play in sync',
    playText: 'Get a Bingo card and follow every number as it is drawn live.',
    celebrate: 'Celebrate winners',
    celebrateText: 'Build suspense on the big screen and reveal winners in style.',
    footer: 'PLAY TOGETHER. WIN TOGETHER.',
    light: 'Light theme',
    dark: 'Dark theme',
    language: 'Language',
  },
} satisfies Record<Language, Record<string, string>>;

function serverLanguage(): Language {
  return 'th';
}

function serverTheme(): Theme {
  return 'dark';
}

export default function LandingPage() {
  const language = useSyncExternalStore(subscribeToPreferenceChanges, readSavedLanguage, serverLanguage);
  const theme = useSyncExternalStore(subscribeToPreferenceChanges, readSavedTheme, serverTheme);
  const text = landingCopy[language];

  return (
    <main className={`landing-page theme-${theme}`}>
      <header className="landing-header">
        <Link className="brand" href="/" aria-label="BINGO LIVE">
          <span className="brand-mark">B</span>
          <span>BINGO<span className="brand-light">LIVE</span></span>
        </Link>
        <nav className="landing-tools" aria-label="Preferences">
          <button className="theme-toggle" type="button" onClick={() => saveTheme(theme === 'dark' ? 'light' : 'dark')}>
            <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
            <span>{theme === 'dark' ? text.light : text.dark}</span>
          </button>
          <div className="language-control" role="group" aria-label={text.language}>
            <span className="language-label">{text.language}</span>
            {(['th', 'en'] as const).map((option) => (
              <button
                className={`language-option${language === option ? ' selected' : ''}`}
                key={option}
                type="button"
                aria-pressed={language === option}
                onClick={() => saveLanguage(option)}
              >
                {option.toUpperCase()}
              </button>
            ))}
          </div>
          <Link className="button-primary landing-header-cta" href="/admin/login">{text.create}<span aria-hidden="true">↗</span></Link>
        </nav>
      </header>

      <section className="landing-hero">
        <div className="landing-copy">
          <span className="eyebrow"><i className="eyebrow-dot" />{text.eyebrow}</span>
          <h1>{text.headline}<br /><span>{text.headlineAccent}</span></h1>
          <p>{text.description}</p>
          <div className="landing-cta-row">
            <Link className="button-primary" href="/admin/login">{text.create}<span aria-hidden="true">→</span></Link>
            <a className="button-secondary" href="#how-it-works">{text.explore}<span aria-hidden="true">↓</span></a>
          </div>
          <div className="landing-social-proof"><span className="pulse-dot" />{text.live}</div>
        </div>
        <div className="landing-stage" aria-hidden="true">
          <div className="stage-orbit orbit-one" />
          <div className="stage-orbit orbit-two" />
          <div className="stage-glow" />
          <div className="floating-star star-one">✦</div>
          <div className="floating-star star-two">✧</div>
          <div className="floating-star star-three">✦</div>
          <div className="landing-ball landing-ball-one"><span>B</span><strong>12</strong></div>
          <div className="landing-ball landing-ball-two"><span>I</span><strong>28</strong></div>
          <div className="landing-ball landing-ball-three"><span>G</span><strong>53</strong></div>
          <div className="landing-card-preview">
            <div className="preview-header">{['B', 'I', 'N', 'G', 'O'].map((letter) => <span key={letter}>{letter}</span>)}</div>
            <div className="preview-grid">
              {Array.from({ length: 25 }, (_, index) => (
                <span className={index === 12 || [1, 5, 19, 23].includes(index) ? 'preview-cell marked' : 'preview-cell'} key={index}>
                  {index === 12 ? '✦' : [1, 5, 19, 23].includes(index) ? '★' : (index * 7 + 3) % 75 + 1}
                </span>
              ))}
            </div>
          </div>
          <div className="stage-caption">YOUR GAME. YOUR MOMENT.</div>
        </div>
      </section>

      <section className="landing-how" id="how-it-works">
        <div className="landing-section-heading">
          <span className="eyebrow">THE EXPERIENCE</span>
          <h2>{text.how}</h2>
        </div>
        <div className="how-grid">
          {[text.scan, text.play, text.celebrate].map((title, index) => {
            const descriptions = [text.scanText, text.playText, text.celebrateText];
            const icons = ['⌗', '✦', '♛'];
            return (
              <article className="how-card" key={title}>
                <span className="how-number">0{index + 1}</span>
                <span className={`how-icon how-icon-${index}`}>{icons[index]}</span>
                <h3>{title}</h3>
                <p>{descriptions[index]}</p>
              </article>
            );
          })}
        </div>
      </section>

      <footer className="landing-footer">
        <Link className="brand" href="/"><span className="brand-mark">B</span><span>BINGO<span className="brand-light">LIVE</span></span></Link>
        <span>{text.footer}</span>
        <Link href="/admin/login">{text.create}<span aria-hidden="true"> →</span></Link>
      </footer>
    </main>
  );
}
