<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/app/home" />
        </ion-buttons>
        <ion-title>Pull Out History</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <ion-refresher slot="fixed" @ionRefresh="onRefresh">
        <ion-refresher-content></ion-refresher-content>
      </ion-refresher>

      <div v-if="isLoading" class="state-pad">
        <ion-spinner name="crescent" color="primary" />
      </div>

      <div v-else-if="error" class="state-pad">
        <p>{{ error }}</p>
        <ion-button fill="outline" size="small" @click="load">Retry</ion-button>
      </div>

      <div v-else-if="groups.length === 0" class="state-pad">
        <p>No pull out requests yet.</p>
      </div>

      <template v-else>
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
      </template>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton,
  IonChip, IonIcon, IonSpinner, IonButton, IonRefresher, IonRefresherContent,
} from '@ionic/vue';
import { checkmarkCircleOutline, timeOutline, paperPlaneOutline } from 'ionicons/icons';
import { ref, onMounted } from 'vue';
import { ApiService, ApiError } from '@/services/api.service';
import type { PullOutHeader, PullOutStatus, Store } from '@/types';

type StatusVariant = 'pending' | 'completed';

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
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function statusInfo(status: PullOutStatus): { variant: StatusVariant; icon: string; label: string } {
  switch (status) {
    case 'Completed': return { variant: 'completed', icon: checkmarkCircleOutline, label: 'Completed' };
    case 'Submitted': return { variant: 'pending', icon: paperPlaneOutline, label: 'Submitted' };
    default:          return { variant: 'pending', icon: timeOutline, label: 'Open' };
  }
}

async function load(): Promise<void> {
  isLoading.value = true;
  error.value = null;
  try {
    const [stores, headers] = await Promise.all([
      ApiService.getStores(),
      ApiService.getPullOutHeaders(),
    ]);

    const storeNameByCode = new Map(stores.map((s) => [s.no, s.name]));
    // customerStore may already be a display name (free-text field, no FK) — only
    // resolve through the store list when it matches a known store number.
    const storeName = (customerStore: string) => storeNameByCode.get(customerStore) ?? customerStore;

    // Items-summary line count is fetched per header — cheap while Pull Out volume
    // is small (new, bespoke table); revisit if this list grows into the thousands.
    const lineCounts = await Promise.all(
      (headers as PullOutHeader[]).map((h) => ApiService.getPullOutLines(h.no).then((lines) => lines.length).catch(() => 0)),
    );

    const entries: Entry[] = (headers as PullOutHeader[]).map((h, i) => {
      const { variant, icon, label } = statusInfo(h.status);
      const count = lineCounts[i];
      return {
        key: `po-${h.id}`,
        referenceNo: h.no,
        storeName: storeName(h.customerStore),
        dateKey: (h.requestedDate || '').slice(0, 10),
        summary: `${count} item${count === 1 ? '' : 's'}${h.externalReference ? ` · Ref ${h.externalReference}` : ''}`,
        statusVariant: variant,
        statusLabel: label,
        statusIcon: icon,
      };
    });

    const byGroup = new Map<string, Group>();
    for (const entry of entries) {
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
    error.value = err instanceof ApiError ? err.message : 'Failed to load pull out history.';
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
  font-size: 0.875rem;
}

.entry-summary {
  color: var(--app-fg-muted);
  font-size: 0.8125rem;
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
  font-size: 14px;
  margin-right: 4px;
}
</style>
