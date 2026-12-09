export interface Company {
  id: string;
  code: string;
  name: string;
  displayName: string;
  consignmentAppVisible?: boolean;
}

export interface Brand {
  id: string;
  code: string;
  dimensionId: string;
  displayName: string;
  consolidationCode: string;
  lastModifiedDateTime: string;
  itemFamilyCode?: string;
}

export interface Contact {
  id: string;
  number: string;
  type: string;
  displayName: string;
  jobTitle: string;
  companyNumber: string;
  companyName: string;
  phoneNumber: string;
  mobilePhoneNumber: string;
  email: string;
  lastModifiedDateTime: string;
  username?: string;
  passwordHash?: string;
}

export interface ContactUpdatePayload {
  username?: string;
  passwordHash?: string;
}

export interface AuthSession {
  brand: Brand;
  user: Contact;
  company?: Company;
}

export interface ApiListResponse<T> {
  data: T[];
}

/** AL page 50327 "RGMC Transfer Header API v2" — read-only reference data. */
export interface TransferHeader {
  id: string;
  no: string;
  transferFromCode: string;
  transferFromName: string;
  transferToCode: string;
  transferToName: string;
  inTransitCode: string;
  postingDate: string;
  shipmentDate: string;
  receiptDate: string;
  status: string;
  directTransfer: boolean;
  externalDocumentNo: string;
  completelyShipped: boolean;
  completelyReceived: boolean;
  companyName: string;
  lastModifiedDateTime: string;
}

/** AL page 50328 "RGMC Transfer Line API v2". qtyToReceive is the one writable
 *  field used by the Receive Items screen (no Released-status guard on this page). */
export interface TransferLine {
  id: string;
  documentNo: string;
  lineNo: number;
  itemNo: string;
  description: string;
  description2: string;
  variantCode: string;
  unitOfMeasureCode: string;
  qtyPerUnitOfMeasure: number;
  quantity: number;
  qtyToShip: number;
  quantityShipped: number;
  qtyToReceive: number;
  quantityReceived: number;
  outstandingQuantity: number;
  shipmentDate: string;
  receiptDate: string;
  transferFromCode: string;
  transferToCode: string;
  inTransitCode: string;
  companyName: string;
  lastModifiedDateTime: string;
}

export type DiscrepancyType = 'None' | 'Shortage' | 'Overage' | 'Damaged' | 'WrongItem';

/** AL page 50331 "RGMC Tfr Receipt Header API v2", extended (Phase 1) with
 *  discrepancyType/receivingComment — this is what TO History reads from. */
export interface TransferReceiptHeader {
  id: string;
  no: string;
  transferOrderNo: string;
  transferFromCode: string;
  transferToCode: string;
  postingDate: string;
  externalDocumentNo: string;
  discrepancyType: DiscrepancyType;
  receivingComment: string;
  companyName: string;
  lastModifiedDateTime: string;
}

export type PullOutStatus = 'Open' | 'Submitted' | 'Completed';

/** New AL table/API — "RGMC Pull Out Header". */
export interface PullOutHeader {
  id: string;
  no: string;
  customerStore: string;
  requestedDate: string;
  transferToCode: string;
  status: PullOutStatus;
  externalReference: string;
  companyName: string;
  lastModifiedDateTime: string;
}

/** AL page 50326 "RGMC Store API v2" (LSC Store) — the "Customer/Store" dropdown
 *  source on Transfer Orders and Pull Out. `no`/`name` are the display value;
 *  `locationCode` is the join key used for transferToCode filtering and bin lookup. */
export interface Store {
  id: string;
  no: string;
  name: string;
  locationCode: string;
  companyName: string;
  lastModifiedDateTime: string;
}

/** Reused as-is from rgmc-consignment-webapp — /bc/custom/v3/item-prices rows mapped
 *  to this shape. Used by Pull Out "Add Items" / Scan item lookup. */
export interface Item {
  id: string;
  number: string;
  displayName: string;
  description: string;
  baseUnitOfMeasure: string;
  unitPriceIncVAT: number;
  priceListCode?: string;
  lastModifiedDateTime: string;
}

/** Custom Connector "Bin" (Pag51003) — bin master for bin-mandatory locations.
 *  (locationCode, code) is the natural key; joins to Pull Out lines by binCode. */
export interface Bin {
  id: string;
  locationCode: string;
  code: string;
  description: string;
  zoneCode: string;
  binTypeCode: string;
  companyName: string;
  lastModifiedDateTime: string;
}

/** AL page 50349 "RGMC Item Reference API v2" — barcode/reference lookup for the Scan screen. */
export interface ItemReference {
  id: string;
  itemNo: string;
  referenceNo: string;
  referenceType: string;
  referenceTypeNo: string;
  unitOfMeasure: string;
  description: string;
}

/** New AL table/API — "RGMC Pull Out Line". */
export interface PullOutLine {
  id: string;
  documentNo: string;
  lineNo: number;
  binCode: string;
  binDescription: string;
  itemNo: string;
  itemDescription: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  companyName: string;
  lastModifiedDateTime: string;
}

/** Client-side only — summarizes an unfinished local session (not yet submitted to
 *  BC) for the Home screen's "recent drafts" list. Never sent to the API. */
export interface LocalDraft {
  id: string;
  type: 'transfer-order' | 'pull-out';
  storeName: string;
  postingDate: string;
  externalDocumentNo: string;
  updatedAt: string;
}

/** Persisted shape for one in-progress Receive Items session, keyed by Transfer
 *  Order header id in storage — enough to fully restore the screen's edits. */
export interface ReceiveDraftState {
  meta: LocalDraft;
  receivedQty: Record<string, number>;
  discrepancyType: DiscrepancyType;
  comment: string;
}
