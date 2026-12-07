<template>
  <ion-header>
    <ion-toolbar>
      <ion-title>Scan Barcode</ion-title>
      <ion-buttons slot="end">
        <ion-button @click="handleClose"><ion-icon :icon="closeOutline" slot="icon-only" /></ion-button>
      </ion-buttons>
    </ion-toolbar>
  </ion-header>
  <ion-content>
    <div class="scanner-wrap">
      <video ref="videoEl" autoplay playsinline muted class="scanner-video" />

      <div class="scanner-ui">
        <div class="scanner-frame">
          <div class="corner tl" /><div class="corner tr" /><div class="corner bl" /><div class="corner br" />
          <div v-if="status === 'scanning'" class="scan-line" />
        </div>
        <ion-spinner v-if="status === 'starting' || status === 'resolving'" name="crescent" color="light" class="scan-spinner" />
        <p class="scan-hint" :class="`scan-hint--${status}`">{{ hintText }}</p>
      </div>

      <transition name="sheet-up">
        <div v-if="status === 'confirm'" key="confirm" class="confirm-panel">
          <p class="confirm-value data-mono">{{ confirmedCode }}</p>
          <ion-button expand="block" color="primary" @click="acceptCode">Use This Barcode</ion-button>
          <button class="rescan-btn" @click="resumeScanning"><ion-icon :icon="refreshOutline" />Scan Again</button>
        </div>

        <div v-else-if="status === 'not-found'" key="not-found" class="confirm-panel">
          <ion-icon :icon="alertCircleOutline" class="not-found-icon" />
          <p class="not-found-title">No item found for this barcode</p>
          <p class="confirm-value data-mono">{{ lastCode }}</p>
          <button class="rescan-btn" @click="resumeScanning"><ion-icon :icon="refreshOutline" />Scan Again</button>
        </div>
      </transition>

      <div class="manual-wrap">
        <p class="manual-label">Or enter item number / barcode manually:</p>
        <div class="manual-row">
          <ion-input v-model="manualCode" placeholder="Item number / barcode" class="manual-input" @keyup.enter="submitManual" />
          <ion-button @click="submitManual"><ion-icon :icon="searchOutline" slot="icon-only" /></ion-button>
        </div>
      </div>
    </div>
  </ion-content>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton, IonIcon, IonInput, IonSpinner } from '@ionic/vue';
import { closeOutline, searchOutline, refreshOutline, alertCircleOutline } from 'ionicons/icons';
import { ApiService } from '@/services/api.service';
import type { Item } from '@/types';

const emit = defineEmits<{ close: []; resolved: [item: Item] }>();

type Status = 'starting' | 'scanning' | 'confirm' | 'not-found' | 'error' | 'resolving';

const videoEl = ref<HTMLVideoElement | null>(null);
const status = ref<Status>('starting');
const confirmedCode = ref('');
const lastCode = ref('');
const manualCode = ref('');
let videoStream: MediaStream | null = null;
let detectionInterval: ReturnType<typeof setInterval> | null = null;

// `satisfies Record<Status, string>` makes this exhaustive at compile time —
// adding a Status value without a hint here fails the build instead of
// silently rendering "undefined" on the dock screen.
const HINT_TEXT = {
  starting: 'Starting camera…',
  scanning: 'Point camera at barcode',
  confirm: 'Barcode detected — confirm to use it',
  'not-found': 'Item not found',
  error: 'Camera unavailable — use manual input',
  resolving: 'Looking up item…',
} satisfies Record<Status, string>;

const hintText = computed(() => HINT_TEXT[status.value]);

// Neither getUserMedia nor the lookup API is guaranteed to ever reject (a
// permission prompt the operator ignores, or a hung network call, just never
// settles) — without this, 'starting'/'resolving' can hang forever with only
// a spinner and no way out. Race everything against a hard timeout instead.
const TIMEOUT_MS = 10_000;
function timeout(ms: number): Promise<never> {
  return new Promise((_, reject) => setTimeout(() => reject(new Error('timed out')), ms));
}

let startToken = 0;

async function startCamera() {
  const token = ++startToken;
  status.value = 'starting';
  await new Promise((r) => setTimeout(r, 80));
  try {
    const stream = await Promise.race([
      navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
      }),
      timeout(TIMEOUT_MS),
    ]);
    if (token !== startToken) { stream.getTracks().forEach((t) => t.stop()); return; } // superseded by a later retry
    videoStream = stream;
    if (videoEl.value) {
      videoEl.value.srcObject = videoStream;
      await videoEl.value.play();
    }
    status.value = 'scanning';
    if ('BarcodeDetector' in window) startDetection();
  } catch {
    if (token === startToken) status.value = 'error';
  }
}

function startDetection() {
  type RawDetector = { detect: (el: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
  const detector = new (window as unknown as { BarcodeDetector: new (opts: object) => RawDetector }).BarcodeDetector({
    formats: ['code_128', 'ean_13', 'ean_8', 'code_39', 'upc_a', 'upc_e', 'qr_code'],
  });
  detectionInterval = setInterval(async () => {
    if (!videoEl.value || status.value !== 'scanning') return;
    try {
      const raw = await detector.detect(videoEl.value);
      if (raw.length === 0) return;
      navigator.vibrate?.(60);
      stopDetection();
      confirmedCode.value = raw[0].rawValue;
      status.value = 'confirm';
    } catch { /* per-frame errors are normal while video buffers */ }
  }, 250);
}

function stopDetection() {
  if (detectionInterval) { clearInterval(detectionInterval); detectionInterval = null; }
}

function stopCamera() {
  stopDetection();
  videoStream?.getTracks().forEach((t) => t.stop());
  videoStream = null;
}

function resumeScanning() {
  confirmedCode.value = '';
  if (!videoStream) { void startCamera(); return; }
  status.value = 'scanning';
  if ('BarcodeDetector' in window) startDetection();
}

function acceptCode() {
  const code = confirmedCode.value;
  confirmedCode.value = '';
  stopCamera();
  void resolveCode(code);
}

function submitManual() {
  const code = manualCode.value.trim();
  if (!code) return;
  stopCamera();
  void resolveCode(code);
}

async function resolveCode(code: string) {
  status.value = 'resolving';
  lastCode.value = code;
  try {
    const ref = await Promise.race([ApiService.lookupItemByBarcode(code), timeout(TIMEOUT_MS)]);
    const itemNo = ref?.itemNo ?? code; // fall back to treating the code itself as an item number
    const today = new Date().toISOString().split('T')[0];
    const matches = await Promise.race([ApiService.searchItemsByNumber(itemNo, today), timeout(TIMEOUT_MS)]);
    const item = matches.find((i) => i.number.toUpperCase() === itemNo.toUpperCase()) ?? matches[0];
    if (item) {
      emit('resolved', item);
    } else {
      status.value = 'not-found';
    }
  } catch {
    status.value = 'not-found';
  }
}

function handleClose() {
  stopCamera();
  emit('close');
}

onMounted(() => { void startCamera(); });
onUnmounted(() => { stopCamera(); });
</script>

<style scoped>
.scanner-wrap { position: relative; display: flex; flex-direction: column; height: 100%; background: var(--app-navy-shade); }
.scanner-video { width: 100%; flex: 1; object-fit: cover; min-height: 260px; }
.scanner-ui { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; pointer-events: none; }
.scanner-frame { width: 280px; height: 160px; position: relative; overflow: hidden; }
.corner { position: absolute; width: 24px; height: 24px; border-color: var(--app-teal); border-style: solid; }
.tl { top: 0; left: 0; border-width: 3px 0 0 3px; }
.tr { top: 0; right: 0; border-width: 3px 3px 0 0; }
.bl { bottom: 0; left: 0; border-width: 0 0 3px 3px; }
.br { bottom: 0; right: 0; border-width: 0 3px 3px 0; }
.scan-line { position: absolute; left: 0; right: 0; height: 2px; background: var(--app-teal); animation: scan-sweep 1.8s ease-in-out infinite; }
@keyframes scan-sweep { 0% { top: 0; } 50% { top: calc(100% - 2px); } 100% { top: 0; } }
.scan-spinner { margin-top: 16px; }
.scan-hint { margin-top: 8px; font-size: var(--app-text-label-size); font-weight: var(--app-text-label-weight); letter-spacing: var(--app-text-label-tracking); color: var(--app-surface-raised); }
.scan-hint--error, .scan-hint--not-found { color: var(--app-status-damage); }

.confirm-panel {
  position: absolute; left: 0; right: 0; bottom: 0; z-index: 10;
  background: var(--app-navy); padding: 16px 16px 8px; pointer-events: all;
  text-align: center;
}
/* Confirmed barcode value: Data/mono family (see template's "data-mono" class) at Headline size — the one
   emphasized readout in this sheet, sized up from the Data role's default for dock-lighting legibility. */
.confirm-value { font-size: var(--app-text-headline-size); font-weight: var(--app-text-data-weight); color: var(--app-surface-raised); margin: 0 0 12px; }
.not-found-icon { font-size: 1.375rem; color: var(--app-status-damage); }
.not-found-title { color: var(--app-surface-raised); font-size: var(--app-text-label-size); margin: 4px 0; }
.rescan-btn {
  display: flex; align-items: center; justify-content: center; gap: 6px; width: 100%;
  padding: 10px; margin-top: 4px; background: transparent; border: 1px solid var(--app-navy-tint);
  border-radius: var(--app-radius-md); color: var(--app-teal-tint); font-size: var(--app-text-label-size); cursor: pointer;
}

.manual-wrap { background: var(--app-navy-shade); padding: 16px; flex-shrink: 0; }
.manual-label { font-size: var(--app-text-label-size); color: var(--app-status-pending-pale); margin: 0 0 8px; }
.manual-row { display: flex; gap: 8px; align-items: center; }
.manual-input {
  flex: 1; --background: var(--app-navy-tint); --color: var(--app-surface-raised);
  --placeholder-color: var(--app-teal-tint); --border-radius: var(--app-radius-sm);
}
</style>
