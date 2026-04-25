import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameStateService, TopicKey } from '../../services/game-state.service';

interface SyllabusRow { spec: string; topic: TopicKey; feature: string; }

const SYLLABUS: SyllabusRow[] = [
  { spec: 'Units: A, C, J, Ω, s, V, W',                              topic: 'current-charge',  feature: 'Learn cards; Formula Coach units table; Exam MCQs' },
  { spec: 'Safety: insulation, double insulation, earthing, fuses, breakers', topic: 'mains-safety', feature: 'Builder domestic wiring mini-board; Pick-a-fuse mission; Exam MCQs' },
  { spec: 'Heating effect in resistors; domestic uses',              topic: 'power-energy',    feature: 'Concepts heat animation; builder heater; Formula Coach P = IV' },
  { spec: 'P = I × V',                                                topic: 'power-energy',    feature: 'Formula Coach “P=IV”; Pick-a-fuse' },
  { spec: 'E = I × V × t',                                            topic: 'power-energy',    feature: 'Formula Coach “E=IVt”; Exam calc' },
  { spec: 'a.c. vs d.c.',                                             topic: 'ac-dc',           feature: 'Builder supply toggle with wave animation; Concepts a.c./d.c.' },
  { spec: 'Series vs parallel; domestic lighting',                    topic: 'circuits',        feature: 'Builder topology switch; Missions; Concepts' },
  { spec: 'Current in series is the same everywhere',                 topic: 'circuits',        feature: 'Builder ammeters across slots; Concepts series card' },
  { spec: 'V–I for wires, resistors, filament lamps, diodes',         topic: 'resistance',      feature: 'Investigation Lab' },
  { spec: 'Qualitative effect of R on I',                             topic: 'resistance',      feature: 'Builder variable resistor; Concepts resistance slider' },
  { spec: 'LDR, thermistor behaviour',                                topic: 'components',      feature: 'Builder LDR & thermistor + environment sliders; Missions' },
  { spec: 'Lamps and LEDs as indicators',                             topic: 'components',      feature: 'Builder bulb/lamp/LED; Diode direction mission' },
  { spec: 'V = I × R',                                                topic: 'resistance',      feature: 'Formula Coach “V=IR”; Exam calc' },
  { spec: 'Current as rate of flow of charge',                        topic: 'current-charge',  feature: 'Concepts flow animation; Q=It mission' },
  { spec: 'Q = I × t',                                                topic: 'current-charge',  feature: 'Formula Coach “Q=It”; Exam calc' },
  { spec: 'Current in metals = flow of electrons',                    topic: 'current-charge',  feature: 'Concepts electrons animation' },
  { spec: 'Conservation of current at a junction',                    topic: 'circuits',        feature: 'Junction mission; Exam calc' },
  { spec: 'Same voltage across parallel components',                  topic: 'circuits',        feature: 'Concepts parallel animation; Builder parallel topology' },
  { spec: 'Two series resistors: R_total = R1 + R2',                  topic: 'resistance',      feature: 'Builder series simulator; Concepts series card' },
  { spec: 'Voltage = energy per unit charge; V = J/C',                topic: 'voltage-energy',  feature: 'Concepts energy animation; Formula Coach E=QV' },
  { spec: 'E = Q × V',                                                topic: 'voltage-energy',  feature: 'Formula Coach “E=QV”' },
];

@Component({
  selector: 'cq-teacher',
  standalone: true,
  imports: [CommonModule],
  template: `
  <section>
    <div class="head"><h1>👩‍🏫 Teacher / Parent view</h1>
      <p>See which sub-topics are secure or weak. Use the syllabus map to know what each feature covers.</p>
    </div>

    <div class="cards">
      <div class="card stat"><div class="n">{{ gs.stars() }}</div><div class="l">Stars</div></div>
      <div class="card stat"><div class="n">{{ gs.streak() }}</div><div class="l">Streak</div></div>
      <div class="card stat"><div class="n">{{ gs.overall() }}%</div><div class="l">Overall mastery</div></div>
      <div class="card stat"><div class="n">{{ gs.state().missionsComplete.length }}</div><div class="l">Missions complete</div></div>
    </div>

    <div class="card section">
      <h2>Topic mastery</h2>
      <table class="tbl">
        <tr><th>Topic</th><th>Attempts</th><th>Correct</th><th>Mastery</th><th>Status</th></tr>
        <tr *ngFor="let t of gs.topicList()">
          <td>{{ t.label }}</td>
          <td>{{ t.attempts }}</td>
          <td>{{ t.correct }}</td>
          <td>
            <div class="mini-track"><div class="mini-fill" [style.width.%]="t.mastery" [style.background]="label(t.mastery).color"></div></div>
          </td>
          <td [style.color]="label(t.mastery).color">{{ label(t.mastery).label }}</td>
        </tr>
      </table>
    </div>

    <div class="card section">
      <h2>Syllabus → feature map</h2>
      <p class="hint">Each specification point and where it is taught in the app.</p>
      <table class="tbl">
        <tr><th>Specification point</th><th>Topic</th><th>Where to find it</th></tr>
        <tr *ngFor="let r of syllabus">
          <td>{{ r.spec }}</td><td>{{ topicLabel(r.topic) }}</td><td>{{ r.feature }}</td>
        </tr>
      </table>
    </div>

    <div class="card section" *ngIf="recentConfidence().length">
      <h2>Recent confidence signals</h2>
      <ul>
        <li *ngFor="let c of recentConfidence()">
          {{ topicLabel(c.topic) }} — <i>{{ confidenceLabel(c.rating) }}</i>
        </li>
      </ul>
    </div>
  </section>
  `,
  styles: [`
    .head h1 { margin: .2rem 0; } .head p { color: var(--ink-dim); }
    .cards { display:grid; grid-template-columns: repeat(4, 1fr); gap:.6rem; margin:.5rem 0 1rem; }
    @media (max-width:780px){ .cards { grid-template-columns: repeat(2, 1fr); } }
    .stat { padding:.9rem 1rem; text-align:center; }
    .stat .n { font-size: 1.7rem; font-weight:700; color: var(--accent); }
    .stat .l { color: var(--ink-dim); font-size:.85rem; }
    .section { padding: 1rem 1.2rem; margin-bottom: 1rem; }
    .tbl { width:100%; border-collapse: collapse; font-size:.92rem; }
    .tbl th, .tbl td { text-align:left; padding:.4rem .5rem; border-bottom: 1px solid rgba(255,255,255,.06); vertical-align: top; }
    .tbl th { color: var(--ink-dim); font-weight: 600; }
    .mini-track { width: 140px; height: 8px; background: rgba(255,255,255,.08); border-radius: 999px; overflow:hidden; }
    .mini-fill { height: 100%; transition: width .4s; }
    .hint { color: var(--ink-dim); font-size:.85rem; }
  `],
})
export class TeacherComponent {
  gs = inject(GameStateService);
  syllabus = SYLLABUS;
  label = GameStateService.masteryLabel;

  topicLabel(k: TopicKey): string {
    const labels: Record<TopicKey, string> = {
      'circuits': 'Series & Parallel',
      'current-charge': 'Current & Charge',
      'voltage-energy': 'Voltage & Energy',
      'resistance': 'Resistance',
      'power-energy': 'Power & Energy',
      'ac-dc': 'a.c. vs d.c.',
      'mains-safety': 'Mains Safety',
      'components': 'Components',
      'meters': 'Meters',
    };
    return labels[k];
  }
  confidenceLabel(r: 'guessed' | 'sort-of' | 'teach-it'): string {
    return ({ 'guessed': 'guessed', 'sort-of': 'sort of get it', 'teach-it': 'can teach this' } as const)[r];
  }
  recentConfidence() { return this.gs.state().confidenceNotes.slice(-10).reverse(); }
}
