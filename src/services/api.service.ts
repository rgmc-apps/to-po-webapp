import axios from 'axios';
import type {
  Bin,
  Brand,
  Company,
  Contact,
  ContactUpdatePayload,
  DiscrepancyType,
  Item,
  ItemReference,
  PullOutHeader,
  PullOutLine,
  Store,
  TransferHeader,
  TransferLine,
  TransferReceiptHeader,
} from '@/types';

/** Richer error that preserves HTTP status + endpoint for diagnostics. */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly endpoint?: string,
    public readonly method?: string,
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const apiClient = axios.create({
  baseURL: '',
  timeout: 120_000,
  headers: {
    'Content-Type': 'application/json',
  },
});

/* Selected company name — set once at login and restored on startup. The request
 * interceptor below injects it as ?company=<name> on every /bc/ call. */
let _companyName: string | null = null;

export function setApiCompany(name: string | null): void {
  _companyName = name;
}

apiClient.interceptors.request.use((config) => {
  if (_companyName && config.url?.startsWith('/bc/')) {
    config.params = { ...config.params, company: _companyName };
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const message: string =
      error.response?.data?.detail ||
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'An unexpected error occurred';
    const status: number | undefined = error.response?.status;
    const endpoint: string | undefined = error.config?.url;
    const method: string | undefined = error.config?.method?.toUpperCase();
    return Promise.reject(new ApiError(message, status, endpoint, method, error.config?.data));
  },
);

/**
 * Extract a list from any of the three shapes the GCP API may return:
 *   { data: T[] }   — our expected wrapper
 *   { value: T[] }  — Business Central OData native
 *   T[]             — bare array
 */
function extractList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (body && typeof body === 'object') {
    const b = body as Record<string, unknown>;
    if (Array.isArray(b['data']))  return b['data']  as T[];
    if (Array.isArray(b['value'])) return b['value'] as T[];
  }
  return [];
}

/** Ported from rgmc-consignment-webapp — /bc/custom/v3/item-prices returns one row per
 * active price period, so keep only the most recent starting price per item. */
function dedupeByLatestStart(rows: Record<string, unknown>[]): Record<string, unknown>[] {
  const best = new Map<string, { row: Record<string, unknown>; startDate: string }>();
  for (const row of rows) {
    const no = (row['productNo'] ?? '') as string;
    if (!no) continue;
    const startDate = (row['startingDate'] as string | undefined) ?? '';
    const existing = best.get(no);
    if (!existing || startDate > existing.startDate) {
      best.set(no, { row, startDate });
    }
  }
  return Array.from(best.values()).map((e) => e.row);
}

function mapItemRow(row: Record<string, unknown>): Item {
  const number = (row['productNo'] ?? '') as string;
  return {
    id:                   (row['systemId'] ?? row['id'] ?? number) as string,
    number,
    displayName:          (row['displayName'] ?? row['description'] ?? number) as string,
    description:          (row['description'] ?? row['displayName'] ?? '') as string,
    baseUnitOfMeasure:    (row['baseUnitOfMeasure'] ?? row['baseUnitOfMeasureCode'] ?? '') as string,
    unitPriceIncVAT:      (row['unitPriceIncVAT'] ?? row['unitPrice'] ?? row['unit_price'] ?? 0) as number,
    priceListCode:        (row['priceListCode'] as string | undefined) ?? undefined,
    lastModifiedDateTime: (row['lastModifiedDateTime'] ?? '') as string,
  };
}

async function withRetry<T>(fn: () => Promise<T>, retries = 3): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (err instanceof Error && (err.name === 'AbortError' || err.name === 'CanceledError')) throw err;
      const status = err instanceof ApiError ? err.status : undefined;
      // Retry on: no HTTP status (network/timeout), 429, or any 5xx. Not on genuine 4xx.
      const shouldRetry = !status || status === 429 || status >= 500;
      lastErr = err;
      if (!shouldRetry || attempt === retries) throw err;
      const delay = !status ? 2000 : Math.min(3000 * 2 ** attempt, 30_000);
      await new Promise<void>((r) => setTimeout(r, delay));
    }
  }
  throw lastErr;
}

export const ApiService = {
  /* ── Auth / reference data (reused as-is from the consignment app's BC API) ── */

  async getCompanies(): Promise<Company[]> {
    return withRetry(async () => {
      const res = await apiClient.get('/bc/custom/v2/company-settings', { timeout: 180_000 });
      const raw = extractList<Record<string, unknown>>(res.data);
      return raw
        .filter((c) => c['consignmentAppVisible'] === true)
        .map((c) => ({
          id:                    (c['id']                   ?? '') as string,
          code:                  (c['code'] ?? c['companyName'] ?? c['name'] ?? '') as string,
          name:                  (c['name'] ?? c['companyName'] ?? '') as string,
          displayName:           (c['displayName']          ?? '') as string,
          consignmentAppVisible: c['consignmentAppVisible'] as boolean | undefined,
        }));
    }, 6);
  },

  async getBrands(company?: string): Promise<Brand[]> {
    const res = await apiClient.get('/bc/brands', {
      params: company ? { company } : undefined,
    });
    return extractList<Brand>(res.data);
  },

  async getContacts(): Promise<Contact[]> {
    return withRetry(async () => {
      const res = await apiClient.get('/bc/custom/v2/contacts');
      const raw = extractList<Record<string, unknown>>(res.data);
      return raw.map((c) => ({
        ...c,
        id:                   (c['id']                                           ?? '') as string,
        number:               (c['number']           ?? c['companyNo']          ?? '') as string,
        type:                 (c['type']                                        ?? '') as string,
        displayName:          (c['displayName']       ?? c['name']               ?? '') as string,
        jobTitle:             (c['jobTitle']                                    ?? '') as string,
        companyNumber:        (c['companyNumber']     ?? c['companyNo']          ?? '') as string,
        companyName:          (c['companyName']                                 ?? '') as string,
        phoneNumber:          (c['phoneNumber']       ?? c['phoneNo']            ?? '') as string,
        mobilePhoneNumber:    (c['mobilePhoneNumber'] ?? c['mobilePhoneNo']      ?? '') as string,
        email:                (c['email']                                       ?? '') as string,
        lastModifiedDateTime: (c['lastModifiedDateTime']                        ?? '') as string,
        username:             (c['username']          ?? c['userName']           ?? undefined) as string | undefined,
        passwordHash:         (c['passwordHash']      ?? c['passwordhash']       ?? undefined) as string | undefined,
      })) as Contact[];
    });
  },

  async updateContact(id: string, data: ContactUpdatePayload): Promise<Contact> {
    const res = await apiClient.patch(`/bc/custom/v2/contacts/${id}`, data);
    return res.data as Contact;
  },

  async getContactBrandTags(contactId: string): Promise<string[]> {
    const res = await apiClient.get(`/bc/custom/contacts/${contactId}/brand-tags`);
    const items = extractList<Record<string, unknown>>(res.data);
    return items.map((t) => t.brandCode as string).filter(Boolean);
  },

  /** "RGMC Customer API v2" (/bc/custom/v2/customers) — the "Customer/Store" dropdown
   *  source. Switched from the LSC Store API (Pag50326): that table only has 2 seeded
   *  records in BC UAT, while the Customer table has the full real store list, keyed
   *  the same way (locationCode is still the transferToCode/bin join key). */
  async getStores(): Promise<Store[]> {
    const res = await apiClient.get('/bc/custom/v2/customers');
    const customers = extractList<Record<string, unknown>>(res.data);
    return customers.map((c) => ({
      id: c['id'] as string,
      no: c['customerNo'] as string,
      name: c['name'] as string,
      locationCode: c['locationCode'] as string,
      companyName: (c['companyName'] ?? _companyName ?? '') as string,
      lastModifiedDateTime: c['lastModifiedDateTime'] as string,
    }));
  },

  /* ── Transfer Orders (existing read-only BC API, reused as-is) ── */

  async getTransferHeaders(params: {
    transferToCode?: string;
    receiptDate?: string;
  }): Promise<TransferHeader[]> {
    const filters: string[] = [];
    if (params.transferToCode) filters.push(`transferToCode eq '${params.transferToCode}'`);
    if (params.receiptDate) filters.push(`receiptDate eq ${params.receiptDate}`);
    const res = await apiClient.get('/bc/custom/v2/transfer-headers', {
      params: filters.length ? { filter: filters.join(' and ') } : undefined,
    });
    return extractList<TransferHeader>(res.data);
  },

  async getTransferLines(headerId: string): Promise<TransferLine[]> {
    const res = await apiClient.get(`/bc/custom/v2/transfer-headers/${headerId}/transfer-lines`);
    return extractList<TransferLine>(res.data);
  },

  /** Writable even on a Released order — see TransferLine type doc comment. */
  async updateTransferLineQtyToReceive(lineId: string, qtyToReceive: number): Promise<TransferLine> {
    const res = await apiClient.patch(`/bc/custom/v2/transfer-lines/${lineId}`, { qtyToReceive });
    return res.data as TransferLine;
  },

  /** Creates a transferReceiptRequests record (AL Pag50908); its OnInsertRecord does the
   * actual release + post-receipt + discrepancy/comment stamping and returns receiptNo. */
  async postTransferReceipt(
    transferOrderNo: string,
    discrepancyType: DiscrepancyType,
    comment: string,
  ): Promise<{ receiptNo: string }> {
    const res = await apiClient.post(`/bc/custom/v2/transfer-receipt-requests`, {
      transferOrderNo,
      discrepancyType,
      comment,
    });
    return res.data as { receiptNo: string };
  },

  async getTransferReceiptHeaders(params: {
    transferToCode?: string;
    receiptDateFrom?: string;
    receiptDateTo?: string;
  } = {}): Promise<TransferReceiptHeader[]> {
    const filters: string[] = [];
    if (params.transferToCode) filters.push(`transferToCode eq '${params.transferToCode}'`);
    if (params.receiptDateFrom) filters.push(`postingDate ge ${params.receiptDateFrom}`);
    if (params.receiptDateTo) filters.push(`postingDate le ${params.receiptDateTo}`);
    const res = await apiClient.get('/bc/custom/v2/transfer-receipt-headers', {
      params: filters.length ? { filter: filters.join(' and ') } : undefined,
    });
    return extractList<TransferReceiptHeader>(res.data);
  },

  /* ── Pull Out (new AL + middleware CRUD — Phase 1/2, not yet implemented server-side) ── */

  async getPullOutHeaders(params: {
    customerStore?: string;
    requestedDate?: string;
  } = {}): Promise<PullOutHeader[]> {
    const filters: string[] = [];
    if (params.customerStore) filters.push(`customerStore eq '${params.customerStore}'`);
    if (params.requestedDate) filters.push(`requestedDate eq ${params.requestedDate}`);
    const res = await apiClient.get('/bc/custom/v2/pull-out-headers', {
      params: filters.length ? { filter: filters.join(' and ') } : undefined,
    });
    return extractList<PullOutHeader>(res.data);
  },

  /** No nested endpoint exists server-side — pull-out-lines is a flat entity set
   * filtered by the header's "No." (documentNo), not its GUID id. */
  async getPullOutLines(documentNo: string): Promise<PullOutLine[]> {
    const res = await apiClient.get('/bc/custom/v2/pull-out-lines', {
      params: { filter: `documentNo eq '${documentNo}'` },
    });
    return extractList<PullOutLine>(res.data);
  },

  async createPullOutHeader(payload: Partial<PullOutHeader>): Promise<PullOutHeader> {
    const res = await apiClient.post('/bc/custom/v2/pull-out-headers', payload);
    return res.data as PullOutHeader;
  },

  async updatePullOutHeader(id: string, payload: Partial<PullOutHeader>): Promise<PullOutHeader> {
    const res = await apiClient.patch(`/bc/custom/v2/pull-out-headers/${id}`, payload);
    return res.data as PullOutHeader;
  },

  async createPullOutLine(payload: Partial<PullOutLine>): Promise<PullOutLine> {
    const res = await apiClient.post('/bc/custom/v2/pull-out-lines', payload);
    return res.data as PullOutLine;
  },

  async deletePullOutLine(id: string): Promise<void> {
    await apiClient.delete(`/bc/custom/v2/pull-out-lines/${id}`);
  },

  /* ── Items, bins, barcode lookup — existing endpoints reused from the consignment app ── */

  /** Reused as-is from rgmc-consignment-webapp's searchItemsByNumber. */
  async searchItemsByNumber(query: string, onDate: string): Promise<Item[]> {
    const res = await apiClient.get('/bc/custom/v3/item-prices', {
      params: { on_date: onDate, product_no: query },
      timeout: 30_000,
    });
    const rows = dedupeByLatestStart(extractList<Record<string, unknown>>(res.data));
    return rows.map(mapItemRow).filter((i) => Boolean(i.number));
  },

  /** Custom Connector Bin master (Pag51003) — bin-mandatory locations only. */
  async getBins(locationCode: string): Promise<Bin[]> {
    const res = await apiClient.get('/bc/custom-connector/bins', {
      params: { filter: `locationCode eq '${locationCode}'` },
    });
    return extractList<Bin>(res.data);
  },

  /** AL page 50349 "RGMC Item Reference API v2" — resolves a scanned barcode to an item. */
  async lookupItemByBarcode(referenceNo: string): Promise<ItemReference | null> {
    const res = await apiClient.get('/bc/custom/v2/item-references', {
      params: { filter: `referenceNo eq '${referenceNo}'` },
    });
    const rows = extractList<ItemReference>(res.data);
    return rows[0] ?? null;
  },
};
