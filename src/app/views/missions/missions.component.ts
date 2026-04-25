import { Component, EventEmitter, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameStateService, TopicKey } from '../../services/game-state.service';

interface Mission {
  id: string;
  emoji: string;
  title: string;
  blurb: string;
  topic: TopicKey;
  stars: number;
  goal: string;
  coach: string[];
  opensView?: 'build' | 'lab' | 'formula' | 'exam';
  /** A quick self-check question to mark it complete. */
  check?: {
    q: string;
    options: { label: string; correct?: boolean }[];
    feedback: { yes: string; no: string };
  };
}

const MISSIONS: Mission[] = [
  {
    id: 'first-loop', emoji: '💡', title: 'Light your first bulb',
    blurb: 'Build a complete series circuit so the bulb glows.',
    topic: 'circuits', stars: 1, opensView: 'build',
    goal: 'Drop a cell, a closed switch, and a bulb in one loop.',
    coach: ['A bulb will only light when charges have a complete path to flow through it.', 'If nothing happens, check the switch.'],
    check: {
      q: 'What is needed for a bulb to light?',
      options: [
        { label: 'A complete circuit with a source of voltage', correct: true },
        { label: 'Just a bulb' },
        { label: 'Only a wire between the two terminals' },
      ],
      feedback: { yes: '✅ Exactly — no complete loop, no current, no glow.', no: 'Almost — the circuit must be a closed loop with an energy source.' },
    },
  },
  {
    id: 'series-vs-parallel', emoji: '🪢', title: 'Series vs Parallel',
    blurb: 'Compare two lamps in series with two lamps in parallel.',
    topic: 'circuits', stars: 2, opensView: 'build',
    goal: 'Open the builder, try series then parallel with the same lamps.',
    coach: ['Parallel branches each see the full battery voltage, so lamps are brighter.', 'In series, the voltage is shared.'],
    check: {
      q: 'Why is parallel used for home lighting?',
      options: [
        { label: 'So each lamp gets the full mains voltage and one breaking doesn’t stop the others', correct: true },
        { label: 'Because parallel wires are cheaper' },
        { label: 'Because series uses less energy' },
      ],
      feedback: { yes: '✅ Right — independence and full voltage per lamp.', no: 'Hint: think about what happens when one bulb fails.' },
    },
  },
  {
    id: 'pick-a-fuse', emoji: '🧨', title: 'Pick the right fuse',
    blurb: 'Choose a fuse that protects a 1200 W, 230 V kettle.',
    topic: 'mains-safety', stars: 2, opensView: 'formula',
    goal: 'Use P = I × V to find the working current, then pick a fuse just above it.',
    coach: ['Current I = P / V = 1200 / 230 ≈ 5.2 A.', 'Choose the next standard fuse up: 13 A.'],
    check: {
      q: 'Which fuse is best?',
      options: [
        { label: '3 A — it would blow immediately' },
        { label: '13 A — safely above normal current', correct: true },
        { label: '30 A — far too high' },
      ],
      feedback: { yes: '✅ A fuse must be a little above the normal current, not way above.', no: 'Too low blows at once; too high won’t protect you.' },
    },
  },
  {
    id: 'resistance-effect', emoji: '📏', title: 'Change R, watch I',
    blurb: 'Investigate how current changes when resistance goes up.',
    topic: 'resistance', stars: 2, opensView: 'lab',
    goal: 'Open the Lab, select a fixed resistor, and sweep the voltage.',
    coach: ['In a simple metallic wire, doubling the voltage doubles the current.', 'Adding more resistance reduces current.'],
    check: {
      q: 'If R doubles and V stays the same, the current…',
      options: [
        { label: 'Doubles' },
        { label: 'Halves', correct: true },
        { label: 'Stays the same' },
      ],
      feedback: { yes: '✅ I = V / R, so more R means less I.', no: 'Try V = IR rearranged: I = V / R.' },
    },
  },
  {
    id: 'ldr-test', emoji: '🌞', title: 'LDR in bright vs dim',
    blurb: 'See how light changes an LDR’s resistance.',
    topic: 'components', stars: 1, opensView: 'build',
    goal: 'In the builder, drop an LDR and a bulb, then move the 🌞 Light slider.',
    coach: ['An LDR has very high resistance in the dark (kΩ–MΩ).', 'In bright light it drops to hundreds of ohms.'],
    check: {
      q: 'In bright light, an LDR’s resistance…',
      options: [
        { label: 'Goes up' },
        { label: 'Goes down', correct: true },
        { label: 'Doesn’t change' },
      ],
      feedback: { yes: '✅ More light → more freed charges → lower resistance.', no: 'Think: more light gives more free charge carriers.' },
    },
  },
  {
    id: 'thermistor-test', emoji: '🌡️', title: 'Thermistor heat test',
    blurb: 'See resistance fall as temperature rises.',
    topic: 'components', stars: 1, opensView: 'build',
    goal: 'In the builder, drop a thermistor and move the 🌡️ temperature slider.',
    coach: ['An NTC thermistor’s resistance falls fast as it warms up.'],
    check: {
      q: 'Warm NTC thermistor → current in the branch…',
      options: [
        { label: 'Falls' },
        { label: 'Rises', correct: true },
        { label: 'Disappears' },
      ],
      feedback: { yes: '✅ Lower R with same V means more I.', no: 'Hint: V = IR.' },
    },
  },
  {
    id: 'diode-dir', emoji: '▶️', title: 'Why doesn’t the LED light?',
    blurb: 'Flip a diode to discover one-way flow.',
    topic: 'components', stars: 1, opensView: 'build',
    goal: 'Add an LED; toggle its forward direction and see what happens.',
    coach: ['A diode is like a one-way valve. Reverse it and the current is blocked.'],
    check: {
      q: 'An LED lights when…',
      options: [
        { label: 'It’s wired either way' },
        { label: 'It’s wired in the forward direction', correct: true },
        { label: 'It has no resistor' },
      ],
      feedback: { yes: '✅ Polarity matters for diodes and LEDs.', no: 'Try flipping the arrow and watch the current stop.' },
    },
  },
  {
    id: 'measure-meters', emoji: '🅰️🆅', title: 'Measure correctly',
    blurb: 'Place an ammeter and voltmeter the right way.',
    topic: 'meters', stars: 2, opensView: 'build',
    goal: 'Ammeter in series, voltmeter across a component.',
    coach: ['An ammeter has tiny resistance — it joins the main path.', 'A voltmeter has huge resistance — it measures from one side of a component to the other.'],
    check: {
      q: 'Where does a voltmeter go?',
      options: [
        { label: 'In series' },
        { label: 'In parallel with the component being measured', correct: true },
        { label: 'Between the two battery terminals only' },
      ],
      feedback: { yes: '✅ It reads the potential difference across a component.', no: 'Voltmeter = across; ammeter = in line.' },
    },
  },
  {
    id: 'charge-flow', emoji: '🕒', title: 'How much charge?',
    blurb: 'Use Q = I × t to find the total charge.',
    topic: 'current-charge', stars: 2, opensView: 'formula',
    goal: 'A current of 0.5 A flows for 60 s. What is Q?',
    coach: ['Q = I × t → 0.5 × 60 = 30 C.'],
    check: {
      q: 'Q = ?',
      options: [
        { label: '30 C', correct: true },
        { label: '60 C' },
        { label: '0.5 C' },
      ],
      feedback: { yes: '✅ Units: C = A × s.', no: 'Multiply current by time in seconds.' },
    },
  },
  {
    id: 'junction', emoji: '🛣️', title: 'Currents at a junction',
    blurb: 'Why current into a junction equals current out.',
    topic: 'circuits', stars: 1, opensView: 'build',
    goal: 'In parallel, place ammeters before and on each branch.',
    coach: ['Charge isn’t created or destroyed. What flows in must flow out.'],
    check: {
      q: 'If 2 A enters a junction and one branch takes 0.8 A, the other branch carries…',
      options: [
        { label: '1.2 A', correct: true },
        { label: '2 A' },
        { label: '0.8 A' },
      ],
      feedback: { yes: '✅ 2 − 0.8 = 1.2 A.', no: 'Currents into = currents out.' },
    },
  },
];

@Component({
  selector: 'cq-missions',
  standalone: true,
  imports: [CommonModule],
  template: `
  <section>
    <div class="head">
      <h1>🎯 Missions</h1>
      <p>Short, focused challenges. Do them in any order. Earn stars and badges.</p>
    </div>

    <div class="grid">
      <article class="card m" *ngFor="let m of missions"
               [class.done]="isDone(m.id)"
               (click)="select.set(m)">
        <div class="row1">
          <div class="emoji">{{ m.emoji }}</div>
          <div class="meta">
            <div class="title">{{ m.title }}</div>
            <div class="sub">{{ m.blurb }}</div>
          </div>
          <div class="stars">{{ '⭐'.repeat(m.stars) }}</div>
        </div>
        <div class="pill">{{ topicLabel(m.topic) }}</div>
        <div class="done-badge" *ngIf="isDone(m.id)">✔ Complete</div>
      </article>
    </div>

    <div class="modal" *ngIf="select() as m" (click)="select.set(null)">
      <div class="card inner" (click)="$event.stopPropagation()">
        <div class="head2">
          <h2>{{ m.emoji }} {{ m.title }}</h2>
          <button class="ghost" (click)="select.set(null)">✕</button>
        </div>
        <p class="goal">🎯 <b>Goal:</b> {{ m.goal }}</p>
        <div class="coach" *ngFor="let c of m.coach">
          <span class="bot">🗣️</span><div>{{ c }}</div>
        </div>

        <div class="actions" *ngIf="m.opensView">
          <button (click)="go(m.opensView)">Open {{ m.opensView }} →</button>
        </div>

        <div class="check" *ngIf="m.check">
          <h3>Quick check</h3>
          <p>{{ m.check.q }}</p>
          <div class="options">
            <button class="ghost" *ngFor="let o of m.check.options"
                    [class.picked]="picked() === o"
                    (click)="answer(m, o)">{{ o.label }}</button>
          </div>
          <div class="coach" *ngIf="lastFeedback()"
               [class.good]="lastFeedback()?.good"
               [class.bad]="!lastFeedback()?.good">
            <span class="bot">{{ lastFeedback()?.good ? '🎉' : '🤖' }}</span>
            <div>{{ lastFeedback()?.text }}</div>
          </div>
        </div>
      </div>
    </div>
  </section>
  `,
  styles: [`
    .head h1 { margin:.2rem 0; } .head p { color: var(--ink-dim); }
    .grid { display:grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap:.7rem; margin-top:.8rem; }
    .m { padding:.8rem 1rem; cursor:pointer; position: relative; }
    .m.done { outline: 2px solid var(--good); }
    .row1 { display:flex; gap:.6rem; align-items:flex-start; }
    .emoji { font-size: 1.8rem; }
    .title { font-weight:700; }
    .sub { color:var(--ink-dim); font-size:.85rem; }
    .stars { font-size:.9rem; }
    .pill { display:inline-block; margin-top:.4rem; padding:.15rem .5rem; background: rgba(255,255,255,.08); border-radius: 999px; font-size:.75rem; color: var(--ink-dim); }
    .done-badge { position:absolute; top:.5rem; right:.6rem; background: var(--good); color:#012; padding:.1rem .45rem; border-radius:999px; font-size:.7rem; font-weight:700; }
    .modal { position: fixed; inset: 0; background: rgba(0,0,0,.55); display:flex; align-items:center; justify-content:center; padding: 1rem; z-index: 50; }
    .inner { max-width: 620px; width:100%; padding: 1rem 1.2rem; }
    .head2 { display:flex; justify-content:space-between; align-items:center; }
    .goal { background: rgba(255,210,63,.12); border-radius: 10px; padding:.5rem .6rem; }
    .actions { margin:.6rem 0; }
    .check { margin-top:.6rem; padding-top:.6rem; border-top:1px solid rgba(255,255,255,.1); }
    .options { display:grid; gap:.35rem; }
    .options button.picked { outline:2px solid var(--accent); }
  `],
})
export class MissionsComponent {
  @Output() open = new EventEmitter<string>();
  private gs = inject(GameStateService);

  missions = MISSIONS;
  select = signal<Mission | null>(null);
  picked = signal<{ label: string; correct?: boolean } | null>(null);
  lastFeedback = signal<{ text: string; good: boolean } | null>(null);

  isDone(id: string): boolean { return this.gs.isMissionComplete(id); }

  topicLabel(k: TopicKey): string {
    const map: Record<TopicKey, string> = {
      'circuits': 'Circuits',
      'current-charge': 'Current & Charge',
      'voltage-energy': 'Voltage & Energy',
      'resistance': 'Resistance',
      'power-energy': 'Power & Energy',
      'ac-dc': 'a.c. vs d.c.',
      'mains-safety': 'Mains Safety',
      'components': 'Components',
      'meters': 'Meters',
    };
    return map[k];
  }

  go(view: 'build' | 'lab' | 'formula' | 'exam' | undefined): void {
    if (!view) return;
    this.open.emit(view);
    this.select.set(null);
  }

  answer(m: Mission, o: { label: string; correct?: boolean }): void {
    this.picked.set(o);
    if (!m.check) return;
    const good = !!o.correct;
    this.lastFeedback.set({ good, text: good ? m.check.feedback.yes : m.check.feedback.no });
    this.gs.recordAttempt(m.topic, good);
    if (good) {
      if (!this.isDone(m.id)) {
        this.gs.completeMission(m.id, m.stars);
        this.gs.bumpStreak();
        if (this.gs.state().missionsComplete.length >= 5) this.gs.awardBadge('🧪 Lab Apprentice');
        if (this.gs.state().missionsComplete.length >= 10) this.gs.awardBadge('⚡ Circuit Pro');
      }
    } else {
      this.gs.resetStreak();
    }
  }
}
