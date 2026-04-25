import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameStateService } from './services/game-state.service';
import { HomeComponent } from './views/home/home.component';
import { BuilderComponent } from './views/builder/builder.component';
import { MissionsComponent } from './views/missions/missions.component';
import { ConceptsComponent } from './views/concepts/concepts.component';
import { LabComponent } from './views/lab/lab.component';
import { FormulaCoachComponent } from './views/formula-coach/formula-coach.component';
import { ExamComponent } from './views/exam/exam.component';
import { TeacherComponent } from './views/teacher/teacher.component';

export type ViewKey =
  | 'home' | 'learn' | 'build' | 'missions' | 'lab' | 'formula' | 'exam' | 'teacher';

@Component({
  selector: 'cq-root',
  standalone: true,
  imports: [
    CommonModule, HomeComponent, BuilderComponent, MissionsComponent, ConceptsComponent,
    LabComponent, FormulaCoachComponent, ExamComponent, TeacherComponent,
  ],
  template: `
  <header class="topbar">
    <div class="brand" (click)="go('home')" role="button" tabindex="0">
      <span class="logo">⚡</span>
      <div class="titles">
        <div class="t1">Circuit Quest</div>
        <div class="t2">iGCSE Electricity · Double Award</div>
      </div>
    </div>
    <nav class="nav" aria-label="Main">
      <button class="ghost" [class.active]="view()==='learn'"   (click)="go('learn')">📘 Learn</button>
      <button class="ghost" [class.active]="view()==='build'"   (click)="go('build')">🧩 Build</button>
      <button class="ghost" [class.active]="view()==='missions'" (click)="go('missions')">🎯 Missions</button>
      <button class="ghost" [class.active]="view()==='lab'"     (click)="go('lab')">🔬 Lab</button>
      <button class="ghost" [class.active]="view()==='formula'" (click)="go('formula')">🧮 Formula Coach</button>
      <button class="ghost" [class.active]="view()==='exam'"    (click)="go('exam')">📝 Exam</button>
      <button class="ghost" [class.active]="view()==='teacher'" (click)="go('teacher')" title="Parent / teacher view">👩‍🏫 Teacher</button>
    </nav>
    <div class="stats" aria-label="Progress">
      <span class="chip" title="Stars">⭐ {{ stars() }}</span>
      <span class="chip" title="Streak">🔥 {{ streak() }}</span>
      <span class="chip good" title="Overall mastery">📈 {{ overall() }}%</span>
    </div>
  </header>

  <main class="page">
    <ng-container [ngSwitch]="view()">
      <cq-home       *ngSwitchCase="'home'"     (navigate)="go($event)"></cq-home>
      <cq-concepts   *ngSwitchCase="'learn'"></cq-concepts>
      <cq-builder    *ngSwitchCase="'build'"></cq-builder>
      <cq-missions   *ngSwitchCase="'missions'" (open)="go($event)"></cq-missions>
      <cq-lab        *ngSwitchCase="'lab'"></cq-lab>
      <cq-formula-coach *ngSwitchCase="'formula'"></cq-formula-coach>
      <cq-exam       *ngSwitchCase="'exam'"></cq-exam>
      <cq-teacher    *ngSwitchCase="'teacher'"></cq-teacher>
    </ng-container>
  </main>

  <footer class="foot">
    <span>Made for curious minds · Progress saves on this device</span>
    <button class="ghost" (click)="resetAll()">Reset progress</button>
  </footer>
  `,
  styles: [`
    .topbar {
      display: flex; align-items: center; gap: 1rem; padding: .85rem 1.1rem;
      backdrop-filter: blur(8px);
      background: rgba(10,15,40,.5);
      border-bottom: 1px solid rgba(255,255,255,.06);
      position: sticky; top: 0; z-index: 20;
    }
    .brand { display:flex; align-items:center; gap:.6rem; cursor:pointer; user-select:none; }
    .logo { font-size: 1.8rem; filter: drop-shadow(0 0 10px #ffd23f); }
    .titles .t1 { font-weight: 700; font-size: 1.15rem; }
    .titles .t2 { font-size: .75rem; color: var(--ink-dim); }
    .nav { display:flex; gap:.35rem; flex-wrap: wrap; flex: 1 1 auto; justify-content:center; }
    .nav button { padding: .45rem .75rem; font-size: .95rem; }
    .nav button.active { background: rgba(255,210,63,.2); color: var(--accent); }
    .stats { display:flex; gap:.4rem; }
    .page { padding: 1rem 1.1rem 5rem; max-width: 1400px; margin: 0 auto; }
    .foot {
      position: fixed; bottom: 0; left: 0; right: 0;
      display:flex; align-items:center; justify-content:space-between;
      padding: .55rem 1rem; background: rgba(10,15,40,.7);
      border-top: 1px solid rgba(255,255,255,.05); font-size:.8rem; color: var(--ink-dim); z-index: 10;
    }
    @media (max-width: 820px) {
      .titles .t2 { display:none; }
      .nav button { padding: .35rem .5rem; font-size: .8rem; }
    }
  `],
})
export class AppComponent {
  private gs = inject(GameStateService);
  readonly view = signal<ViewKey>('home');
  readonly stars = this.gs.stars;
  readonly streak = this.gs.streak;
  readonly overall = this.gs.overall;

  go(v: ViewKey | string): void {
    this.view.set(v as ViewKey);
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch {}
  }

  resetAll(): void {
    if (confirm('Reset all Circuit Quest progress on this device?')) this.gs.reset();
  }
}
