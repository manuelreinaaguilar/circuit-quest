import { Component, EventEmitter, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameStateService } from '../../services/game-state.service';
import type { ViewKey } from '../../app.component';

interface Tile {
  key: ViewKey;
  emoji: string;
  title: string;
  sub: string;
  color: string;
}

@Component({
  selector: 'cq-home',
  standalone: true,
  imports: [CommonModule],
  template: `
  <section class="hero card">
    <div class="hero-text">
      <div class="kicker">⚡ Welcome back, Scientist!</div>
      <h1>Let’s master electricity, one glowing bulb at a time.</h1>
      <p>Build circuits, run experiments, practice real exam questions — and earn stars as your skills grow. This is <em>your</em> lab.</p>
      <div class="row">
        <button (click)="navigate.emit('missions')">🎯 Continue Missions</button>
        <button class="ghost" (click)="navigate.emit('build')">🧩 Open Sandbox</button>
      </div>
    </div>
    <div class="hero-art" aria-hidden="true">
      <svg viewBox="0 0 260 200" width="100%">
        <defs>
          <radialGradient id="glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#ffd23f" stop-opacity="1"/>
            <stop offset="100%" stop-color="#ffd23f" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <circle cx="200" cy="90" r="70" fill="url(#glow)"/>
        <!-- wires -->
        <path d="M20,150 H100 V60 H200" stroke="#ffe27a" stroke-width="4" fill="none" class="flowing"/>
        <path d="M200,60 V150 H20" stroke="#ffe27a" stroke-width="4" fill="none" class="flowing"/>
        <!-- battery -->
        <g transform="translate(18,140)">
          <rect x="0" y="0" width="8" height="20" fill="#f7f7f7"/>
          <rect x="10" y="-6" width="4" height="32" fill="#ccc"/>
        </g>
        <!-- bulb -->
        <g transform="translate(190,50)">
          <circle r="18" cx="10" cy="10" fill="#fff" opacity=".85"/>
          <circle r="8" cx="10" cy="10" fill="#ffd23f"/>
          <rect x="6" y="28" width="8" height="8" fill="#777"/>
        </g>
      </svg>
    </div>
  </section>

  <section class="tiles">
    <button *ngFor="let t of tiles" class="tile card" [style.--tile]="t.color" (click)="navigate.emit(t.key)">
      <div class="emoji">{{ t.emoji }}</div>
      <div class="tt">
        <div class="title">{{ t.title }}</div>
        <div class="sub">{{ t.sub }}</div>
      </div>
    </button>
  </section>

  <section class="progress card">
    <div class="progress-head">
      <h2>Your Electricity Mastery</h2>
      <div class="chip good">{{ overall() }}% overall</div>
    </div>
    <div class="bars">
      <div class="bar" *ngFor="let t of topics()">
        <div class="bar-head">
          <span>{{ t.label }}</span>
          <span class="mini">{{ label(t.mastery).label }}</span>
        </div>
        <div class="track"><div class="fill" [style.width.%]="t.mastery" [style.background]="label(t.mastery).color"></div></div>
      </div>
    </div>
  </section>

  <section *ngIf="badges().length" class="card badges">
    <h3>🏅 Badges unlocked</h3>
    <div class="badge-row">
      <span class="badge" *ngFor="let b of badges()">{{ b }}</span>
    </div>
  </section>
  `,
  styles: [`
    :host { display:block; }
    .hero { display: grid; grid-template-columns: 1.4fr 1fr; gap: 1rem; padding: 1.4rem; margin-bottom: 1rem; }
    .kicker { color: var(--accent); font-weight: 600; letter-spacing: .5px; font-size: .9rem; }
    h1 { margin: .2rem 0 .4rem; font-size: clamp(1.3rem, 2.4vw, 2rem); }
    .row { display:flex; gap: .5rem; flex-wrap: wrap; margin-top: .6rem; }
    .tiles { display: grid; gap: .75rem; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); margin-bottom: 1rem; }
    .tile {
      text-align: left; padding: 1rem; cursor: pointer; color: var(--ink);
      background:
        linear-gradient(180deg, rgba(255,255,255,.04), rgba(0,0,0,.15)),
        linear-gradient(180deg, var(--tile, #26326c), color-mix(in oklab, var(--tile, #26326c) 60%, black));
      box-shadow: var(--shadow);
      border: 1px solid rgba(255,255,255,.08);
      display: flex; gap: .8rem; align-items: center;
      transition: transform .12s;
    }
    .tile:hover { transform: translateY(-2px); }
    .tile .emoji { font-size: 2rem; }
    .tile .title { font-weight: 700; font-size: 1.1rem; }
    .tile .sub { color: var(--ink-dim); font-size: .85rem; }
    .progress { padding: 1rem 1.2rem; }
    .progress-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:.6rem; }
    .bars { display: grid; grid-template-columns: 1fr 1fr; gap: .4rem .9rem; }
    @media (max-width:700px){ .bars { grid-template-columns: 1fr; } .hero { grid-template-columns: 1fr; } }
    .bar-head { display:flex; justify-content:space-between; font-size:.85rem; color:var(--ink-dim); }
    .mini { font-size:.75rem; }
    .track { height: 10px; background: rgba(255,255,255,.08); border-radius: 999px; overflow:hidden; margin-top: 4px; }
    .fill { height: 100%; transition: width .4s ease; }
    .badges { padding: 1rem 1.2rem; margin-top: 1rem; }
    .badge-row { display:flex; gap:.4rem; flex-wrap: wrap; }
    .badge { padding:.3rem .7rem; background: rgba(255,210,63,.15); color: var(--accent); border-radius: 999px; font-size:.85rem; }
  `],
})
export class HomeComponent {
  @Output() navigate = new EventEmitter<ViewKey>();
  private gs = inject(GameStateService);
  readonly topics = this.gs.topicList;
  readonly overall = this.gs.overall;
  readonly badges = this.gs.badges;
  label = GameStateService.masteryLabel;

  tiles: Tile[] = [
    { key: 'learn',    emoji: '📘', title: 'Learn',         sub: 'Friendly explainers & animations',     color: '#36457a' },
    { key: 'build',    emoji: '🧩', title: 'Build',         sub: 'Drag components, wire it up, see it light',color: '#2e6e64' },
    { key: 'missions', emoji: '🎯', title: 'Missions',      sub: 'Guided challenges & badges',           color: '#7a3e82' },
    { key: 'formula',  emoji: '🧮', title: 'Formula Coach', sub: 'Master V=IR, P=IV, Q=It, E=IVt, E=QV', color: '#1f5a8a' },
    { key: 'lab',      emoji: '🔬', title: 'Investigation Lab', sub: 'V–I graphs for wires, lamps, diodes', color: '#7a4c1e' },
    { key: 'exam',     emoji: '📝', title: 'Exam Practice', sub: 'Real-style questions with coaching',   color: '#652d4a' },
  ];
}
