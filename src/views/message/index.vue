<template>
  <div class="message-page">
    <MessageBoard />
  </div>
</template>

<script setup>
import MessageBoard from '@/components/MessageBoard.vue'
</script>

<style scoped>
.message-page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

@media (max-width: 768px) {
  .message-page {
    padding: 12px;
  }
}
</style>

