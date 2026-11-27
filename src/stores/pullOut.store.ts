import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { PullOutHeader, PullOutLine } from '@/types';
import { ApiService } from '@/services/api.service';

export type DraftLine = Omit<PullOutLine, 'id' | 'documentNo' | 'lineNo' | 'companyName' | 'lastModifiedDateTime'> & {
  tempId: string;
};

export const usePullOutStore = defineStore('pullOut', () => {
  const draftHeader = ref<Partial<PullOutHeader>>({});
  const draftLines = ref<DraftLine[]>([]);
  const isSubmitting = ref(false);
  const error = ref<string | null>(null);

  function setHeader(fields: Partial<PullOutHeader>): void {
    draftHeader.value = { ...draftHeader.value, ...fields };
  }

  function addLine(line: Omit<DraftLine, 'tempId'>): void {
    draftLines.value.push({ ...line, tempId: `tmp-${Date.now()}-${draftLines.value.length}` });
  }

  function removeLine(tempId: string): void {
    draftLines.value = draftLines.value.filter((l) => l.tempId !== tempId);
  }

  function reset(): void {
    draftHeader.value = {};
    draftLines.value = [];
    error.value = null;
  }

  /** Self-check: every line's stored `amount` must still equal quantity × unitPrice.
   * Catches a future edit that mutates quantity/price without recomputing amount,
   * before it reaches BC — a 1-cent floating-point tolerance absorbs rounding. */
  function findLineMathMismatch(lines: DraftLine[]): DraftLine | undefined {
    return lines.find((l) => Math.abs(l.quantity * l.unitPrice - l.amount) > 0.01);
  }

  async function submit(): Promise<string | null> {
    if (!draftHeader.value.customerStore || !draftHeader.value.transferToCode || !draftLines.value.length) {
      error.value = 'Missing required fields or items.';
      return null;
    }
    const mismatch = findLineMathMismatch(draftLines.value);
    if (mismatch) {
      error.value = `Line total for ${mismatch.itemNo} doesn't match quantity × price — remove and re-add the item.`;
      return null;
    }
    isSubmitting.value = true;
    error.value = null;
    try {
      // shortcut: RGMC Pull Out Header has no BC No. Series configured yet (confirmed
      // in the AL source) — generate a document number client-side until a real one exists.
      const no = `PO-${Date.now()}`;
      const header = await ApiService.createPullOutHeader({
        no,
        customerStore: draftHeader.value.customerStore,
        requestedDate: draftHeader.value.requestedDate,
        transferToCode: draftHeader.value.transferToCode,
        status: 'Open',
        externalReference: draftHeader.value.externalReference,
      });
      for (const line of draftLines.value) {
        await ApiService.createPullOutLine({
          documentNo: header.no,
          binCode: line.binCode,
          binDescription: line.binDescription,
          itemNo: line.itemNo,
          itemDescription: line.itemDescription,
          quantity: line.quantity,
          unitPrice: line.unitPrice,
          amount: line.amount,
        });
      }
      reset();
      return header.no;
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to submit Pull Out request.';
      return null;
    } finally {
      isSubmitting.value = false;
    }
  }

  return { draftHeader, draftLines, isSubmitting, error, setHeader, addLine, removeLine, reset, submit };
});
