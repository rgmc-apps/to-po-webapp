<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/app/pull-out" />
        </ion-buttons>
        <ion-title>Review &amp; Submit</ion-title>
        <ion-buttons slot="end">
          <ProfileMenu />
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-card>
        <ion-card-header>
          <ion-card-subtitle>{{ pullOut.draftHeader.customerStore }} &rarr; {{ pullOut.draftHeader.transferToCode }}</ion-card-subtitle>
          <ion-card-title>{{ pullOut.draftLines.length }} item(s)</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <ion-list lines="full">
            <ion-item v-for="line in pullOut.draftLines" :key="line.tempId">
              <ion-label>
                <h3 class="data-mono">{{ line.itemNo }}</h3>
                <p>{{ line.itemDescription }}</p>
                <p class="data-mono">Bin {{ line.binCode || '—' }}</p>
              </ion-label>
              <ion-note slot="end" class="data-mono line-totals">
                Qty {{ line.quantity }}<br />{{ formatCurrency(line.unitPrice) }}
              </ion-note>
            </ion-item>
          </ion-list>
        </ion-card-content>
      </ion-card>

      <p v-if="pullOut.error" class="error-text">{{ pullOut.error }}</p>

      <ion-button
        expand="block"
        color="primary"
        :disabled="pullOut.isSubmitting || !pullOut.draftLines.length"
        @click="onSubmit"
      >
        <ion-spinner v-if="pullOut.isSubmitting" name="dots" slot="start" />
        {{ pullOut.isSubmitting ? 'Submitting…' : 'Submit Pull Out' }}
      </ion-button>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton,
  IonCard, IonCardHeader, IonCardSubtitle, IonCardTitle, IonCardContent,
  IonList, IonItem, IonLabel, IonNote, IonButton, IonSpinner, toastController,
} from '@ionic/vue';
import { useRouter } from 'vue-router';
import { usePullOutStore } from '@/stores/pullOut.store';
import { formatCurrency } from '@/utils/format';
import ProfileMenu from '@/components/ProfileMenu.vue';

const router = useRouter();
const pullOut = usePullOutStore();

async function onSubmit() {
  const no = await pullOut.submit();
  if (no) {
    const toast = await toastController.create({
      message: `Pull Out ${no} submitted.`,
      duration: 2500,
      color: 'success',
    });
    await toast.present();
    router.replace('/app/po-history');
  }
}
</script>

<style scoped>
.line-totals { text-align: right; font-size: var(--app-text-label-size); }
/* DESIGN.md Inputs/Fields: "error text below the field in Label typography, Damage Red" */
.error-text { color: var(--app-status-damage); font-size: var(--app-text-label-size); font-weight: var(--app-text-label-weight); margin: 8px 4px; }
</style>
