<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-menu-button />
        </ion-buttons>
        <ion-title>RGMC Transfer Order / Pull Out Web Application</ion-title>
        <ion-buttons slot="end">
          <ProfileMenu />
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content class="home-content">
      <div class="home-user-card">
        <div class="home-user-name">{{ authStore.user?.displayName ?? 'Operator' }}</div>
        <div class="home-user-sub">{{ authStore.brand?.displayName }} · {{ authStore.company?.displayName }}</div>
      </div>

      <div class="home-drafts">
        <p class="section-label">Transfer Orders</p>
        <div v-if="transferDrafts.length" class="draft-list">
          <div
            v-for="d in transferDrafts"
            :key="d.id"
            class="draft-item"
            @click="router.push(`/app/transfer-orders/${d.id}/receive`)"
          >
            <ion-icon :icon="swapHorizontalOutline" class="draft-icon" />
            <div class="draft-main">
              <div class="draft-store">{{ d.storeName }}</div>
              <div class="draft-sub">
                <span class="data-mono">{{ formatDate(d.postingDate) }}</span>
                <span v-if="d.externalDocumentNo"> · Doc {{ d.externalDocumentNo }}</span>
              </div>
            </div>
            <ion-chip class="status-pending">
              <ion-icon :icon="timeOutline" />
              <ion-label>Draft</ion-label>
            </ion-chip>
          </div>
        </div>
        <p v-else class="empty-hint">No unfinished Transfer Order receipts.</p>

        <p class="section-label">Pull Out</p>
        <div v-if="pullOutDraft" class="draft-list">
          <div class="draft-item" @click="router.push('/app/pull-out')">
            <ion-icon :icon="cubeOutline" class="draft-icon" />
            <div class="draft-main">
              <div class="draft-store">{{ pullOutDraft.storeName }}</div>
              <div class="draft-sub">
                <span class="data-mono">{{ formatDate(pullOutDraft.postingDate) }}</span>
                <span v-if="pullOutDraft.externalDocumentNo"> · Doc {{ pullOutDraft.externalDocumentNo }}</span>
              </div>
            </div>
            <ion-chip class="status-pending">
              <ion-icon :icon="timeOutline" />
              <ion-label>Draft</ion-label>
            </ion-chip>
          </div>
        </div>
        <p v-else class="empty-hint">No unfinished Pull Out request.</p>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonButtons, IonMenuButton, IonContent,
  IonIcon, IonChip, IonLabel, onIonViewWillEnter,
} from '@ionic/vue';
import { swapHorizontalOutline, cubeOutline, timeOutline } from 'ionicons/icons';
import { useAuthStore } from '@/stores/auth.store';
import { StorageService } from '@/services/storage.service';
import { formatDate } from '@/utils/format';
import type { ReceiveDraftState, LocalDraft } from '@/types';
import type { PullOutDraftState } from '@/stores/pullOut.store';
import ProfileMenu from '@/components/ProfileMenu.vue';

const authStore = useAuthStore();
const router = useRouter();

const transferDrafts = ref<LocalDraft[]>([]);
const pullOutDraft = ref<LocalDraft | null>(null);

/** Drafts live in localStorage, not reactive Pinia state, so refresh on every
 * return to this screen rather than relying on Vue reactivity to catch changes
 * made on other screens. */
function refreshDrafts(): void {
  transferDrafts.value = Object.values(StorageService.getReceiveDrafts<ReceiveDraftState>())
    .map((d) => d.meta)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  pullOutDraft.value = StorageService.getPullOutDraft<PullOutDraftState>()?.meta ?? null;
}

refreshDrafts();
onIonViewWillEnter(refreshDrafts);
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
  font-size: var(--app-text-title-size);
  font-weight: var(--app-text-title-weight);
  color: var(--app-fg);
}

.home-user-sub {
  margin-top: 2px;
  font-size: var(--app-text-label-size);
  color: var(--app-fg-muted);
}

.home-drafts {
  padding: 16px;
}

.section-label {
  margin: 20px 0 4px;
  font-size: var(--app-text-label-size);
  font-weight: 600;
  letter-spacing: var(--app-text-label-tracking);
  text-transform: uppercase;
  color: var(--app-fg-muted);
}
.section-label:first-child {
  margin-top: 0;
}

.draft-list {
  border-top: 1px solid var(--app-border);
}
.draft-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: var(--app-surface-raised);
  border-bottom: 1px solid var(--app-border);
  cursor: pointer;
}
.draft-icon {
  flex-shrink: 0;
  color: var(--app-fg-muted);
  font-size: 1.25rem;
}
.draft-main {
  flex: 1;
  min-width: 0;
}
.draft-store {
  font-size: var(--app-text-body-size);
  color: var(--app-fg);
}
.draft-sub {
  margin-top: 2px;
  font-size: var(--app-text-label-size);
  color: var(--app-fg-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.empty-hint {
  padding: 12px 0;
  color: var(--app-fg-muted);
  font-size: var(--app-text-body-size);
}
</style>
