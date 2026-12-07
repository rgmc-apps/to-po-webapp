<template>
  <ion-modal :is-open="isOpen" :can-dismiss="canDismiss">
    <ion-page class="set-pw-page">
      <ion-content class="set-pw-content">
        <div class="set-pw-container">
          <div class="set-pw-header">
            <div class="set-pw-avatar">{{ userInitial }}</div>
            <h1 class="set-pw-title">Set Your Password</h1>
            <p class="set-pw-name">{{ displayName }}</p>
            <p class="set-pw-desc">Your account doesn't have a secure password yet. Create one to continue.</p>
          </div>

          <ion-item class="form-field" lines="full">
            <ion-label position="stacked">New Password</ion-label>
            <ion-input
              v-model="newPassword"
              :type="showNew ? 'text' : 'password'"
              placeholder="Min. 6 characters"
              autocomplete="new-password"
              :disabled="isSaving"
              @keyup.enter="submit"
            />
            <ion-button slot="end" fill="clear" size="small" @click="showNew = !showNew">
              <ion-icon :icon="showNew ? eyeOffOutline : eyeOutline" slot="icon-only" />
            </ion-button>
          </ion-item>

          <ion-item class="form-field" lines="full">
            <ion-label position="stacked">Confirm Password</ion-label>
            <ion-input
              v-model="confirmPassword"
              :type="showConfirm ? 'text' : 'password'"
              placeholder="Re-enter password"
              autocomplete="new-password"
              :disabled="isSaving"
              @keyup.enter="submit"
            />
            <ion-button slot="end" fill="clear" size="small" @click="showConfirm = !showConfirm">
              <ion-icon :icon="showConfirm ? eyeOffOutline : eyeOutline" slot="icon-only" />
            </ion-button>
          </ion-item>

          <p v-if="validationMsg" class="val-msg" :class="{ 'val-msg--ok': isValid }">{{ validationMsg }}</p>

          <ion-button expand="block" color="primary" class="set-pw-btn" :disabled="!isValid || isSaving" @click="submit">
            <ion-spinner v-if="isSaving" name="crescent" slot="start" />
            {{ isSaving ? 'Securing password…' : 'Set Password' }}
          </ion-button>

          <ion-button fill="clear" class="cancel-btn" :disabled="isSaving" @click="cancel">Cancel</ion-button>
        </div>
      </ion-content>
    </ion-page>
  </ion-modal>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import {
  IonModal, IonPage, IonContent, IonItem, IonLabel, IonInput, IonButton, IonIcon, IonSpinner,
  toastController,
} from '@ionic/vue';
import { eyeOutline, eyeOffOutline } from 'ionicons/icons';
import { useAuthStore } from '@/stores/auth.store';

defineProps<{ isOpen: boolean }>();

const authStore = useAuthStore();

const newPassword = ref('');
const confirmPassword = ref('');
const showNew = ref(false);
const showConfirm = ref(false);
const isSaving = ref(false);
const canDismiss = ref(false);

const displayName = computed(() => authStore.pendingSetupData?.contact.displayName ?? 'Your Account');
const userInitial = computed(() => displayName.value.charAt(0).toUpperCase());

const validationMsg = computed(() => {
  if (!newPassword.value && !confirmPassword.value) return '';
  if (newPassword.value.length < 6) return 'Password must be at least 6 characters.';
  if (confirmPassword.value && newPassword.value !== confirmPassword.value) return 'Passwords do not match.';
  if (newPassword.value && newPassword.value === confirmPassword.value) return 'Passwords match.';
  return '';
});

const isValid = computed(() => newPassword.value.length >= 6 && newPassword.value === confirmPassword.value);

/* Does not auto-login after setup (the store's completePasswordSetup only updates the
 * stored hash, it doesn't populate auth state) — simplest correct flow is to ask the
 * operator to sign in again with the password they just set, same as the consignment app. */
async function submit(): Promise<void> {
  if (!isValid.value || isSaving.value) return;
  isSaving.value = true;
  try {
    await authStore.completePasswordSetup(newPassword.value);
    newPassword.value = '';
    confirmPassword.value = '';
    canDismiss.value = true;
    const t = await toastController.create({
      message: 'Password set. Sign in with your new password.',
      duration: 3000,
      color: 'success',
      position: 'bottom',
    });
    t.present();
  } catch {
    const t = await toastController.create({
      message: 'Failed to set password. Please try again.',
      duration: 2500,
      color: 'danger',
      position: 'bottom',
    });
    t.present();
  } finally {
    isSaving.value = false;
  }
}

function cancel(): void {
  newPassword.value = '';
  confirmPassword.value = '';
  canDismiss.value = true;
  authStore.clearPasswordSetup();
}
</script>

<style scoped>
.set-pw-page,
.set-pw-content {
  --background: var(--app-navy);
}

.set-pw-container {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px 32px;
  gap: 16px;
  box-sizing: border-box;
  max-width: 420px;
  margin: 0 auto;
}

.set-pw-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  text-align: center;
  margin-bottom: 8px;
}

.set-pw-avatar {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: rgba(var(--ion-color-primary-rgb), 0.16);
  border: 2px solid var(--app-teal);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--app-text-headline-size);
  font-weight: var(--app-text-headline-weight);
  color: var(--app-teal-tint);
}

.set-pw-title {
  font-size: var(--app-text-headline-size);
  font-weight: var(--app-text-headline-weight);
  color: var(--app-surface-raised);
  margin: 0;
}

.set-pw-name {
  font-size: var(--app-text-label-size);
  font-weight: var(--app-text-label-weight);
  color: var(--app-teal-tint);
  margin: 0;
}

.set-pw-desc {
  font-size: var(--app-text-label-size);
  color: var(--app-fg-muted);
  margin: 4px 0 0;
  max-width: 280px;
}

/* Tighter rhythm than the default .form-field spacing — a compact two-field modal, not a long form */
.form-field {
  width: 100%;
  margin-bottom: 4px;
}

.val-msg {
  width: 100%;
  padding: 8px 10px;
  border-radius: var(--app-radius-sm);
  font-size: var(--app-text-label-size);
  font-weight: var(--app-text-label-weight);
  margin: 8px 0 0;
  background: var(--app-status-damage-pale);
  color: var(--app-status-damage);
}

.val-msg--ok {
  background: var(--app-status-completed-pale);
  color: var(--app-status-completed);
}

.set-pw-btn {
  width: 100%;
  margin-top: 16px;
  --border-radius: var(--app-radius-md);
}

.cancel-btn {
  color: var(--app-fg-muted);
  font-size: var(--app-text-label-size);
}
</style>
