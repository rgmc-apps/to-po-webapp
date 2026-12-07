<template>
  <ion-page>
    <ion-content class="ion-padding splash">
      <img class="splash-logo" src="/static/logo.png" alt="RGMC Transfer Order / Pull Out Web Application" />
      <ion-spinner name="crescent" color="light" />
      <p>RGMC Transfer Order / Pull Out Web Application</p>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonPage, IonContent, IonSpinner } from '@ionic/vue';
import { onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';

const router = useRouter();
const authStore = useAuthStore();

// Shows the splash for a minimum beat so the brand mark is always visible,
// not just while real startup work (auth/data loading) is in progress.
const MIN_SPLASH_MS = 700;

onMounted(() => {
  setTimeout(() => {
    router.replace(authStore.isAuthenticated ? '/app/home' : '/login');
  }, MIN_SPLASH_MS);
});
</script>

<style scoped>
.splash {
  --background: var(--app-navy);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--app-surface-raised);
  text-align: center;
}

.splash-logo {
  width: 104px;
  height: 104px;
  margin-bottom: 20px;
}

.splash ion-spinner {
  margin-bottom: 12px;
}
</style>
