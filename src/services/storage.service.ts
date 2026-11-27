import type { AuthSession, Brand, Company, Contact } from '@/types';

const KEYS = {
  AUTH: 'topo_auth',
  COMPANY: 'topo_company',
  CACHE_BRANDS: 'topo_cache_brands',
  CACHE_CONTACTS: 'topo_cache_contacts',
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

  clearAll(): void {
    Object.values(KEYS).forEach(remove);
  },
};
