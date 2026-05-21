<template>
  <div class="pagination-wrap">
    <el-pagination
      v-model:current-page="pageModel"
      v-model:page-size="pageSizeModel"
      :page-sizes="[10, 20, 50]"
      :total="total"
      :size="'small'"
      layout="total, sizes, prev, pager, next"
      @size-change="$emit('change')"
      @current-change="$emit('change')"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  page: { type: Number, default: 1 },
  pageSize: { type: Number, default: 10 },
  total: { type: Number, default: 0 }
})

const emit = defineEmits(['update:page', 'update:pageSize', 'change'])

const pageModel = computed({
  get: () => props.page,
  set: (v) => emit('update:page', v)
})

const pageSizeModel = computed({
  get: () => props.pageSize,
  set: (v) => emit('update:pageSize', v)
})
</script>

<style scoped>
.pagination-wrap {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

@media (max-width: 768px) {
  .pagination-wrap {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }

  .pagination-wrap :deep(.el-pagination) {
    flex-wrap: wrap;
    justify-content: center;
  }
}
</style>
