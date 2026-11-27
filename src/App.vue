<template>
  <ion-app>
    <ion-router-outlet />
  </ion-app>
</template>

<script setup lang="ts">
import { watch } from 'vue';
import { IonApp, IonRouterOutlet, toastController } from '@ionic/vue';
import { useNetworkStatus } from '@/composables/useNetworkStatus';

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
