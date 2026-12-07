import { createApp } from 'vue';
import { IonicVue, createAnimation } from '@ionic/vue';
import type { AnimationBuilder } from '@ionic/vue';
import { createPinia } from 'pinia';

window.addEventListener('vite:preloadError', () => {
  window.location.reload();
});

import App from './App.vue';
import router from './router';

/* Core Ionic CSS */
import '@ionic/vue/css/core.css';
import '@ionic/vue/css/normalize.css';
import '@ionic/vue/css/structure.css';
import '@ionic/vue/css/typography.css';
import '@ionic/vue/css/padding.css';
import '@ionic/vue/css/float-elements.css';
import '@ionic/vue/css/text-alignment.css';
import '@ionic/vue/css/text-transformation.css';
import '@ionic/vue/css/flex-utils.css';
import '@ionic/vue/css/display.css';

/* App theme — must come after Ionic CSS */
import './theme/variables.css';

import { useAuthStore } from './stores/auth.store';

// One consistent route transition app-wide (replaces Ionic's platform-default
// iOS/MD transition) — fade + gentle rise, ease-out-quart, per DESIGN.md's
// motion law ("ease out with exponential curves... no bounce, no elastic").
const EASE_OUT_QUART = 'cubic-bezier(0.25, 1, 0.5, 1)';
const appPageTransition: AnimationBuilder = (_, opts) => {
  const { enteringEl, leavingEl } = opts;

  const entering = createAnimation()
    .addElement(enteringEl)
    .duration(220)
    .easing(EASE_OUT_QUART)
    .fromTo('opacity', 0, 1)
    .fromTo('transform', 'translateY(8px)', 'translateY(0)');

  const root = createAnimation().addAnimation(entering);

  if (leavingEl) {
    // Exit faster than enter (~75%), per DESIGN.md's state-change timing.
    root.addAnimation(
      createAnimation().addElement(leavingEl).duration(165).easing(EASE_OUT_QUART).fromTo('opacity', 1, 0),
    );
  }

  return root;
};

const pinia = createPinia();
const app = createApp(App).use(IonicVue, { navAnimation: appPageTransition }).use(pinia).use(router);

// Must run before the first router.beforeEach resolution (router.isReady()'s
// initial navigation, e.g. a hard reload on /app/*) — otherwise the guard
// below sees isAuthenticated still false and bounces an authenticated
// operator to /splash, discarding their deep-linked route.
useAuthStore().loadFromStorage();

const PUBLIC_ROUTES = ['/splash', '/login'];

router.beforeEach((to) => {
  const authStore = useAuthStore();
  const isPublic = PUBLIC_ROUTES.includes(to.path);

  if (!isPublic && !authStore.isAuthenticated) {
    return '/splash';
  }
  if (to.path === '/login' && authStore.isAuthenticated) {
    return '/app/home';
  }
  return true;
});

router.isReady().then(() => {
  app.mount('#app');
});
