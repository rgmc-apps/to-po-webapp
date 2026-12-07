<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-menu-button />
        </ion-buttons>
        <ion-title>Transfer Order History</ion-title>
        <ion-buttons slot="end">
          <ProfileMenu />
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <ion-refresher slot="fixed" @ionRefresh="onRefresh">
        <ion-refresher-content></ion-refresher-content>
      </ion-refresher>

      <transition name="state-fade" mode="out-in">
        <div v-if="isLoading" key="loading" class="state-pad">
          <ion-spinner name="crescent" color="primary" />
        </div>

        <div v-else-if="error" key="error" class="state-pad">
          <p>{{ error }}</p>
          <ion-button fill="outline" size="small" @click="load">Retry</ion-button>
        </div>

        <div v-else-if="groups.length === 0" key="empty" class="state-pad">
          <p>No transfer order activity in the last 60 days.</p>
        </div>

        <div v-else key="list" class="group-list">
          <div v-for="group in groups" :key="group.key">
            <div class="group-header">{{ group.label }}</div>
            <div v-for="entry in group.entries" :key="entry.key" class="list-item">
              <div class="entry-main">
                <div class="data-mono entry-ref">{{ entry.referenceNo }}</div>
                <div class="entry-summary">{{ entry.summary }}</div>
              </div>
              <ion-chip :class="`status-${entry.statusVariant}`">
                <ion-icon :icon="entry.statusIcon" />
                <span>{{ entry.statusLabel }}</span>
              </ion-chip>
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
  IonChip, IonIcon, IonSpinner, IonButton, IonRefresher, IonRefresherContent,
} from '@ionic/vue';
import { checkmarkCircleOutline, timeOutline, arrowDownCircleOutline, arrowUpCircleOutline, warningOutline } from 'ionicons/icons';
import { ref, onMounted } from 'vue';
import { ApiService, ApiError } from '@/services/api.service';
import type { TransferReceiptHeader, TransferHeader, Store, DiscrepancyType } from '@/types';
import ProfileMenu from '@/components/ProfileMenu.vue';

type StatusVariant = 'completed' | 'pending' | 'shortage' | 'overage' | 'damage';

interface Entry {
  key: string;
  referenceNo: string;
  storeName: string;
  dateKey: string;
  summary: string;
  statusVariant: StatusVariant;
  statusLabel: string;
  statusIcon: string;
}

interface Group {
  key: string;
  label: string;
  entries: Entry[];
}

const isLoading = ref(true);
const error = ref<string | null>(null);
const groups = ref<Group[]>([]);

function formatDateLabel(iso: string): string {
  if (!iso) return 'Unknown date';
  const d = new Date(iso);
  // BC's zero-date sentinel (e.g. "0001-01-01") parses as a *valid* Date, not NaN —
  // guard against implausible years too, not just unparseable ones.
  if (Number.isNaN(d.getTime()) || d.getFullYear() < 1900) return 'Unknown date';
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function discrepancyVariant(type: DiscrepancyType): { variant: StatusVariant; icon: string; label: string } {
  switch (type) {
    case 'Shortage':  return { variant: 'shortage', icon: arrowDownCircleOutline, label: 'Shortage' };
    case 'Overage':   return { variant: 'overage',  icon: arrowUpCircleOutline,   label: 'Overage' };
    case 'Damaged':   return { variant: 'damage',   icon: warningOutline,         label: 'Damaged' };
    case 'WrongItem': return { variant: 'damage',   icon: warningOutline,         label: 'Wrong Item' };
    default:          return { variant: 'completed', icon: checkmarkCircleOutline, label: 'Posted' };
  }
}

async function load(): Promise<void> {
  isLoading.value = true;
  error.value = null;
  try {
    const today = new Date();
    const from = new Date(today);
    from.setDate(from.getDate() - 60);
    const fromIso = from.toISOString().slice(0, 10);
    const toIso = today.toISOString().slice(0, 10);

    const [stores, receipts, openHeaders] = await Promise.all([
      ApiService.getStores(),
      ApiService.getTransferReceiptHeaders({ receiptDateFrom: fromIso, receiptDateTo: toIso }),
      ApiService.getTransferHeaders({}),
    ]);

    const storeNameByLocation = new Map(stores.map((s) => [s.locationCode, s.name]));
    const storeName = (locationCode: string) => storeNameByLocation.get(locationCode) || locationCode || 'Unknown store';

    const receiptEntries: Entry[] = (receipts as TransferReceiptHeader[]).map((r) => {
      const { variant, icon, label } = discrepancyVariant(r.discrepancyType);
      const summaryBase = r.discrepancyType === 'None' ? 'Received as expected' : label;
      return {
        key: `receipt-${r.id}`,
        referenceNo: r.no,
        storeName: storeName(r.transferToCode),
        dateKey: (r.postingDate || '').slice(0, 10),
        summary: `${summaryBase} · Doc ${r.externalDocumentNo || '—'}`,
        statusVariant: variant,
        statusLabel: label,
        statusIcon: icon,
      };
    });

    // Not-yet-received transfer orders show up in the same history view as pending —
    // shortcut: this fetches the full transfer-headers list client-side-filtered, no
    // date-range param on the backend call (getTransferHeaders only supports an exact
    // receiptDate match, not a range); fine while order volume is small, revisit with a
    // server-side range filter if this list grows large.
    const pendingEntries: Entry[] = (openHeaders as TransferHeader[])
      .filter((h) => !h.completelyReceived)
      .map((h) => ({
        key: `pending-${h.id}`,
        referenceNo: h.no,
        storeName: storeName(h.transferToCode),
        dateKey: (h.receiptDate || '').slice(0, 10),
        summary: `Awaiting receipt · Doc ${h.externalDocumentNo || '—'}`,
        statusVariant: 'pending' as StatusVariant,
        statusLabel: 'Pending',
        statusIcon: timeOutline,
      }));

    const all = [...receiptEntries, ...pendingEntries];

    const byGroup = new Map<string, Group>();
    for (const entry of all) {
      const groupKey = `${entry.storeName}__${entry.dateKey}`;
      if (!byGroup.has(groupKey)) {
        byGroup.set(groupKey, {
          key: groupKey,
          label: `${entry.storeName} — ${formatDateLabel(entry.dateKey)}`,
          entries: [],
        });
      }
      byGroup.get(groupKey)!.entries.push(entry);
    }

    groups.value = Array.from(byGroup.values()).sort((a, b) => (a.key < b.key ? 1 : -1));
  } catch (err) {
    error.value = err instanceof ApiError ? err.message : 'Failed to load transfer order history.';
  } finally {
    isLoading.value = false;
  }
}

function onRefresh(ev: CustomEvent): void {
  load().finally(() => (ev.target as HTMLIonRefresherElement).complete());
}

onMounted(load);
</script>

<style scoped>
.state-pad {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 48px 16px;
  text-align: center;
  color: var(--app-fg-muted);
}

.group-header {
  font: 600 1.0625rem/1.3 'IBM Plex Sans', -apple-system, 'Segoe UI', system-ui, sans-serif;
  color: var(--app-fg);
  padding: 16px 16px 8px;
}

.list-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: var(--app-surface-raised);
  border-bottom: 1px solid var(--app-border);
  padding: 12px 16px;
}

.entry-main {
  min-width: 0;
}

.entry-ref {
  color: var(--app-fg);
  font-size: var(--app-text-data-size);
}

.entry-summary {
  color: var(--app-fg-muted);
  font-size: var(--app-text-label-size);
  margin-top: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

ion-chip {
  flex-shrink: 0;
  margin: 0;
}

ion-chip ion-icon {
  font-size: 0.875rem;
  margin-right: 4px;
}
</style>
