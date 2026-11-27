<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/app/home" />
        </ion-buttons>
        <ion-title>Transfer Orders</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-item>
        <ion-label>Customer / Store</ion-label>
        <ion-select v-model="selectedLocationCode" interface="popover" placeholder="Select store">
          <ion-select-option v-for="s in stores" :key="s.id" :value="s.locationCode">{{ s.name }}</ion-select-option>
        </ion-select>
      </ion-item>

      <ion-item>
        <ion-label>Receive Date</ion-label>
        <ion-datetime-button datetime="receiveDate" />
      </ion-item>
      <ion-modal :keep-contents-mounted="true">
        <ion-datetime id="receiveDate" presentation="date" v-model="selectedDate" />
      </ion-modal>

      <div v-if="transferOrders.isLoading" class="state-msg">
        <ion-spinner name="crescent" color="primary" /> Loading deliveries…
      </div>
      <div v-else-if="transferOrders.error" class="state-msg error">{{ transferOrders.error }}</div>
      <div v-else-if="!selectedLocationCode || !selectedDate" class="state-msg">
        Select a store and receive date to see incoming deliveries.
      </div>
      <div v-else-if="transferOrders.headers.length === 0" class="state-msg">
        No deliveries found for this store and date.
      </div>

      <div v-else class="row-list">
        <div v-for="h in transferOrders.headers" :key="h.id" class="row-item">
          <div class="row-main">
            <div class="row-doc data-mono">{{ h.externalDocumentNo || h.no }}</div>
            <div class="row-sub">{{ h.transferFromName }}</div>
            <div class="row-qty data-mono">
              {{ totalQty(h.id) === null ? '—' : `${totalQty(h.id)} units` }}
            </div>
          </div>

          <div class="row-controls">
            <ion-select
              v-model="rowDiscrepancy[h.id]"
              interface="popover"
              class="row-discrepancy"
              :disabled="submittedIds.has(h.id)"
            >
              <ion-select-option v-for="d in DISCREPANCY_VALUES" :key="d" :value="d">{{ d }}</ion-select-option>
            </ion-select>

            <ion-chip v-if="submittedIds.has(h.id)" class="status-completed">
              <ion-icon :icon="checkmarkCircleOutline" />
              <ion-label>Submitted</ion-label>
            </ion-chip>

            <ion-button
              fill="outline"
              size="small"
              :router-link="`/app/transfer-orders/${h.id}/receive`"
              :disabled="submittedIds.has(h.id)"
            >View Items</ion-button>

            <ion-button
              size="small"
              :disabled="submittedIds.has(h.id) || submittingId === h.id"
              @click="quickSubmit(h)"
            >{{ submittingId === h.id ? 'Submitting…' : 'Submit' }}</ion-button>
          </div>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton,
  IonItem, IonLabel, IonSelect, IonSelectOption, IonDatetimeButton, IonModal, IonDatetime,
  IonSpinner, IonButton, IonChip, IonIcon, toastController,
} from '@ionic/vue';
import { checkmarkCircleOutline } from 'ionicons/icons';
import { ref, watch, reactive } from 'vue';
import type { Store, TransferHeader, DiscrepancyType } from '@/types';
import { ApiService } from '@/services/api.service';
import { useTransferOrdersStore } from '@/stores/transferOrders.store';

const DISCREPANCY_VALUES: DiscrepancyType[] = ['None', 'Shortage', 'Overage', 'Damaged', 'WrongItem'];

const transferOrders = useTransferOrdersStore();

const stores = ref<Store[]>([]);
const selectedLocationCode = ref<string | undefined>();
const selectedDate = ref<string | undefined>();

// Quick-flag discrepancy per row, independent of the detailed Receive Items screen's
// own discrepancy/comment — defaults to 'None' for every row as soon as it loads.
const rowDiscrepancy = reactive<Record<string, DiscrepancyType>>({});
const submittedIds = ref(new Set<string>());
const submittingId = ref<string | null>(null);

ApiService.getStores().then((s) => { stores.value = s; }).catch(() => { stores.value = []; });

watch([selectedLocationCode, selectedDate], async ([loc, date]) => {
  if (!loc || !date) return;
  await transferOrders.loadHeaders({ transferToCode: loc, receiptDate: date.slice(0, 10) });
  for (const h of transferOrders.headers) {
    if (!(h.id in rowDiscrepancy)) rowDiscrepancy[h.id] = 'None';
  }
  submittedIds.value = new Set();
  // Fire-and-forget: fills in each row's total-quantity column as lines arrive.
  transferOrders.loadAllLinesForHeaders();
});

function totalQty(headerId: string): number | null {
  return transferOrders.totalQtyForHeader(headerId);
}

/** List-level shortcut: posts the receipt straight from this row using only the
 * quick-flag discrepancy dropdown and no comment. The full Receive Items screen
 * is the detailed path (per-line received qty + comment); this is the "nothing
 * to check, just confirm it" path. */
async function quickSubmit(h: TransferHeader): Promise<void> {
  submittingId.value = h.id;
  try {
    await ApiService.postTransferReceipt(h.no, rowDiscrepancy[h.id] ?? 'None', '');
    submittedIds.value = new Set([...submittedIds.value, h.id]);
    (await toastController.create({ message: 'Receipt submitted.', duration: 2000, color: 'success' })).present();
  } catch (e) {
    (await toastController.create({
      message: e instanceof Error ? e.message : 'Failed to submit receipt.',
      duration: 3000,
      color: 'danger',
    })).present();
  } finally {
    submittingId.value = null;
  }
}
</script>

<style scoped>
.state-msg {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 24px 0;
  color: var(--app-fg-muted);
}
.state-msg.error { color: var(--app-status-damage); }

.row-list {
  border-top: 1px solid var(--app-border);
}
.row-item {
  background: var(--app-surface-raised);
  border-bottom: 1px solid var(--app-border);
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.row-main {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.row-doc { font-size: 0.9375rem; color: var(--app-fg); }
.row-sub { color: var(--app-fg-muted); font-size: 0.8125rem; flex: 1; }
.row-qty { color: var(--app-fg-muted); }
.row-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.row-discrepancy {
  max-width: 140px;
}
</style>
