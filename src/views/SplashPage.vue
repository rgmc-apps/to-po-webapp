<template>
  <ion-page>
    <ion-content class="ion-padding splash">
      <ion-spinner name="crescent" color="primary" />
      <p>TO/PO Web App</p>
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

onMounted(() => {
  router.replace(authStore.isAuthenticated ? '/app/home' : '/login');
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
}
</style>
