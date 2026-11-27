import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { loadBcrypt } from '@/utils/bcrypt';
import type { Brand, Company, Contact } from '@/types';
import { ApiService, setApiCompany } from '@/services/api.service';
import { StorageService } from '@/services/storage.service';

function isBcryptHash(value: string): boolean {
  return /^\$2[abyA-Z]\$\d{2}\$/.test(value);
}

export const useAuthStore = defineStore('auth', () => {
  const company = ref<Company | null>(StorageService.getCompany());
  const brand = ref<Brand | null>(null);
  const user = ref<Contact | null>(null);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  if (company.value) setApiCompany(company.value.code);

  /** Set when a matched contact has an empty or non-bcrypt (default) passwordHash. */
  const forcePasswordSetup = ref(false);
  const pendingSetupData = ref<{ brand: Brand; contact: Contact } | null>(null);

  const isAuthenticated = computed(() => !!brand.value && !!user.value);

  function loadFromStorage(): void {
    const saved = StorageService.getAuth();
    const savedCompany = StorageService.getCompany();
    if (savedCompany) {
      company.value = savedCompany;
      setApiCompany(savedCompany.code);
    }
    if (saved) {
      brand.value = saved.brand;
      user.value = saved.user;
      const { id, username, passwordHash } = saved.user;
      const patch: Partial<typeof saved.user> = {};
      if (username)     patch.username     = username;
      if (passwordHash) patch.passwordHash = passwordHash;
      if (Object.keys(patch).length) StorageService.patchContact(id, patch);
    }
  }

  async function checkBrandAccess(contactId: string, brand: Brand): Promise<boolean> {
    try {
      const tags = await ApiService.getContactBrandTags(contactId);
      if (tags.length === 0) {
        error.value = 'No brand access has been configured for your account. Please contact head office for configuration.';
        return false;
      }
      const brandKey = brand.itemFamilyCode ?? brand.code;
      if (!tags.includes(brandKey)) {
        error.value = `You are not authorized to access ${brand.displayName}.`;
        return false;
      }
      return true;
    } catch {
      return true; // fail-open if offline or endpoint unavailable
    }
  }

  async function login(
    selectedCompany: Company,
    selectedBrand: Brand,
    username: string,
    password: string,
  ): Promise<boolean> {
    isLoading.value = true;
    error.value = null;

    try {
      let contacts = StorageService.getCachedContacts();

      if (!contacts.length) {
        contacts = await ApiService.getContacts();
        StorageService.setCachedContacts(contacts);
        contacts = StorageService.getCachedContacts();
      }

      const trimmedUsername = username.trim().toLowerCase();

      const findCandidate = (list: Contact[]) =>
        list.find((c) => c.username?.trim().toLowerCase() === trimmedUsername) ??
        list.find((c) => c.displayName?.trim().toLowerCase() === trimmedUsername);

      let candidate = findCandidate(contacts);

      if (!candidate) {
        try {
          const fresh = await ApiService.getContacts();
          StorageService.setCachedContacts(fresh);
          contacts = StorageService.getCachedContacts();
          candidate = findCandidate(contacts);
        } catch {
          // Offline — proceed with cached result
        }
      }

      if (!candidate) {
        error.value = 'Invalid username or password.';
        return false;
      }

      if (!candidate.passwordHash) {
        pendingSetupData.value = { brand: selectedBrand, contact: candidate };
        forcePasswordSetup.value = true;
        return false;
      }

      // Plain-text (non-bcrypt) password — verify match, log in, silently upgrade to bcrypt
      if (!isBcryptHash(candidate.passwordHash)) {
        const storedPlain = candidate.passwordHash.trim();
        const typedPlain  = password.trim();
        if (storedPlain !== typedPlain) {
          error.value = 'Invalid username or password.';
          return false;
        }
        if (!await checkBrandAccess(candidate.id, selectedBrand)) return false;
        const bcrypt = await loadBcrypt();
        const hash = await bcrypt.hash(typedPlain, 10);
        const upgraded = { ...candidate, passwordHash: hash };
        const all = StorageService.getCachedContacts();
        const idx = all.findIndex((x) => x.id === upgraded.id);
        if (idx >= 0) all[idx] = upgraded;
        StorageService.setCachedContacts(all);
        company.value = selectedCompany;
        brand.value = selectedBrand;
        user.value = upgraded;
        setApiCompany(selectedCompany.code);
        StorageService.setCompany(selectedCompany);
        StorageService.setAuth({ brand: selectedBrand, user: upgraded, company: selectedCompany });
        ApiService.updateContact(upgraded.id, { passwordHash: hash }).catch(() => {});
        return true;
      }

      const bcrypt = await loadBcrypt();
      const [passwordValid, isDefaultPassword] = await Promise.all([
        bcrypt.compare(password, candidate.passwordHash),
        bcrypt.compare('12345678', candidate.passwordHash),
      ]);

      if (!passwordValid) {
        error.value = 'Invalid username or password.';
        return false;
      }

      if (isDefaultPassword) {
        pendingSetupData.value = { brand: selectedBrand, contact: candidate };
        forcePasswordSetup.value = true;
        return false;
      }

      if (!await checkBrandAccess(candidate.id, selectedBrand)) return false;

      company.value = selectedCompany;
      brand.value = selectedBrand;
      user.value = candidate;
      setApiCompany(selectedCompany.code);
      StorageService.setCompany(selectedCompany);
      StorageService.setAuth({ brand: selectedBrand, user: candidate, company: selectedCompany });
      return true;
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Login failed. Please try again.';
      return false;
    } finally {
      isLoading.value = false;
    }
  }

  async function completePasswordSetup(newPassword: string): Promise<void> {
    if (!pendingSetupData.value) return;
    const { contact: c } = pendingSetupData.value;

    const bcrypt = await loadBcrypt();
    const hash = await bcrypt.hash(newPassword, 10);
    const updated: Contact = { ...c, passwordHash: hash };

    const contacts = StorageService.getCachedContacts();
    const idx = contacts.findIndex((x) => x.id === updated.id);
    if (idx >= 0) contacts[idx] = updated;
    StorageService.setCachedContacts(contacts);

    ApiService.updateContact(updated.id, { passwordHash: hash }).catch(() => {});

    forcePasswordSetup.value = false;
    pendingSetupData.value = null;
  }

  function clearPasswordSetup(): void {
    forcePasswordSetup.value = false;
    pendingSetupData.value = null;
  }

  function logout(): void {
    company.value = null;
    brand.value = null;
    user.value = null;
    setApiCompany(null);
    StorageService.clearAuth();
    StorageService.clearCompany();
  }

  function clearError(): void {
    error.value = null;
  }

  return {
    company,
    brand,
    user,
    isAuthenticated,
    isLoading,
    error,
    forcePasswordSetup,
    pendingSetupData,
    loadFromStorage,
    login,
    completePasswordSetup,
    clearPasswordSetup,
    logout,
    clearError,
  };
});
