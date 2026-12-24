"use client";

import { useCallback, useEffect, useState } from 'react';
import type { FormEvent, MouseEvent } from 'react';
import Link from 'next/link';
import {
  type BingoEvent,
  type EventInput,
  type EventStatus,
  type User,
  deleteEvent,
  getCurrentUser,
  listEvents,
  login,
  logout,
  restoreSession,
  saveEvent,
} from '../lib/api';

interface EventFormState {
  name: string;
  description: string | null;
  logoUrl: string;
  coverUrl: string;
  eventDate: string;
  location: string | null;
  status: EventStatus;
}

const emptyEvent: EventFormState = {
  name: '',
  description: '',
  logoUrl: '',
  coverUrl: '',
  eventDate: '',
  location: '',
  status: 'DRAFT',
};

const statuses: [EventStatus, string][] = [
  ['DRAFT', 'Draft'],
  ['PUBLISHED', 'Published'],
  ['REGISTRATION_OPEN', 'Registration open'],
  ['REGISTRATION_CLOSED', 'Registration closed'],
  ['IN_PROGRESS', 'In progress'],
  ['COMPLETED', 'Completed'],
  ['CANCELLED', 'Cancelled'],
];

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'An unexpected error occurred.';
}

function toLocalDate(value: string | null) {
  if (!value) return '';
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

interface EventFormProps {
  initialValue: BingoEvent | null;
  onSave: (value: EventInput) => void;
  onCancel: () => void;
  busy: boolean;
}

function EventForm({ initialValue, onSave, onCancel, busy }: EventFormProps) {
  const [form, setForm] = useState<EventFormState>(() => initialValue
    ? {
      name: initialValue.name,
      description: initialValue.description,
      logoUrl: initialValue.logoUrl ?? '',
      coverUrl: initialValue.coverUrl ?? '',
      eventDate: toLocalDate(initialValue.eventDate),
      location: initialValue.location,
      status: initialValue.status,
    }
    : emptyEvent);
  const update = <K extends keyof EventFormState>(key: K, value: EventFormState[K]) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  return (
    <form className="event-form" onSubmit={(event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      onSave({
        ...form,
        logoUrl: form.logoUrl || null,
        coverUrl: form.coverUrl || null,
        eventDate: form.eventDate ? new Date(form.eventDate).toISOString() : null,
        description: form.description || null,
        location: form.location || null,
      });
    }}>
      <div className="form-heading">
        <div>
          <span className="eyebrow">EVENT DETAILS</span>
          <h2>{initialValue ? 'Edit event' : 'Create an event'}</h2>
        </div>
        <button className="icon-button" type="button" onClick={onCancel} aria-label="Close form">×</button>
      </div>
      <label>
        Event name
        <input required maxLength={160} value={form.name} onChange={(event) => update('name', event.target.value)} placeholder="e.g. Annual celebration" />
      </label>
      <label>
        Description
        <textarea rows={3} maxLength={10000} value={form.description ?? ''} onChange={(event) => update('description', event.target.value)} placeholder="Tell guests what to expect" />
      </label>
      <div className="form-row">
        <label>
          Event logo URL
          <input type="url" maxLength={2048} value={form.logoUrl} onChange={(event) => update('logoUrl', event.target.value)} placeholder="https://…" />
        </label>
        <label>
          Cover image URL
          <input type="url" maxLength={2048} value={form.coverUrl} onChange={(event) => update('coverUrl', event.target.value)} placeholder="https://…" />
        </label>
      </div>
      <div className="form-row">
        <label>
          Date and time
          <input type="datetime-local" value={toLocalDate(form.eventDate)} onChange={(event) => update('eventDate', event.target.value)} />
        </label>
        <label>
          Location
          <input maxLength={255} value={form.location ?? ''} onChange={(event) => update('location', event.target.value)} placeholder="Venue or online" />
        </label>
      </div>
      <label>
        Status
        <select value={form.status} onChange={(event) => {
          const selected = statuses.find(([value]) => value === event.target.value)?.[0];
          if (selected) update('status', selected);
        }}>
          {statuses.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select>
      </label>
      <div className="form-actions">
        <button type="button" className="button-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="button-primary" disabled={busy}>{busy ? 'Saving…' : 'Save event'}</button>
      </div>
    </form>
  );
}

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [events, setEvents] = useState<BingoEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [formEvent, setFormEvent] = useState<BingoEvent | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const refreshEvents = useCallback(async () => {
    const result = await listEvents();
    setEvents(result.data);
  }, []);

  useEffect(() => {
    let mounted = true;
    async function initialize() {
      try {
        const restored = await restoreSession();
        if (!restored) return;
        const current = await getCurrentUser();
        if (mounted) {
          setUser(current);
          await refreshEvents();
        }
      } catch (requestError) {
        if (mounted) setError(errorMessage(requestError));
      } finally {
        if (mounted) setLoading(false);
      }
    }
    initialize();
    return () => { mounted = false; };
  }, [refreshEvents]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      setUser(await login(email, password));
      await refreshEvents();
      setPassword('');
    } catch (loginError) {
      setError(errorMessage(loginError));
    } finally {
      setBusy(false);
    }
  }

  async function handleSave(value: EventInput) {
    setBusy(true);
    setError('');
    try {
      await saveEvent(formEvent?.id, value);
      setFormEvent(undefined);
      await refreshEvents();
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(eventId: string) {
    if (!window.confirm('Delete this event? Events connected to game history cannot be deleted.')) return;
    setError('');
    try {
      await deleteEvent(eventId);
      await refreshEvents();
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    }
  }

  async function handleLogout() {
    setError('');
    try {
      await logout();
      setUser(null);
      setEvents([]);
    } catch (logoutError) {
      setError(errorMessage(logoutError));
    }
  }

  if (loading) {
    return <main className="center-screen"><div className="loader" /><span>Preparing your workspace…</span></main>;
  }

  if (!user) {
    return (
      <main className="login-shell">
        <section className="login-card">
          <Link className="brand" href="/" aria-label="BINGO LIVE home"><span className="brand-mark">B</span><span>BINGO<span className="brand-light">LIVE</span></span></Link>
          <span className="eyebrow">ORGANIZER CONSOLE</span>
          <h1>Make it a<br /><span>moment.</span></h1>
          <p className="muted">Sign in to create events and bring your guests into the game.</p>
          {error && <div className="alert" role="alert">{error}</div>}
          <form onSubmit={handleLogin} className="login-form">
            <label>Email address<input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
            <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
            <button className="button-primary full-width" disabled={busy}>{busy ? 'Signing in…' : 'Sign in to dashboard'}<span aria-hidden="true">→</span></button>
          </form>
          <span className="login-note">Your events. Your stage. One unforgettable game.</span>
        </section>
        <aside className="login-art" aria-hidden="true">
          <div className="art-glow" />
          <div className="art-ball ball-one">B<span>12</span></div>
          <div className="art-ball ball-two">I<span>28</span></div>
          <div className="art-ball ball-three">N<span>44</span></div>
          <div className="art-caption"><span>01 / THE EXPERIENCE</span><p>Turn every gathering<br />into game night.</p></div>
        </aside>
      </main>
    );
  }

  return (
    <main className="dashboard">
      <aside className="sidebar">
        <Link className="brand" href="/"><span className="brand-mark">B</span><span>BINGO<span className="brand-light">LIVE</span></span></Link>
        <div className="sidebar-label">WORKSPACE</div>
        <div className="nav-item active"><span>▦</span> Events</div>
        <div className="sidebar-bottom">
          <div className="avatar">{user.name.slice(0, 1).toUpperCase()}</div>
          <div className="user-meta"><strong>{user.name}</strong><span>{user.role === 'SUPER_ADMIN' ? 'Super admin' : 'Organizer'}</span></div>
          <button className="icon-button logout-button" onClick={handleLogout} aria-label="Sign out">↗</button>
        </div>
      </aside>
      <section className="main-panel">
        <header className="topbar"><span>Workspace <span className="slash">/</span> Events</span><span className="live-pill"><i /> SYSTEM OPERATIONAL</span></header>
        <div className="content">
          <div className="welcome-row">
            <div><span className="eyebrow">YOUR EVENT STUDIO</span><h1>Good things<br className="mobile-break" /> start here<span className="accent-dot">.</span></h1><p className="muted">Create an event, invite your crowd, and let the numbers roll.</p></div>
            <button className="button-primary create-button" onClick={() => setFormEvent(null)}>＋ <span>New event</span></button>
          </div>
          {error && <div className="alert" role="alert">{error}</div>}
          <div className="stats-row">
            <div className="stat-card"><span className="stat-label">TOTAL EVENTS</span><strong>{events.length.toString().padStart(2, '0')}</strong><span className="stat-foot">Across your workspace</span></div>
            <div className="stat-card"><span className="stat-label">UPCOMING</span><strong>{events.filter((event) => event.eventDate && new Date(event.eventDate) >= new Date() && event.status !== 'CANCELLED').length.toString().padStart(2, '0')}</strong><span className="stat-foot">Ready for the spotlight</span></div>
            <div className="stat-card accent-stat"><span className="stat-label">LET’S PLAY</span><strong>◎</strong><span className="stat-foot">Your next great night awaits</span></div>
          </div>
          <div className="events-heading"><div><span className="eyebrow">EVENT MANAGEMENT</span><h2>Your events <span>{events.length}</span></h2></div><span className="list-hint">All events · Sorted by date</span></div>
          {events.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">✳</div><h3>The stage is yours.</h3><p>Create your first event and start building an experience your guests will remember.</p><button className="button-primary" onClick={() => setFormEvent(null)}>Create your first event <span>→</span></button></div>
          ) : (
            <div className="event-list">
              {events.map((event, index) => <article className="event-card" key={event.id}>
                <div className={`event-index index-${index % 3}`}>{String(index + 1).padStart(2, '0')}</div>
                <div className="event-info"><h3>{event.name}</h3><span>{event.eventDate ? new Date(event.eventDate).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'Date to be announced'}{event.location ? ` · ${event.location}` : ''}</span></div>
                <span className={`status-badge status-${event.status.toLowerCase()}`}>{event.status.replaceAll('_', ' ')}</span>
                <div className="event-actions"><button onClick={() => setFormEvent({ ...event, eventDate: event.eventDate ?? '' })}>Edit</button><button className="delete-action" onClick={() => handleDelete(event.id)}>Delete</button></div>
              </article>)}
            </div>
          )}
        </div>
      </section>
      {formEvent !== undefined && <div className="modal-backdrop" onMouseDown={(event: MouseEvent<HTMLDivElement>) => { if (event.target === event.currentTarget) setFormEvent(undefined); }}>
        <EventForm initialValue={formEvent} onSave={handleSave} onCancel={() => setFormEvent(undefined)} busy={busy} />
      </div>}
    </main>
  );
}
