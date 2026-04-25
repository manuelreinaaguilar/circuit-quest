import { bootstrapApplication } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { AppComponent } from './app/app.component';
import { GameStateService } from './app/services/game-state.service';

bootstrapApplication(AppComponent, {
  providers: [provideAnimations(), GameStateService],
}).catch((err) => console.error(err));
