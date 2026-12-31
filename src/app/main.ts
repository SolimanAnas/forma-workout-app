import '../ui/styles/reset.css';
import '../ui/styles/tokens.css';
import '../ui/styles/app.css';

import { Router } from './router';
import { mountShell } from './shell';
import { setState } from './state';
import { setupPWA } from './pwa';
import { applyTheme } from '../ui/theme';
import { getAllSettings } from '../data/settings';
import { renderProgress } from '../ui/screens/progress';
import { renderHome } from '../ui/screens/home';
import { renderWorkout } from '../ui/screens/workout';
import { renderProfile } from '../ui/screens/profile';
import { renderSensorDiag } from '../ui/screens/sensor-diag';
import { renderActiveWorkout } from '../ui/screens/active-workout';
import { renderExercise } from '../ui/screens/exercise';
import { renderGym, initGymSelections } from '../ui/screens/gym';
import { renderCalendar } from '../ui/screens/calendar';

async function bootstrap(): Promise<void> {
  const root = document.querySelector<HTMLDivElement>('#app');
  if (!root) throw new Error('Missing #app root element');

  // Apply persisted preferences before first paint where possible.
  const settings = await getAllSettings();
  applyTheme(settings.theme);
  setState({ devMode: settings.devMode, sensorCounting: settings.sensorCounting });

  // Hydrate persisted gym slot selections (best-effort).
  await initGymSelections().catch(() => {});

  const outlet = mountShell(root);

  const router = new Router(outlet, 'home')
    .add({ path: 'home', title: 'Today', render: renderHome })
    .add({ path: 'progress', title: 'Progress', nested: true, render: renderProgress })
    .add({ path: 'workout', title: 'Workout', render: renderWorkout })
    .add({ path: 'exercise', title: 'Exercise', nested: true, render: renderExercise })
    .add({ path: 'gym', title: 'Gym', render: renderGym })
    .add({ path: 'calendar', title: 'Calendar', render: renderCalendar })
    .add({ path: 'settings', title: 'Settings', render: renderProfile })
    .add({
      path: 'active-workout',
      title: 'Active workout',
      nested: true,
      render: renderActiveWorkout,
    })
    .add({
      path: 'sensor-diag',
      title: 'Sensor diagnostics',
      nested: true,
      render: renderSensorDiag,
    })
    // The old Exercises tab duplicated the Workout library; keep its links working.
    .alias('exercises', 'workout');

  router.start();
  setupPWA();
}

void bootstrap().catch(() => {
  const root = document.querySelector('#app');
  if (!root) return;
  const error = document.createElement('main');
  error.className = 'app-main';
  const title = document.createElement('h1');
  title.className = 'screen__title';
  title.textContent = 'Forma could not start';
  const detail = document.createElement('p');
  detail.textContent =
    'Check that your browser allows local storage. Reload after checking; your data has not been cleared.';
  const retry = document.createElement('button');
  retry.className = 'btn btn--primary';
  retry.textContent = 'Retry';
  retry.addEventListener('click', () => location.reload());
  error.append(title, detail, retry);
  root.replaceChildren(error);
});
