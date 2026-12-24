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
    <rect width="64" height="64" rx="18" fill="#0B1634" />
    <circle cx="32" cy="27" r="25" fill="#2B55E6" fill-opacity="0.22" />
    <circle cx="32" cy="26" r="12" fill="#6689FF" fill-opacity="0.16" />
    <path
      d="M4 53c8.8-9.8 18.5-13 28-13s19.2 3.2 28 13"
      stroke="#3D63D8"
      stroke-opacity="0.55"
      stroke-width="1.2"
      stroke-linecap="round"
    />
    <path
      d="M10 41.5C15.6 32.2 23.2 25.8 32 22.4c8.8 3.4 16.4 9.8 22 19.1"
      stroke="#F2B84B"
      stroke-width="2.6"
      stroke-linecap="round"
    />
    <path
      d="M14.8 40.8c5-7.2 10.7-12.2 17.2-14.8 6.5 2.6 12.2 7.6 17.2 14.8"
      stroke="#FFE3A3"
      stroke-width="1.1"
      stroke-linecap="round"
      stroke-opacity="0.65"
    />
    <path
      d="M21 35.5v4M43 35.5v4"
      stroke="#F2B84B"
      stroke-width="1"
      stroke-linecap="round"
      stroke-opacity="0.55"
    />
    <circle cx="21" cy="41.5" r="1.2" fill="#FFE3A3" />
    <circle cx="43" cy="41.5" r="1.2" fill="#FFE3A3" />
    <path
      d="M32 14.4l1.75 5.25 5.25 1.65-5.25 1.75L32 28.3l-1.75-5.25-5.25-1.75 5.25-1.65L32 14.4Z"
      fill="#FFE8AE"
    />
    <path
      d="M9.2 36.8l1.2 3.4 3.4 1.2-3.4 1.2-1.2 3.4-1.2-3.4-3.4-1.2 3.4-1.2 1.2-3.4Z"
      fill="#F2B84B"
    />
    <path
      d="M54.8 36.8l1.2 3.4 3.4 1.2-3.4 1.2-1.2 3.4-1.2-3.4-3.4-1.2 3.4-1.2 1.2-3.4Z"
      fill="#F2B84B"
    />
    <circle cx="46" cy="15.5" r="1.1" fill="#D9E4FF" fill-opacity="0.8" />
    <circle cx="17" cy="19.5" r="0.9" fill="#D9E4FF" fill-opacity="0.65" />
    <circle cx="51.5" cy="27" r="0.8" fill="#D9E4FF" fill-opacity="0.5" />
    <circle cx="13.5" cy="27.5" r="0.7" fill="#D9E4FF" fill-opacity="0.4" />
    <circle cx="32" cy="55" r="1" fill="#D9E4FF" fill-opacity="0.3" />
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