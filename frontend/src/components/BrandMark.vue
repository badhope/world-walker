<template>
  <svg
    class="brand-mark-svg"
    :width="size"
    :height="size"
    viewBox="0 0 64 64"
    fill="none"
    aria-hidden="true"
    focusable="false"
  >
    <rect width="64" height="64" rx="15" fill="#101B31" />
    <rect
      x="3.5"
      y="3.5"
      width="57"
      height="57"
      rx="11.5"
      stroke="#D8B87A"
      stroke-opacity="0.34"
    />
    <circle cx="32" cy="29" r="21" fill="#2E4C78" fill-opacity="0.38" />
    <path
      d="M5 52c8.4-9.2 18-12.4 27-12.4s18.6 3.2 27 12.4"
      stroke="#5E7B9E"
      stroke-opacity="0.7"
      stroke-width="1"
      stroke-linecap="round"
    />
    <path
      d="M11 42.5C16.4 33.4 23.8 27.2 32 24c8.2 3.2 15.6 9.4 21 18.5"
      stroke="#C99B4E"
      stroke-width="2.3"
      stroke-linecap="round"
    />
    <path
      d="M15.6 41.5c4.8-6.8 10.3-11.4 16.4-13.8 6.1 2.4 11.6 7 16.4 13.8"
      stroke="#F0DFBD"
      stroke-width="1"
      stroke-linecap="round"
      stroke-opacity="0.55"
    />
    <path
      d="M21 36.6v3.2M43 36.6v3.2"
      stroke="#C99B4E"
      stroke-width="1"
      stroke-linecap="round"
      stroke-opacity="0.8"
    />
    <circle cx="21" cy="41.8" r="1.15" fill="#F0DFBD" />
    <circle cx="43" cy="41.8" r="1.15" fill="#F0DFBD" />
    <path
      d="M32 14.2l1.55 5.15 5.15 1.55-5.15 1.6L32 27.6l-1.55-5.1-5.15-1.6 5.15-1.55L32 14.2Z"
      fill="#F1E2C3"
    />
    <path
      d="M10.4 35.6l.95 2.75 2.75.95-2.75.95-.95 2.75-.95-2.75-2.75-.95 2.75-.95.95-2.75Z"
      fill="#C99B4E"
      fill-opacity="0.85"
    />
    <path
      d="M53.6 35.6l.95 2.75 2.75.95-2.75.95-.95 2.75-.95-2.75-2.75-.95 2.75-.95.95-2.75Z"
      fill="#C99B4E"
      fill-opacity="0.85"
    />
    <circle cx="46" cy="15.5" r="1" fill="#dfd8cb" fill-opacity="0.72" />
    <circle cx="17" cy="19.5" r="0.85" fill="#dfd8cb" fill-opacity="0.55" />
    <circle cx="51.5" cy="27" r="0.75" fill="#dfd8cb" fill-opacity="0.45" />
    <circle cx="13.5" cy="27.5" r="0.65" fill="#dfd8cb" fill-opacity="0.38" />
    <circle cx="32" cy="54" r="0.9" fill="#dfd8cb" fill-opacity="0.28" />
  </svg>
</template>

<script>
export default {
  name: 'BrandMark',
  props: {
    size: {
      type: [Number, String],
      default: 32,
    },
  },
}
</script>

<style scoped>
.brand-mark-svg {
  display: block;
  flex-shrink: 0;
}
</style>
