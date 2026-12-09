<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/app/transfer-orders" />
        </ion-buttons>
        <ion-title class="data-mono">{{ header?.externalDocumentNo ?? header?.no ?? 'Receive Items' }}</ion-title>
        <ion-buttons slot="end">
          <ProfileMenu />
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <div v-if="!header" class="state-msg error">
        Order not found — go back to Transfer Orders and select it again.
      </div>

      <template v-else>
        <div class="header-card">
          <div class="row-sub">{{ header.transferFromName }}</div>
          <div class="row-sub">Receipt date: {{ header.receiptDate }}</div>
        </div>

        <transition name="state-fade" mode="out-in">
          <div v-if="isLoadingLines" key="loading" class="state-msg">
            <ion-spinner name="crescent" color="primary" /> Loading items…
          </div>

          <div v-else key="list" class="row-list">
            <div v-for="line in lines" :key="line.id" class="row-item">
              <div class="row-main">
                <div class="data-mono">{{ line.itemNo }}</div>
                <div class="row-sub">{{ line.description }}</div>
              </div>
              <div class="row-main">
                <div class="data-mono">Qty: {{ line.quantity }}</div>
                <ion-input
                  type="number"
                  label="Received"
                  label-placement="stacked"
                  v-model.number="receivedQty[line.id]"
                  class="received-input"
                />
              </div>
            </div>
          </div>
        </transition>

        <ion-item class="form-field" lines="full">
          <ion-label>Discrepancy</ion-label>
          <ion-select v-model="discrepancyType" interface="popover">
            <ion-select-option v-for="d in DISCREPANCY_VALUES" :key="d" :value="d">{{ d }}</ion-select-option>
          </ion-select>
        </ion-item>

        <ion-item class="form-field" lines="full">
          <ion-textarea label="Comment" label-placement="stacked" v-model="comment" auto-grow placeholder="Optional notes" />
        </ion-item>

        <ion-button expand="block" :disabled="isSubmitting" @click="submitReceipt">
          {{ isSubmitting ? 'Submitting…' : 'Submit Receipt' }}
        </ion-button>
      </template>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton,
  IonItem, IonLabel, IonSelect, IonSelectOption, IonInput, IonTextarea, IonButton,
  IonSpinner, toastController,
} from '@ionic/vue';
import { computed, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { DiscrepancyType, ReceiveDraftState } from '@/types';
import { ApiService } from '@/services/api.service';
import { StorageService } from '@/services/storage.service';
import { useTransferOrdersStore } from '@/stores/transferOrders.store';
import ProfileMenu from '@/components/ProfileMenu.vue';

const DISCREPANCY_VALUES: DiscrepancyType[] = ['None', 'Shortage', 'Overage', 'Damaged', 'WrongItem'];

const route = useRoute();
const router = useRouter();
const transferOrders = useTransferOrdersStore();

const headerId = route.params.id as string;
// Looked up from the list the Transfer Orders screen already loaded — no
// dedicated "get header by id" endpoint exists server-side. Direct navigation
// to this URL without visiting the list first (e.g. a page refresh) falls
// through to the "Order not found" state above.
const header = computed(() => transferOrders.getHeaderById(headerId));

const isLoadingLines = ref(true);
const lines = computed(() => transferOrders.linesByHeaderId[headerId] ?? []);
const receivedQty = reactive<Record<string, number>>({});
const discrepancyType = ref<DiscrepancyType>('None');
const comment = ref('');
const isSubmitting = ref(false);

// Resume an in-progress edit, if one exists for this Transfer Order.
const savedDraft = StorageService.getReceiveDrafts<ReceiveDraftState>()[headerId];
if (savedDraft) {
  discrepancyType.value = savedDraft.discrepancyType;
  comment.value = savedDraft.comment;
}

if (header.value) {
  transferOrders.loadLinesForHeader(headerId).finally(() => { isLoadingLines.value = false; });
} else {
  isLoadingLines.value = false;
}

watch(lines, (ls) => {
  for (const l of ls) {
    if (!(l.id in receivedQty)) receivedQty[l.id] = savedDraft?.receivedQty[l.id] ?? l.quantity;
  }
}, { immediate: true });

/** Only counts as an "unfinished session" worth surfacing on Home once the
 * operator has actually changed something — just opening the screen doesn't. */
function isDirty(): boolean {
  if (discrepancyType.value !== 'None' || comment.value.trim()) return true;
  return lines.value.some((l) => receivedQty[l.id] !== l.quantity);
}

function persistDraft(): void {
  if (!header.value) return;
  if (!isDirty()) { StorageService.removeReceiveDraft(headerId); return; }
  StorageService.setReceiveDraft<ReceiveDraftState>(headerId, {
    meta: {
      id: headerId,
      type: 'transfer-order',
      storeName: header.value.transferFromName,
      postingDate: header.value.postingDate || header.value.receiptDate,
      externalDocumentNo: header.value.externalDocumentNo ?? '',
      updatedAt: new Date().toISOString(),
    },
    receivedQty: { ...receivedQty },
    discrepancyType: discrepancyType.value,
    comment: comment.value,
  });
}

watch([receivedQty, discrepancyType, comment], persistDraft, { deep: true });

/** Partial-receipt validation: a negative/non-numeric qty is always rejected, and a
 * quantity mismatch with Discrepancy still at "None" is rejected too — the discrepancy
 * record is only trustworthy (PRODUCT.md principle #4) if it's never silently wrong. */
function validateReceipt(): string | null {
  for (const line of lines.value) {
    const qty = receivedQty[line.id];
    if (!Number.isFinite(qty) || qty < 0) {
      return `"${line.description}" has an invalid received quantity.`;
    }
    if (qty !== line.quantity && discrepancyType.value === 'None') {
      return `"${line.description}" received quantity (${qty}) doesn't match expected (${line.quantity}) — select a Discrepancy type.`;
    }
  }
  return null;
}

async function submitReceipt(): Promise<void> {
  if (!header.value) return;
  const validationError = validateReceipt();
  if (validationError) {
    (await toastController.create({ message: validationError, duration: 3500, color: 'warning' })).present();
    return;
  }
  isSubmitting.value = true;
  try {
    for (const line of lines.value) {
      const qty = receivedQty[line.id];
      if (qty !== line.quantity) {
        await transferOrders.updateLineQty(line.id, headerId, qty);
      }
    }
    const { receiptNo } = await ApiService.postTransferReceipt(header.value.no, discrepancyType.value, comment.value);
    StorageService.removeReceiveDraft(headerId);
    (await toastController.create({ message: `Receipt ${receiptNo} posted.`, duration: 2500, color: 'success' })).present();
    router.replace('/app/transfer-orders');
  } catch (e) {
    (await toastController.create({
      message: e instanceof Error ? e.message : 'Failed to submit receipt.',
      duration: 3000,
      color: 'danger',
    })).present();
  } finally {
    isSubmitting.value = false;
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

.header-card {
  background: var(--app-surface-raised);
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  padding: 12px 16px;
  margin-bottom: 12px;
}

.row-list { border-top: 1px solid var(--app-border); margin-bottom: 12px; }
.row-item {
  background: var(--app-surface-raised);
  border-bottom: 1px solid var(--app-border);
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.row-main { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.row-sub { color: var(--app-fg-muted); font-size: var(--app-text-label-size); }
.received-input { max-width: 110px; text-align: right; }
</style>
