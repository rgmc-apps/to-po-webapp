<template>
  <ion-header>
    <ion-toolbar>
      <ion-title>{{ title }}</ion-title>
      <ion-buttons slot="end">
        <ion-button @click="$emit('close')"><ion-icon :icon="closeOutline" slot="icon-only" /></ion-button>
      </ion-buttons>
    </ion-toolbar>
    <ion-toolbar>
      <ion-searchbar
        v-model="query"
        placeholder="Search by name or code"
        :debounce="0"
        inputmode="search"
        show-clear-button="focus"
      />
    </ion-toolbar>
  </ion-header>
  <ion-content>
    <ion-list v-if="filtered.length" lines="full">
      <ion-item v-for="item in filtered" :key="item.value" button @click="$emit('select', item.value)">
        <ion-label>{{ item.label }}</ion-label>
      </ion-item>
    </ion-list>
    <p v-else class="empty-hint">No matches for "{{ query }}".</p>
  </ion-content>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonSearchbar, IonContent, IonList, IonItem, IonLabel } from '@ionic/vue';
import { closeOutline } from 'ionicons/icons';

const props = defineProps<{
  title: string;
  items: { value: string; label: string }[];
}>();
defineEmits<{ select: [value: string]; close: [] }>();

const query = ref('');

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return props.items;
  return props.items.filter((i) => i.label.toLowerCase().includes(q) || i.value.toLowerCase().includes(q));
});
</script>

<style scoped>
.empty-hint { color: var(--app-fg-muted); font-size: var(--app-text-body-size); padding: 8px 4px; }
</style>
