import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { TransferHeader, TransferLine } from '@/types';
import { ApiService } from '@/services/api.service';

export const useTransferOrdersStore = defineStore('transferOrders', () => {
  const headers = ref<TransferHeader[]>([]);
  // keyed by TransferHeader.id — shared between the list screen (total qty per
  // row) and the Receive Items screen (same cache, no redundant re-fetch).
  const linesByHeaderId = ref<Record<string, TransferLine[]>>({});
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  async function loadHeaders(params: { transferToCode?: string; receiptDate?: string }): Promise<void> {
    isLoading.value = true;
    error.value = null;
    linesByHeaderId.value = {};
    try {
      headers.value = await ApiService.getTransferHeaders(params);
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Failed to load transfer orders.';
      headers.value = [];
    } finally {
      isLoading.value = false;
    }
  }

  function getHeaderById(id: string): TransferHeader | undefined {
    return headers.value.find((h) => h.id === id);
  }

  async function loadLinesForHeader(headerId: string): Promise<TransferLine[]> {
    if (linesByHeaderId.value[headerId]) return linesByHeaderId.value[headerId];
    const fetched = await ApiService.getTransferLines(headerId);
    linesByHeaderId.value = { ...linesByHeaderId.value, [headerId]: fetched };
    return fetched;
  }

  /** Loads lines for every header currently in the list, so the list screen can
   * show a total quantity per row. Failures are per-header and non-fatal — a
   * row just shows '—' instead of breaking the whole list. */
  async function loadAllLinesForHeaders(): Promise<void> {
    await Promise.all(
      headers.value.map((h) => loadLinesForHeader(h.id).catch(() => undefined)),
    );
  }

  function totalQtyForHeader(headerId: string): number | null {
    const lines = linesByHeaderId.value[headerId];
    if (!lines) return null;
    return lines.reduce((sum, l) => sum + l.quantity, 0);
  }

  async function updateLineQty(lineId: string, headerId: string, qtyToReceive: number): Promise<void> {
    const updated = await ApiService.updateTransferLineQtyToReceive(lineId, qtyToReceive);
    const lines = linesByHeaderId.value[headerId];
    if (lines) {
      const idx = lines.findIndex((l) => l.id === lineId);
      if (idx >= 0) lines[idx] = updated;
    }
  }

  return {
    headers,
    linesByHeaderId,
    isLoading,
    error,
    loadHeaders,
    getHeaderById,
    loadLinesForHeader,
    loadAllLinesForHeaders,
    totalQtyForHeader,
    updateLineQty,
  };
});
