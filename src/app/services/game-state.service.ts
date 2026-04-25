import { Injectable, signal, computed, effect } from '@angular/core';

export type TopicKey =
  | 'circuits'
  | 'current-charge'
  | 'voltage-energy'
  | 'resistance'
  | 'power-energy'
  | 'ac-dc'
  | 'mains-safety'
  | 'components'
  | 'meters';

export interface TopicProgress {
  key: TopicKey;
  label: string;
  mastery: number; // 0-100
  attempts: number;
  correct: number;
}

const TOPICS: { key: TopicKey; label: string }[] = [
  { key: 'circuits', label: 'Series & Parallel Circuits' },
  { key: 'current-charge', label: 'Current & Charge (Q = I × t)' },
  { key: 'voltage-energy', label: 'Voltage & Energy (E = Q × V)' },
  { key: 'resistance', label: 'Resistance (V = I × R)' },
  { key: 'power-energy', label: 'Power & Energy (P = I × V, E = I × V × t)' },
  { key: 'ac-dc', label: 'a.c. vs d.c.' },
  { key: 'mains-safety', label: 'Mains Safety & Fuses' },
  { key: 'components', label: 'Components (LDR, thermistor, diode, LED)' },
  { key: 'meters', label: 'Using Ammeters & Voltmeters' },
];

const STORAGE_KEY = 'circuit-quest/state/v1';

export interface GameState {
  stars: number;
  streak: number;
  badges: string[];
  topics: Record<TopicKey, TopicProgress>;
  missionsComplete: string[];
  confidenceNotes: { topic: TopicKey; rating: 'guessed' | 'sort-of' | 'teach-it'; at: number }[];
}

@Injectable({ providedIn: 'root' })
export class GameStateService {
  private readonly _state = signal<GameState>(this.load());
  readonly state = this._state.asReadonly();

  readonly stars = computed(() => this._state().stars);
  readonly streak = computed(() => this._state().streak);
  readonly badges = computed(() => this._state().badges);
  readonly topicList = computed<TopicProgress[]>(() =>
    TOPICS.map((t) => this._state().topics[t.key]),
  );
  readonly overall = computed(() => {
    const list = this.topicList();
    if (!list.length) return 0;
    return Math.round(list.reduce((s, t) => s + t.mastery, 0) / list.length);
  });

  constructor() {
    effect(() => {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this._state())); } catch {}
    });
  }

  private load(): GameState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw) as GameState;
    } catch {}
    const topics: Record<string, TopicProgress> = {};
    for (const t of TOPICS) topics[t.key] = { ...t, mastery: 0, attempts: 0, correct: 0 };
    return {
      stars: 0,
      streak: 0,
      badges: [],
      topics: topics as Record<TopicKey, TopicProgress>,
      missionsComplete: [],
      confidenceNotes: [],
    };
  }

  reset(): void {
    localStorage.removeItem(STORAGE_KEY);
    this._state.set(this.load());
  }

  addStars(n: number): void {
    this._state.update((s) => ({ ...s, stars: s.stars + n }));
  }
  bumpStreak(): void { this._state.update((s) => ({ ...s, streak: s.streak + 1 })); }
  resetStreak(): void { this._state.update((s) => ({ ...s, streak: 0 })); }

  awardBadge(name: string): void {
    this._state.update((s) => s.badges.includes(name) ? s : { ...s, badges: [...s.badges, name] });
  }

  recordAttempt(topic: TopicKey, correct: boolean): void {
    this._state.update((s) => {
      const t = s.topics[topic];
      const attempts = t.attempts + 1;
      const correctN = t.correct + (correct ? 1 : 0);
      // mastery weights recent success lightly; capped 0..100
      const base = (correctN / attempts) * 100;
      const confidenceBonus = Math.min(20, attempts * 2);
      const mastery = Math.min(100, Math.round(base * 0.8 + confidenceBonus));
      return { ...s, topics: { ...s.topics, [topic]: { ...t, attempts, correct: correctN, mastery } } };
    });
  }

  completeMission(id: string, stars = 1): void {
    this._state.update((s) => s.missionsComplete.includes(id) ? s
      : { ...s, missionsComplete: [...s.missionsComplete, id], stars: s.stars + stars });
  }
  isMissionComplete(id: string): boolean { return this._state().missionsComplete.includes(id); }

  recordConfidence(topic: TopicKey, rating: 'guessed' | 'sort-of' | 'teach-it'): void {
    this._state.update((s) => ({
      ...s,
      confidenceNotes: [...s.confidenceNotes.slice(-200), { topic, rating, at: Date.now() }],
    }));
  }

  /** Simple label for mastery. */
  static masteryLabel(m: number): { label: string; color: string } {
    if (m >= 80) return { label: 'Secure', color: 'var(--good)' };
    if (m >= 50) return { label: 'Developing', color: 'var(--accent)' };
    if (m > 0)  return { label: 'Starting', color: 'var(--accent-2)' };
    return { label: 'Not tried', color: 'var(--ink-dim)' };
  }
}
