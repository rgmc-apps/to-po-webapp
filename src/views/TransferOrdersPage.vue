<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-menu-button />
        </ion-buttons>
        <ion-title>Transfer Orders</ion-title>
        <ion-buttons slot="end">
          <ProfileMenu />
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-item class="form-field" lines="full" button @click="showStorePicker = true">
        <ion-label>Customer / Store</ion-label>
        <ion-note slot="end">{{ selectedStoreName ?? 'Select store' }}</ion-note>
      </ion-item>
      <ion-modal :is-open="showStorePicker" @did-dismiss="showStorePicker = false">
        <StorePickerModal title="Customer / Store" :items="storeItems" @select="onSelectStore" @close="showStorePicker = false" />
      </ion-modal>

      <ion-item class="form-field" lines="full">
        <ion-label>Receive Date</ion-label>
        <ion-datetime-button datetime="receiveDate" />
      </ion-item>
      <ion-modal :keep-contents-mounted="true">
        <ion-datetime id="receiveDate" presentation="date" v-model="selectedDate" />
      </ion-modal>

      <transition name="state-fade" mode="out-in">
        <div v-if="transferOrders.isLoading" key="loading" class="state-msg">
          <ion-spinner name="crescent" color="primary" /> Loading deliveries…
        </div>
        <div v-else-if="transferOrders.error" key="error" class="state-msg error">{{ transferOrders.error }}</div>
        <div v-else-if="!selectedLocationCode || !selectedDate" key="prompt" class="state-msg">
          Select a store and receive date to see incoming deliveries.
        </div>
        <div v-else-if="transferOrders.headers.length === 0" key="empty" class="state-msg">
          No deliveries found for this store and date.
        </div>

        <div v-else key="list" class="row-list">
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
                :router-link="`/app/transfer-orders/${h.id}/receive`"
                :disabled="submittedIds.has(h.id)"
              >View Items</ion-button>

              <ion-button
                :disabled="submittedIds.has(h.id) || submittingId === h.id"
                @click="quickSubmit(h)"
              >{{ submittingId === h.id ? 'Submitting…' : 'Submit' }}</ion-button>
            </div>
          </div>
        </div>
      </transition>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton,
  IonItem, IonLabel, IonNote, IonDatetimeButton, IonModal, IonDatetime,
  IonSpinner, IonButton, IonChip, IonIcon, toastController, alertController,
} from '@ionic/vue';
import { checkmarkCircleOutline } from 'ionicons/icons';
import { ref, watch, reactive, computed } from 'vue';
import type { Store, TransferHeader, DiscrepancyType } from '@/types';
import { ApiService } from '@/services/api.service';
import { useTransferOrdersStore } from '@/stores/transferOrders.store';
import ProfileMenu from '@/components/ProfileMenu.vue';
import StorePickerModal from '@/components/StorePickerModal.vue';

const DISCREPANCY_VALUES: DiscrepancyType[] = ['None', 'Shortage', 'Overage', 'Damaged', 'WrongItem'];

const transferOrders = useTransferOrdersStore();

const stores = ref<Store[]>([]);
const selectedLocationCode = ref<string | undefined>();
const selectedDate = ref<string | undefined>();
const showStorePicker = ref(false);
const storeItems = computed(() => stores.value.map((s) => ({ value: s.locationCode, label: s.name })));
const selectedStoreName = computed(() => stores.value.find((s) => s.locationCode === selectedLocationCode.value)?.name);

function onSelectStore(value: string) {
  selectedLocationCode.value = value;
  showStorePicker.value = false;
}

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
 * quick-flag discrepancy dropdown. The full Receive Items screen is the detailed
 * path (per-line received qty + comment); this is the "nothing to check, just
 * confirm it" path — so its safety net is a reason-for-discrepancy prompt plus
 * an explicit confirm, not full quantity validation (there's no qty input here). */
async function quickSubmit(h: TransferHeader): Promise<void> {
  const docLabel = h.externalDocumentNo || h.no;
  const discrepancy = rowDiscrepancy[h.id] ?? 'None';

  let comment = '';
  if (discrepancy !== 'None') {
    const reasonAlert = await alertController.create({
      header: 'Describe the discrepancy',
      message: `A brief reason is required to flag "${discrepancy}" for ${docLabel}.`,
      inputs: [{ name: 'comment', type: 'text', placeholder: 'e.g. 2 units short, box damaged in transit' }],
      buttons: [{ text: 'Cancel', role: 'cancel' }, { text: 'Continue', role: 'confirm' }],
    });
    await reasonAlert.present();
    const { role, data } = await reasonAlert.onDidDismiss();
    if (role !== 'confirm') return;
    comment = (data?.values?.comment ?? '').trim();
    if (!comment) {
      (await toastController.create({
        message: 'A reason is required to submit a discrepancy.', duration: 2500, color: 'warning',
      })).present();
      return;
    }
  }

  const confirmAlert = await alertController.create({
    header: 'Submit receipt?',
    message: `This posts a real Business Central transfer receipt for ${docLabel} and cannot be undone.`,
    buttons: [{ text: 'Cancel', role: 'cancel' }, { text: 'Submit', role: 'confirm' }],
  });
  await confirmAlert.present();
  const { role: confirmRole } = await confirmAlert.onDidDismiss();
  if (confirmRole !== 'confirm') return;

  submittingId.value = h.id;
  try {
    await ApiService.postTransferReceipt(h.no, discrepancy, comment);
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
.row-doc { font-size: var(--app-text-body-size); color: var(--app-fg); }
.row-sub { color: var(--app-fg-muted); font-size: var(--app-text-label-size); flex: 1; }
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
