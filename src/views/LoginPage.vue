<template>
  <ion-page>
    <ion-content class="login-content" :fullscreen="true">
      <div class="login-hero">
        <div class="login-hero-mark">TO</div>
        <h1 class="login-hero-title">TO/PO Web App</h1>
        <p class="login-hero-sub">Transfer Order &amp; Pull Out Terminal</p>
      </div>

      <div class="login-form-wrap">
        <ion-item class="login-field" lines="full">
          <ion-label position="stacked">Company</ion-label>
          <ion-select
            v-model="selectedCompanyId"
            placeholder="Select company"
            interface="action-sheet"
            :disabled="authStore.isLoading || companiesLoading"
          >
            <ion-select-option v-for="c in companies" :key="c.id" :value="c.id">
              {{ c.displayName }}
            </ion-select-option>
          </ion-select>
        </ion-item>

        <ion-item class="login-field" lines="full">
          <ion-label position="stacked">Brand</ion-label>
          <ion-select
            v-model="selectedBrandId"
            placeholder="Select brand"
            interface="action-sheet"
            :disabled="authStore.isLoading || brandsLoading || !selectedCompanyId"
          >
            <ion-select-option v-for="b in brands" :key="b.id" :value="b.id">
              {{ b.displayName }}
            </ion-select-option>
          </ion-select>
        </ion-item>

        <ion-item class="login-field" lines="full">
          <ion-label position="stacked">Username</ion-label>
          <ion-input
            v-model="username"
            autocomplete="username"
            :disabled="authStore.isLoading"
            @keyup.enter="focusPassword"
          />
        </ion-item>

        <ion-item class="login-field" lines="full">
          <ion-label position="stacked">Password</ion-label>
          <ion-input
            ref="passwordInputRef"
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
            :disabled="authStore.isLoading"
            @keyup.enter="onLogin"
          />
          <ion-button slot="end" fill="clear" size="small" @click="showPassword = !showPassword">
            <ion-icon :icon="showPassword ? eyeOffOutline : eyeOutline" slot="icon-only" />
          </ion-button>
        </ion-item>

        <p class="login-reminder">Credentials checked against Contacts in Business Central</p>

        <p v-if="authStore.error" class="login-error">{{ authStore.error }}</p>

        <ion-button
          expand="block"
          color="primary"
          class="login-submit"
          :disabled="!canSubmit || authStore.isLoading"
          @click="onLogin"
        >
          <ion-spinner v-if="authStore.isLoading" name="crescent" slot="start" />
          {{ authStore.isLoading ? 'Signing in…' : 'Login' }}
        </ion-button>
      </div>
    </ion-content>

    <SetPasswordModal :is-open="authStore.forcePasswordSetup" />
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, nextTick } from 'vue';
import {
  IonPage, IonContent, IonItem, IonLabel, IonSelect, IonSelectOption,
  IonInput, IonButton, IonIcon, IonSpinner,
} from '@ionic/vue';
import { eyeOutline, eyeOffOutline } from 'ionicons/icons';
import { useRouter } from 'vue-router';
import { ApiService } from '@/services/api.service';
import { useAuthStore } from '@/stores/auth.store';
import SetPasswordModal from '@/components/SetPasswordModal.vue';
import type { Company, Brand } from '@/types';

const router = useRouter();
const authStore = useAuthStore();

const companies = ref<Company[]>([]);
const brands = ref<Brand[]>([]);
const companiesLoading = ref(false);
const brandsLoading = ref(false);

const selectedCompanyId = ref('');
const selectedBrandId = ref('');
const username = ref('');
const password = ref('');
const showPassword = ref(false);
const passwordInputRef = ref<InstanceType<typeof IonInput> | null>(null);

const selectedCompany = computed(() => companies.value.find((c) => c.id === selectedCompanyId.value) ?? null);
const selectedBrand = computed(() => brands.value.find((b) => b.id === selectedBrandId.value) ?? null);

const canSubmit = computed(
  () => !!selectedCompany.value && !!selectedBrand.value && username.value.trim() && password.value,
);

function focusPassword(): void {
  nextTick(() => passwordInputRef.value?.$el?.setFocus?.());
}

onMounted(async () => {
  companiesLoading.value = true;
  try {
    companies.value = await ApiService.getCompanies();
  } finally {
    companiesLoading.value = false;
  }
});

watch(selectedCompanyId, async (id) => {
  selectedBrandId.value = '';
  brands.value = [];
  if (!id) return;
  brandsLoading.value = true;
  try {
    brands.value = await ApiService.getBrands(selectedCompany.value?.code);
  } finally {
    brandsLoading.value = false;
  }
});

async function onLogin(): Promise<void> {
  if (!canSubmit.value || authStore.isLoading) return;
  authStore.clearError();
  const ok = await authStore.login(
    selectedCompany.value!,
    selectedBrand.value!,
    username.value,
    password.value,
  );
  if (ok) router.replace('/app/home');
}
</script>

<style scoped>
.login-content {
  --background: var(--app-surface);
}

/* The one place besides the nav where Committed navy+teal belongs — DESIGN.md Chrome-Carries-Identity Rule */
.login-hero {
  background: var(--app-navy);
  color: var(--app-surface-raised);
  padding: 48px 24px 32px;
  text-align: center;
}

.login-hero-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  margin-bottom: 12px;
  border-radius: var(--app-radius-md);
  background: var(--app-teal);
  color: var(--app-navy-shade);
  font-family: 'IBM Plex Mono', monospace;
  font-weight: 600;
  font-size: 1.0625rem;
}

.login-hero-title {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 600;
}

.login-hero-sub {
  margin: 4px 0 0;
  font-size: 0.8125rem;
  letter-spacing: 0.02em;
  color: var(--app-teal-tint);
}

.login-form-wrap {
  max-width: 420px;
  margin: 0 auto;
  padding: 24px 20px 40px;
}

.login-field {
  --background: var(--app-surface-raised);
  --border-color: var(--app-border);
  margin-bottom: 12px;
  border-radius: var(--app-radius-sm);
}

.login-reminder {
  margin: 4px 0 16px;
  font-size: 0.8125rem;
  color: var(--app-fg-muted);
}

.login-error {
  margin: 0 0 16px;
  padding: 10px 12px;
  border-radius: var(--app-radius-sm);
  background: var(--app-status-damage-pale);
  color: var(--app-status-damage);
  font-size: 0.8125rem;
  font-weight: 500;
}

.login-submit {
  --border-radius: var(--app-radius-md);
  font-weight: 500;
}
</style>
