<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>RGMC Transfer Order / Pull Out Web Application</ion-title>
        <ion-buttons slot="end">
          <ion-button @click="toggleTheme">
            <ion-icon :icon="isDark ? sunnyOutline : moonOutline" slot="icon-only" />
          </ion-button>
          <ion-button @click="onLogout">
            <ion-icon :icon="logOutOutline" slot="icon-only" />
          </ion-button>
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
import { ref, onMounted } from 'vue';
import { IonPage, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent } from '@ionic/vue';
import { sunnyOutline, moonOutline, logOutOutline } from 'ionicons/icons';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';

const router = useRouter();
const authStore = useAuthStore();

/* Operator-switched theme (PRODUCT.md: "not purely OS-preference-driven" — the same
 * person moves between a bright office and a dim dock in one shift, so this is an
 * explicit toggle persisted per-device, not derived from prefers-color-scheme). */
const THEME_KEY = 'topo_theme';
const isDark = ref(false);

onMounted(() => {
  const saved = localStorage.getItem(THEME_KEY);
  isDark.value = saved === 'dark';
  applyTheme();
});

function applyTheme(): void {
  if (isDark.value) {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
}

function toggleTheme(): void {
  isDark.value = !isDark.value;
  localStorage.setItem(THEME_KEY, isDark.value ? 'dark' : 'light');
  applyTheme();
}

function onLogout(): void {
  authStore.logout();
  router.replace('/login');
}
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
  font-size: 1.0625rem;
  font-weight: 600;
  color: var(--app-fg);
}

.home-user-sub {
  margin-top: 2px;
  font-size: 0.8125rem;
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
  font-weight: 500;
}

.home-btn-secondary {
  --color: var(--app-navy);
  --border-color: var(--app-navy-tint);
}
</style>
