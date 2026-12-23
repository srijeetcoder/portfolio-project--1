import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { LazyMotion, MotionConfig } from 'motion/react';
import App from './App';
import './styles.css';
import { completeBootTask } from './lib/bootRuntime';

const container = document.getElementById('root')!;
const application = (
  <StrictMode>
    <LazyMotion features={() => import('./motionFeatures').then(module => { completeBootTask('motion'); return module.default; })} strict>
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
    </LazyMotion>
  </StrictMode>
);
// Prerendered HTML is the home page. Hydrating it on an inner-route
// hash (#/work etc.) mismatches (React #418) and flashes the home
// page before recovering — client-render those routes instead.
const innerRoute = /^#\/(work|services|about|contact)\b/.test(window.location.hash);
if (container.hasChildNodes() && !innerRoute) hydrateRoot(container, application);
else { container.replaceChildren(); createRoot(container).render(application); }
