import type { AuthSession, Brand, Company, Contact } from '@/types';

const KEYS = {
  AUTH: 'topo_auth',
  COMPANY: 'topo_company',
  CACHE_BRANDS: 'topo_cache_brands',
  CACHE_CONTACTS: 'topo_cache_contacts',
  DRAFT_RECEIVE_ITEMS: 'topo_draft_receive_items',
  DRAFT_PULL_OUT: 'topo_draft_pull_out',
} as const;

function get<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function set<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // localStorage full/unavailable — non-fatal, next read just misses cache
  }
}

function remove(key: string): void {
  localStorage.removeItem(key);
}

export const StorageService = {
  getAuth(): AuthSession | null {
    return get<AuthSession>(KEYS.AUTH);
  },
  setAuth(session: AuthSession): void {
    set(KEYS.AUTH, session);
  },
  clearAuth(): void {
    remove(KEYS.AUTH);
  },

  getCompany(): Company | null {
    return get<Company>(KEYS.COMPANY);
  },
  setCompany(company: Company): void {
    set(KEYS.COMPANY, company);
  },
  clearCompany(): void {
    remove(KEYS.COMPANY);
  },

  getCachedBrands(): Brand[] {
    return get<Brand[]>(KEYS.CACHE_BRANDS) ?? [];
  },
  setCachedBrands(brands: Brand[]): void {
    set(KEYS.CACHE_BRANDS, brands);
  },

  getCachedContacts(): Contact[] {
    return get<Contact[]>(KEYS.CACHE_CONTACTS) ?? [];
  },
  setCachedContacts(contacts: Contact[]): void {
    const existing = get<Contact[]>(KEYS.CACHE_CONTACTS) ?? [];
    const merged = contacts.map((c) => {
      const prev = existing.find((e) => e.id === c.id);
      return {
        ...c,
        username:     c.username     ?? prev?.username,
        passwordHash: c.passwordHash ?? prev?.passwordHash,
      };
    });
    set(KEYS.CACHE_CONTACTS, merged);
  },
  patchContact(id: string, fields: Partial<Contact>): void {
    const contacts = get<Contact[]>(KEYS.CACHE_CONTACTS) ?? [];
    const idx = contacts.findIndex((c) => c.id === id);
    if (idx < 0) return;
    contacts[idx] = { ...contacts[idx], ...fields };
    set(KEYS.CACHE_CONTACTS, contacts);
  },

  // Keyed by Transfer Order header id — enough unfinished Receive Items sessions
  // can exist at once (one per in-progress TO). Shape is owned by the caller.
  getReceiveDrafts<T>(): Record<string, T> {
    return get<Record<string, T>>(KEYS.DRAFT_RECEIVE_ITEMS) ?? {};
  },
  setReceiveDraft<T>(headerId: string, draft: T): void {
    const all = get<Record<string, T>>(KEYS.DRAFT_RECEIVE_ITEMS) ?? {};
    all[headerId] = draft;
    set(KEYS.DRAFT_RECEIVE_ITEMS, all);
  },
  removeReceiveDraft(headerId: string): void {
    const all = get<Record<string, unknown>>(KEYS.DRAFT_RECEIVE_ITEMS) ?? {};
    delete all[headerId];
    set(KEYS.DRAFT_RECEIVE_ITEMS, all);
  },

  // Only one Pull Out draft can be in progress at a time (the store only tracks one).
  getPullOutDraft<T>(): T | null {
    return get<T>(KEYS.DRAFT_PULL_OUT);
  },
  setPullOutDraft<T>(draft: T): void {
    set(KEYS.DRAFT_PULL_OUT, draft);
  },
  clearPullOutDraft(): void {
    remove(KEYS.DRAFT_PULL_OUT);
  },

  clearAll(): void {
    Object.values(KEYS).forEach(remove);
  },
};
