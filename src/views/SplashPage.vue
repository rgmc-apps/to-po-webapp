<template>
  <ion-page>
    <ion-content class="ion-padding splash">
      <div class="splash-inner">
        <img class="splash-logo" src="/static/logo_transparent.png" alt="RGMC Transfer Order / Pull Out Web Application" />
        <p class="splash-title">RGMC Transfer Order / Pull Out Web Application</p>
        <p class="splash-tagline">Transfer Order &amp; Pull Out Terminal</p>
        <div class="splash-loader" role="status" aria-label="Loading">
          <div class="splash-loader-track">
            <div class="splash-loader-fill" />
          </div>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonPage, IonContent } from '@ionic/vue';
import { onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';

const router = useRouter();
const authStore = useAuthStore();

// Shows the splash for a minimum beat so the brand mark (and its entrance
// choreography below) is always visible, not just while real startup work
// (auth/data loading) is in progress.
const MIN_SPLASH_MS = 850;

onMounted(() => {
  setTimeout(() => {
    router.replace(authStore.isAuthenticated ? '/app/home' : '/login');
  }, MIN_SPLASH_MS);
});
</script>

<style scoped>
.splash {
  --background: var(--app-navy);
}

/* Ionic slots page content into its own shadow-DOM scroll wrapper, which always
   top-aligns it — flex-centering the ion-content host itself has no effect on
   slotted children, so the centering has to live on an inner wrapper instead. */
.splash-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100%;
  color: var(--app-surface-raised);
  text-align: center;
}

@keyframes splash-pop {
  from { opacity: 0; transform: scale(0.92); }
  to   { opacity: 1; transform: scale(1); }
}
@keyframes splash-rise {
  from { opacity: 0; transform: translateY(10px); }
  to   { opacity: 1; transform: translateY(0); }
}
/* Terminal-boot sweep — a flat, bright indeterminate bar standing in for a
   generic spinner (DESIGN.md: "a dock terminal, not a dashboard"), not a
   reuse of ScanModal's distinct vertical scan-line motif. */
@keyframes splash-loader-sweep {
  from { transform: translateX(-120%); }
  to   { transform: translateX(220%); }
}

.splash-logo {
  width: 104px;
  height: 104px;
  margin-bottom: 20px;
  animation: splash-pop 480ms cubic-bezier(0.16, 1, 0.3, 1) both;
}

.splash-title {
  margin: 0;
  font-size: var(--app-text-headline-size);
  font-weight: var(--app-text-headline-weight);
  animation: splash-rise 420ms cubic-bezier(0.25, 1, 0.5, 1) both;
  animation-delay: 120ms;
}

.splash-tagline {
  margin: 4px 0 24px;
  font-size: var(--app-text-label-size);
  letter-spacing: var(--app-text-label-tracking);
  color: var(--app-teal-tint);
  animation: splash-rise 420ms cubic-bezier(0.25, 1, 0.5, 1) both;
  animation-delay: 200ms;
}

.splash-loader {
  animation: splash-rise 420ms cubic-bezier(0.25, 1, 0.5, 1) both;
  animation-delay: 280ms;
}
.splash-loader-track {
  position: relative;
  width: 120px;
  height: 3px;
  overflow: hidden;
  border-radius: var(--app-radius-chip);
  background: var(--app-navy-tint);
}
.splash-loader-fill {
  position: absolute;
  inset: 0;
  width: 40%;
  border-radius: var(--app-radius-chip);
  background: var(--app-teal);
  animation: splash-loader-sweep 1.3s cubic-bezier(0.45, 0, 0.55, 1) infinite;
}
</style>
