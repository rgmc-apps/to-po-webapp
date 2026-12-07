<template>
  <ion-app>
    <ion-split-pane content-id="main-content" when="md">
      <ion-menu content-id="main-content" type="overlay" :disabled="isPublicRoute">
        <AppMenu />
      </ion-menu>
      <ion-router-outlet id="main-content" />
    </ion-split-pane>
  </ion-app>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import { IonApp, IonSplitPane, IonMenu, IonRouterOutlet, toastController } from '@ionic/vue';
import { useNetworkStatus } from '@/composables/useNetworkStatus';
import AppMenu from '@/components/AppMenu.vue';

// Must match main.ts's router guard PUBLIC_ROUTES — the menu has nothing to
// show (and nowhere useful to navigate) on the unauthenticated splash/login screens.
const PUBLIC_ROUTES = ['/splash', '/login'];
const route = useRoute();
const isPublicRoute = computed(() => PUBLIC_ROUTES.includes(route.path));

const { isOnline } = useNetworkStatus();

let prevOnline = isOnline.value;
watch(isOnline, async (online) => {
  if (prevOnline && !online) {
    const toast = await toastController.create({
      message: "You're offline — reconnect before submitting a receipt or pull-out.",
      duration: 4500,
      position: 'top',
      color: 'dark',
    });
    await toast.present();
  } else if (!prevOnline && online) {
    const toast = await toastController.create({
      message: 'Back online — connection restored.',
      duration: 3500,
      position: 'top',
      color: 'success',
    });
    await toast.present();
  }
  prevOnline = online;
});
</script>
