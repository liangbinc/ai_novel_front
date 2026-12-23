<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    name: string
    size?: number
  }>(),
  { size: 18 },
)

const paths: Record<string, string[]> = {
  pen: [
    'M12 20h9',
    'M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z',
    'm15 5 3 3',
  ],
  tasks: [
    'M9 6h11',
    'M9 12h11',
    'M9 18h11',
    'M4 6h.01',
    'M4 12h.01',
    'M4 18h.01',
  ],
  plus: ['M12 5v14', 'M5 12h14'],
  arrowLeft: ['m15 18-6-6 6-6'],
  arrowRight: ['m9 18 6-6-6-6'],
  refresh: [
    'M20 11a8 8 0 0 0-14.9-4',
    'M4 4v4h4',
    'M4 13a8 8 0 0 0 14.9 4',
    'M20 20v-4h-4',
  ],
  stop: ['M6 6h12v12H6z'],
  sparkles: [
    'm12 3-1.9 4.6L5.5 9.5l4.6 1.9L12 16l1.9-4.6 4.6-1.9-4.6-1.9Z',
    'm19 15-.8 1.8-1.8.8 1.8.8L19 21l.8-1.8 1.8-.8-1.8-.8Z',
    'm5 14-.7 1.5-1.5.7 1.5.7L5 19l.7-1.5 1.5-.7-1.5-.7Z',
  ],
  key: [
    'M21 2 9 14',
    'm15 8 3 3',
    'M7.5 13.5a4.5 4.5 0 1 0 3 3',
  ],
  logout: ['M10 17l5-5-5-5', 'M15 12H3', 'M21 19V5'],
  copy: [
    'M8 8h11v11H8z',
    'M5 16H3V3h13v2',
  ],
  check: ['m5 12 4 4L19 6'],
  alert: [
    'M12 9v4',
    'M12 17h.01',
    'M10.3 3.7 2.5 17.2A2 2 0 0 0 4.2 20h15.6a2 2 0 0 0 1.7-2.8L13.7 3.7a2 2 0 0 0-3.4 0Z',
  ],
  activity: ['M3 12h4l2-7 4 14 2-7h6'],
  coins: [
    'M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3Z',
    'M4 6v5c0 1.7 3.6 3 8 3s8-1.3 8-3V6',
    'M4 11v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5',
  ],
  menu: ['M4 7h16', 'M4 12h16', 'M4 17h16'],
  x: ['M6 6l12 12', 'M18 6 6 18'],
  clock: ['M12 6v6l4 2', 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z'],
  file: [
    'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z',
    'M14 2v6h6',
    'M8 13h8',
    'M8 17h6',
  ],
  layers: [
    'm12 2 9 5-9 5-9-5Z',
    'm3 12 9 5 9-5',
    'm3 17 9 5 9-5',
  ],
  chevronDown: ['m6 9 6 6 6-6'],
  chevronRight: ['m9 18 6-6-6-6'],
  eye: [
    'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z',
    'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  ],
  eyeOff: [
    'm3 3 18 18',
    'M10.6 10.6a2 2 0 0 0 2.8 2.8',
    'M9.9 4.2A10.8 10.8 0 0 1 12 4c6.5 0 10 8 10 8a17 17 0 0 1-2.2 3.3',
    'M6.6 6.6C3.7 8.4 2 12 2 12s3.5 8 10 8a10 10 0 0 0 4.2-.9',
  ],
  inbox: [
    'M4 4h16v16H4z',
    'M4 14h5l2 3h2l2-3h5',
  ],
  link: [
    'M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.2 1.2',
    'M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.2-1.2',
  ],
  trash: [
    'M4 7h16',
    'M9 7V4h6v3',
    'M18 7l-1 14H7L6 7',
    'M10 11v6',
    'M14 11v6',
  ],
  book: [
    'M4 19.5A2.5 2.5 0 0 1 6.5 17H20',
    'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z',
  ],
}

const iconPaths = computed(() => paths[props.name] || paths.file)
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.7"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path v-for="path in iconPaths" :key="path" :d="path" />
  </svg>
</template>
