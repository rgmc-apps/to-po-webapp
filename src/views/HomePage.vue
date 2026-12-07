<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-menu-button />
        </ion-buttons>
        <ion-title>RGMC Transfer Order / Pull Out Web Application</ion-title>
        <ion-buttons slot="end">
          <ProfileMenu />
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content class="home-content">
      <div class="home-user-card">
        <div class="home-user-name">{{ authStore.user?.displayName ?? 'Operator' }}</div>
        <div class="home-user-sub">{{ authStore.brand?.displayName }} · {{ authStore.company?.displayName }}</div>
      </div>

      <div class="home-actions">
        <ion-button expand="block" color="primary" class="home-btn-primary" router-link="/app/transfer-orders">
          Transfer Orders
        </ion-button>
        <ion-button expand="block" color="primary" class="home-btn-primary" router-link="/app/pull-out">
          Pull Out
        </ion-button>
        <ion-button expand="block" fill="outline" class="home-btn-secondary" router-link="/app/to-history">
          Transfer Order History
        </ion-button>
        <ion-button expand="block" fill="outline" class="home-btn-secondary" router-link="/app/po-history">
          Pull Out History
        </ion-button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonPage, IonHeader, IonToolbar, IonTitle, IonButtons, IonMenuButton, IonButton, IonContent } from '@ionic/vue';
import { useAuthStore } from '@/stores/auth.store';
import ProfileMenu from '@/components/ProfileMenu.vue';

const authStore = useAuthStore();
</script>

<style scoped>
.home-content {
  --background: var(--app-surface);
}

.home-user-card {
  padding: 16px;
  border-bottom: 1px solid var(--app-border);
  background: var(--app-surface-raised);
}

.home-user-name {
  font-size: var(--app-text-title-size);
  font-weight: var(--app-text-title-weight);
  color: var(--app-fg);
}

.home-user-sub {
  margin-top: 2px;
  font-size: var(--app-text-label-size);
  color: var(--app-fg-muted);
}

.home-actions {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.home-btn-primary,
.home-btn-secondary {
  --border-radius: var(--app-radius-md);
  height: 48px;
}

.home-btn-secondary {
  --color: var(--app-navy);
  --border-color: var(--app-navy-tint);
}
</style>
