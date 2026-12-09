<template>
  <ion-content class="menu-content">
    <div class="menu-brand">
      <img src="/static/logo_transparent.png" alt="" class="menu-logo" />
      <span class="menu-brand-text">RGMC TO/PO</span>
    </div>

    <ion-list class="menu-list" lines="none">
      <ion-menu-toggle :auto-hide="false">
        <ion-item
          button
          router-direction="root"
          router-link="/app/home"
          :class="{ 'menu-item-active': isActive('/app/home') }"
          class="menu-item"
        >
          <ion-icon :icon="homeOutline" slot="start" />
          <ion-label>Home</ion-label>
        </ion-item>
      </ion-menu-toggle>

      <div v-for="group in NAV_GROUPS" :key="group.label" class="menu-group">
        <p class="menu-group-label">{{ group.label }}</p>
        <ion-menu-toggle v-for="item in group.items" :key="item.path" :auto-hide="false">
          <ion-item
            button
            router-direction="root"
            :router-link="item.path"
            :class="{ 'menu-item-active': isActive(item.path) }"
            class="menu-item"
          >
            <ion-icon :icon="item.icon" slot="start" />
            <ion-label>{{ item.label }}</ion-label>
          </ion-item>
        </ion-menu-toggle>
      </div>
    </ion-list>
  </ion-content>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router';
import { IonContent, IonList, IonItem, IonLabel, IonIcon, IonMenuToggle } from '@ionic/vue';
import {
  homeOutline, swapHorizontalOutline, cubeOutline, timeOutline, archiveOutline,
} from 'ionicons/icons';

// Grouped by workflow (not a flat list) — Transfer Orders and Pull Out are two
// distinct document types with their own history, so each gets its own labeled
// group instead of interleaving both histories at the bottom of one long list.
const NAV_GROUPS = [
  {
    label: 'Transfer Orders',
    items: [
      { path: '/app/transfer-orders', label: 'Transfer Orders', icon: swapHorizontalOutline },
      { path: '/app/to-history', label: 'History', icon: timeOutline },
    ],
  },
  {
    label: 'Pull Out',
    items: [
      { path: '/app/pull-out', label: 'Pull Out', icon: cubeOutline },
      { path: '/app/po-history', label: 'History', icon: archiveOutline },
    ],
  },
];

const route = useRoute();

function isActive(path: string): boolean {
  return route.path === path || route.path.startsWith(`${path}/`);
}
</script>

<style scoped>
.menu-content {
  --background: var(--app-navy);
}

.menu-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 20px 16px;
}
.menu-logo { width: 32px; height: 32px; }
.menu-brand-text {
  font-weight: var(--app-text-title-weight);
  font-size: var(--app-text-title-size);
  color: var(--app-surface-raised);
}

.menu-list {
  background: transparent;
  padding: 8px;
}
.menu-item {
  --background: transparent;
  --color: var(--app-teal-tint);
  --border-radius: var(--app-radius-md);
  margin-bottom: 2px;
  font-size: var(--app-text-body-size);
  font-weight: var(--app-text-label-weight);
}
.menu-item-active {
  --background: var(--app-teal);
  --color: var(--app-navy-shade);
}

.menu-group {
  margin-top: 16px;
}
.menu-group-label {
  margin: 0 0 4px;
  padding: 0 12px;
  font-size: var(--app-text-label-size);
  font-weight: 600;
  letter-spacing: var(--app-text-label-tracking);
  text-transform: uppercase;
  color: var(--app-teal-tint);
}
</style>
