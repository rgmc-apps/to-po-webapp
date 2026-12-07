<template>
  <button :id="triggerId" class="profile-trigger" aria-label="Profile menu">
    <span class="profile-avatar">{{ initial }}</span>
  </button>

  <ion-popover
    :is-open="showMenu"
    :trigger="triggerId"
    side="bottom"
    alignment="end"
    @did-dismiss="showMenu = false"
  >
    <ion-content>
      <div class="popover-identity">
        <div class="popover-name">{{ authStore.user?.displayName ?? 'Operator' }}</div>
        <div class="popover-sub">{{ authStore.brand?.displayName }} &middot; {{ authStore.company?.displayName }}</div>
      </div>
      <ion-list lines="none">
        <ion-item button @click="openProfile">
          <ion-icon :icon="personCircleOutline" slot="start" />
          <ion-label>Profile</ion-label>
        </ion-item>
        <ion-item button @click="toggleTheme">
          <ion-icon :icon="isDark ? sunnyOutline : moonOutline" slot="start" />
          <ion-label>{{ isDark ? 'Light theme' : 'Dark theme' }}</ion-label>
        </ion-item>
        <ion-item button @click="onLogout">
          <ion-icon :icon="logOutOutline" slot="start" />
          <ion-label>Log out</ion-label>
        </ion-item>
      </ion-list>
    </ion-content>
  </ion-popover>

  <ion-modal :is-open="showProfileModal" @did-dismiss="showProfileModal = false">
    <ProfileModal @close="showProfileModal = false" />
  </ion-modal>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { useRouter } from 'vue-router';
import { IonPopover, IonContent, IonList, IonItem, IonLabel, IonIcon, IonModal } from '@ionic/vue';
import { personCircleOutline, sunnyOutline, moonOutline, logOutOutline } from 'ionicons/icons';
import { useAuthStore } from '@/stores/auth.store';
import { useTheme } from '@/composables/useTheme';
import ProfileModal from '@/components/ProfileModal.vue';

const router = useRouter();
const authStore = useAuthStore();
const { isDark, toggleTheme } = useTheme();

const triggerId = `profile-menu-trigger-${useId()}`;
const showMenu = ref(false);
const showProfileModal = ref(false);

const initial = computed(() => (authStore.user?.displayName?.trim()[0] ?? 'O').toUpperCase());

function openProfile(): void {
  showMenu.value = false;
  showProfileModal.value = true;
}

function onLogout(): void {
  showMenu.value = false;
  authStore.logout();
  router.replace('/login');
}
</script>

<style scoped>
.profile-trigger {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-right: 4px;
  padding: 0;
  background: transparent;
  border: none;
  cursor: pointer;
}
.profile-avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--app-teal);
  color: var(--app-navy-shade);
  font-size: var(--app-text-label-size);
  font-weight: 600;
}

ion-popover {
  --width: 232px;
}

.popover-identity {
  padding: 12px 16px;
  border-bottom: 1px solid var(--app-border);
}
.popover-name {
  font-size: var(--app-text-body-size);
  font-weight: 600;
  color: var(--app-fg);
}
.popover-sub {
  margin-top: 2px;
  font-size: var(--app-text-label-size);
  color: var(--app-fg-muted);
}
</style>
