<template>
  <ion-header>
    <ion-toolbar>
      <ion-title>Profile</ion-title>
      <ion-buttons slot="end">
        <ion-button @click="$emit('close')"><ion-icon :icon="closeOutline" slot="icon-only" /></ion-button>
      </ion-buttons>
    </ion-toolbar>
  </ion-header>
  <ion-content class="ion-padding">
    <p class="profile-section-label">Account</p>
    <ion-list lines="full" class="profile-list">
      <ion-item>
        <ion-label><p>Name</p><h3>{{ authStore.user?.displayName ?? '—' }}</h3></ion-label>
      </ion-item>
      <ion-item>
        <ion-label><p>Username</p><h3>{{ authStore.user?.username ?? '—' }}</h3></ion-label>
      </ion-item>
      <ion-item>
        <ion-label><p>Brand</p><h3>{{ authStore.brand?.displayName ?? '—' }}</h3></ion-label>
      </ion-item>
      <ion-item>
        <ion-label><p>Company</p><h3>{{ authStore.company?.displayName ?? '—' }}</h3></ion-label>
      </ion-item>
    </ion-list>

    <p class="profile-section-label">Deployment</p>
    <ion-list lines="full" class="profile-list">
      <ion-item>
        <ion-label><p>App version</p><h3 class="data-mono">{{ appVersion }}</h3></ion-label>
      </ion-item>
      <ion-item>
        <ion-label><p>Build</p><h3 class="data-mono">{{ appBuild }}</h3></ion-label>
      </ion-item>
      <ion-item>
        <ion-label><p>API endpoint</p><h3 class="data-mono">{{ apiBaseUrl }}</h3></ion-label>
      </ion-item>
    </ion-list>
  </ion-content>
</template>

<script setup lang="ts">
import {
  IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent, IonList, IonItem, IonLabel,
} from '@ionic/vue';
import { closeOutline } from 'ionicons/icons';
import { useAuthStore } from '@/stores/auth.store';
import { APP_VERSION } from '@/version';

defineEmits<{ close: [] }>();

const authStore = useAuthStore();
const appVersion = APP_VERSION;
const appBuild = __APP_BUILD__;
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '(relative /bc proxy)';
</script>

<style scoped>
/* Section eyebrow — Label size/tracking, bolder weight for divider emphasis */
.profile-section-label {
  margin: 16px 0 4px;
  font-size: var(--app-text-label-size);
  font-weight: 600;
  letter-spacing: var(--app-text-label-tracking);
  text-transform: uppercase;
  color: var(--app-fg-muted);
}
.profile-section-label:first-child { margin-top: 0; }
.profile-list { margin-bottom: 8px; }
</style>
