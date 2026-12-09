<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-menu-button />
        </ion-buttons>
        <ion-title>Pull Out</ion-title>
        <ion-buttons slot="end">
          <ProfileMenu />
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-item class="form-field" lines="full" button @click="showSourcePicker = true">
        <ion-label>Customer / Store</ion-label>
        <ion-note slot="end">{{ sourceStore?.name ?? 'Select store' }}</ion-note>
      </ion-item>
      <ion-modal :is-open="showSourcePicker" @did-dismiss="showSourcePicker = false">
        <StorePickerModal title="Customer / Store" :items="storeItems" @select="onSelectSource" @close="showSourcePicker = false" />
      </ion-modal>

      <ion-item class="form-field" lines="full">
        <ion-label>Requested Date</ion-label>
        <ion-datetime-button datetime="requestedDate" slot="end" />
      </ion-item>
      <ion-modal :keep-contents-mounted="true">
        <ion-datetime id="requestedDate" presentation="date" v-model="requestedDate" />
      </ion-modal>

      <ion-item class="form-field" lines="full" button @click="showTransferPicker = true">
        <ion-label>Transfer To</ion-label>
        <ion-note slot="end">{{ transferToStore?.name ?? 'Select store' }}</ion-note>
      </ion-item>
      <ion-modal :is-open="showTransferPicker" @did-dismiss="showTransferPicker = false">
        <StorePickerModal title="Transfer To" :items="storeItems" @select="onSelectTransfer" @close="showTransferPicker = false" />
      </ion-modal>

      <div class="action-row">
        <ion-button fill="outline" expand="block" @click="showAddItem = true">Add Items</ion-button>
        <ion-button fill="outline" expand="block" @click="showScan = true">Add via Scanning</ion-button>
      </div>

      <p class="section-label">Added Items</p>
      <ion-list v-if="pullOut.draftLines.length" lines="full" class="added-list">
        <ion-item v-for="line in pullOut.draftLines" :key="line.tempId">
          <ion-label>
            <p>{{ line.binDescription || '—' }}</p>
            <h3 class="data-mono">{{ line.itemNo }}</h3>
          </ion-label>
          <ion-note slot="end" class="data-mono qty-price">
            Qty {{ line.quantity }} &middot; {{ formatCurrency(line.unitPrice) }}
          </ion-note>
          <ion-button fill="clear" slot="end" @click="pullOut.removeLine(line.tempId)">
            <ion-icon :icon="trashOutline" slot="icon-only" color="danger" />
          </ion-button>
        </ion-item>
      </ion-list>
      <p v-else class="empty-hint">No items added yet.</p>

      <ion-button
        expand="block"
        color="primary"
        class="submit-btn"
        :disabled="!canSubmit"
        @click="goToReview"
      >
        Submit
      </ion-button>
    </ion-content>

    <!-- Add Items modal -->
    <ion-modal :is-open="showAddItem" @did-dismiss="showAddItem = false">
      <ion-header>
        <ion-toolbar>
          <ion-title>Add Item</ion-title>
          <ion-buttons slot="end">
            <ion-button @click="showAddItem = false"><ion-icon :icon="closeOutline" slot="icon-only" /></ion-button>
          </ion-buttons>
        </ion-toolbar>
        <ion-toolbar v-if="!pickedItem">
          <ion-searchbar
            v-model="itemQuery"
            placeholder="Search item number…"
            :debounce="300"
            inputmode="search"
            show-clear-button="focus"
          />
        </ion-toolbar>
      </ion-header>
      <ion-content class="ion-padding">
        <template v-if="!pickedItem">
          <ion-list v-if="itemResults.length" lines="full">
            <ion-item v-for="it in itemResults" :key="it.id" button @click="pickedItem = it">
              <ion-label>
                <h3>{{ it.displayName }}</h3>
                <p class="data-mono">{{ it.number }}</p>
              </ion-label>
              <ion-note slot="end" class="data-mono">{{ formatCurrency(it.unitPriceIncVAT) }}</ion-note>
            </ion-item>
          </ion-list>
          <p v-if="itemQuery.trim().length >= 2 && !itemResults.length" class="empty-hint">No items found.</p>
        </template>
        <template v-else>
          <ion-item class="form-field" lines="full">
            <ion-label><h3>{{ pickedItem.displayName }}</h3><p class="data-mono">{{ pickedItem.number }}</p></ion-label>
          </ion-item>
          <ion-item v-if="bins.length" class="form-field" lines="full">
            <ion-select label="Bin" interface="action-sheet" v-model="pickedBinCode">
              <ion-select-option v-for="b in bins" :key="b.id" :value="b.code">{{ b.code }} — {{ b.description }}</ion-select-option>
            </ion-select>
          </ion-item>
          <ion-item class="form-field" lines="full">
            <ion-input label="Quantity" type="number" v-model.number="pickedQty" />
          </ion-item>
          <ion-button expand="block" color="primary" :disabled="!pickedQty || pickedQty <= 0" @click="confirmAddItem">
            Add to List
          </ion-button>
          <ion-button fill="clear" expand="block" @click="pickedItem = null">Back to search</ion-button>
        </template>
      </ion-content>
    </ion-modal>

    <!-- Scan modal -->
    <ion-modal :is-open="showScan" @did-dismiss="showScan = false">
      <ScanModal @close="showScan = false" @resolved="onScanResolved" />
    </ion-modal>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton,
  IonList, IonItem, IonLabel, IonNote, IonButton, IonIcon,
  IonInput, IonDatetime, IonDatetimeButton, IonModal, IonSearchbar,
} from '@ionic/vue';
import { trashOutline, closeOutline } from 'ionicons/icons';
import { useRouter } from 'vue-router';
import { usePullOutStore } from '@/stores/pullOut.store';
import { ApiService } from '@/services/api.service';
import { formatCurrency } from '@/utils/format';
import ScanModal from '@/components/ScanModal.vue';
import ProfileMenu from '@/components/ProfileMenu.vue';
import StorePickerModal from '@/components/StorePickerModal.vue';
import type { Store, Item, Bin } from '@/types';

const router = useRouter();
const pullOut = usePullOutStore();

const stores = ref<Store[]>([]);
// Resume an in-progress draft's selections, if one exists (restored from
// localStorage by the store itself) — otherwise start fresh.
const sourceStoreNo = ref(pullOut.draftHeader.customerStore ?? '');
const transferToStoreNo = ref('');
const requestedDate = ref(pullOut.draftHeader.requestedDate ?? new Date().toISOString());

ApiService.getStores().then((list) => {
  stores.value = list;
  // transferToCode is a location code, not the store "no" the <ion-select> binds to —
  // only resolvable once the store list has loaded.
  if (pullOut.draftHeader.transferToCode) {
    transferToStoreNo.value = list.find((s) => s.locationCode === pullOut.draftHeader.transferToCode)?.no ?? '';
  }
});

const sourceStore = computed(() => stores.value.find((s) => s.no === sourceStoreNo.value) ?? null);
const transferToStore = computed(() => stores.value.find((s) => s.no === transferToStoreNo.value) ?? null);
const storeItems = computed(() => stores.value.map((s) => ({ value: s.no, label: s.name })));

const showSourcePicker = ref(false);
const showTransferPicker = ref(false);

function onSelectSource(value: string) {
  sourceStoreNo.value = value;
  showSourcePicker.value = false;
  bins.value = [];
  pickedBinCode.value = '';
}

function onSelectTransfer(value: string) {
  transferToStoreNo.value = value;
  showTransferPicker.value = false;
}

watch([sourceStoreNo, transferToStoreNo, requestedDate], () => {
  const dest = stores.value.find((s) => s.no === transferToStoreNo.value);
  pullOut.setHeader({
    customerStore: sourceStoreNo.value || undefined,
    transferToCode: dest?.locationCode,
    requestedDate: requestedDate.value?.split('T')[0],
  });
  pullOut.setStoreName(sourceStore.value?.name ?? '');
});

/* ── Add Items modal ── */
const showAddItem = ref(false);
const itemQuery = ref('');
const itemResults = ref<Item[]>([]);
const pickedItem = ref<Item | null>(null);
const pickedQty = ref<number | null>(null);
const pickedBinCode = ref('');
const bins = ref<Bin[]>([]);

watch(itemQuery, async (q) => {
  if (q.trim().length < 2) { itemResults.value = []; return; }
  const today = new Date().toISOString().split('T')[0];
  itemResults.value = await ApiService.searchItemsByNumber(q.trim(), today);
});

watch(pickedItem, async (item) => {
  if (!item || !sourceStore.value?.locationCode) { bins.value = []; return; }
  // Bin master only has data for bin-mandatory locations — an empty result just
  // means this location doesn't use bins; the bin picker is skipped gracefully.
  bins.value = await ApiService.getBins(sourceStore.value.locationCode);
});

watch(showAddItem, (open) => {
  if (!open) { itemQuery.value = ''; itemResults.value = []; pickedItem.value = null; pickedQty.value = null; pickedBinCode.value = ''; }
});

function confirmAddItem() {
  if (!pickedItem.value || !pickedQty.value) return;
  const bin = bins.value.find((b) => b.code === pickedBinCode.value);
  pullOut.addLine({
    binCode: bin?.code ?? '',
    binDescription: bin?.description ?? '',
    itemNo: pickedItem.value.number,
    itemDescription: pickedItem.value.displayName,
    quantity: pickedQty.value,
    unitPrice: pickedItem.value.unitPriceIncVAT,
    amount: pickedQty.value * pickedItem.value.unitPriceIncVAT,
  });
  showAddItem.value = false;
}

/* ── Scan modal ── */
const showScan = ref(false);

function onScanResolved(item: Item) {
  showScan.value = false;
  pickedItem.value = item;
  pickedQty.value = null;
  pickedBinCode.value = '';
  showAddItem.value = true;
}

const canSubmit = computed(() =>
  Boolean(pullOut.draftHeader.customerStore && pullOut.draftHeader.transferToCode && pullOut.draftLines.length),
);

function goToReview() {
  router.push('/app/pull-out/review');
}
</script>

<style scoped>
.action-row { display: flex; gap: var(--app-spacing-sm, 8px); margin: 12px 0; }
.action-row ion-button { flex: 1; }
.section-label { font-size: var(--app-text-label-size); font-weight: var(--app-text-label-weight); letter-spacing: var(--app-text-label-tracking); color: var(--app-fg-muted); margin: 16px 0 4px; }
.empty-hint { color: var(--app-fg-muted); font-size: var(--app-text-body-size); padding: 8px 4px; }
.qty-price { font-size: var(--app-text-label-size); }
.submit-btn { margin-top: 20px; }
</style>
