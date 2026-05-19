<template>
  <div class="voucher-sheet-wrap">
    <div class="receipt-wrapper">
      <div class="receipt-container">
        <div class="receipt-side-text">
          <div class="side-text-inner">MMT.ATOUR.LIFE 原始凭证粘贴单</div>
        </div>
        <div class="receipt-main">
          <div class="receipt-header">
            <div class="receipt-title">
              <span>原始凭证粘贴单</span>
            </div>
            <div class="receipt-date">
              <span>年</span><span style="display:inline-block; width:5cqw;"></span>
              <span>月</span><span style="display:inline-block; width:4cqw;"></span>
              <span>日</span>
            </div>
          </div>
          <div
            class="pasting-area"
            ref="pasteArea"
            @mousedown="onAreaMouseDown"
            @mousemove="onAreaMouseMove"
            @mouseup="onAreaMouseUp"
            @mouseleave="onAreaMouseUp"
          >
            <div
              v-for="(img, idx) in localImages"
              :key="img.id"
              class="voucher-img-wrap"
              :class="{ 'is-selected': selectedId === img.id }"
              :style="imgStyle(img)"
              @mousedown.stop="onImgMouseDown($event, idx)"
            >
              <img :src="getImgUrl(img.src)" class="voucher-img" draggable="false" />
              <div v-if="selectedId === img.id" class="resize-handle" @mousedown.stop="onResizeMouseDown($event, idx)" />
              <div v-if="selectedId === img.id" class="delete-btn" @click.stop="removeImage(idx)">×</div>
            </div>
          </div>
          <table class="receipt-footer-table">
            <colgroup>
              <col style="width: 32%;">
              <col style="width: 40%;">
              <col style="width: 28%;">
            </colgroup>
            <tbody>
              <tr>
                <td>
                  共粘贴原始凭证<span class="line-space" style="width: 7cqw; text-align: center;"></span>张
                </td>
                <td>
                  合计金额：￥<span class="line-space filled-data" style="width: 16cqw; text-align: center;">{{ totalAmount }}</span>元
                </td>
                <td>
                  签名：<span class="line-space" style="width: 12cqw;"></span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { getImgUrl } from '@/utils/imgUrl'

const props = defineProps({
  images: { type: Array, default: () => [] },
  totalAmount: { type: Number, default: 0 },
  editable: { type: Boolean, default: false }
})

const emit = defineEmits(['update:images'])

const pasteArea = ref(null)
const selectedId = ref(null)
const dragging = reactive({ idx: -1, startX: 0, startY: 0, origLeft: 0, origTop: 0 })
const resizing = reactive({ idx: -1, startX: 0, startY: 0, origW: 0, origH: 0 })

let idCounter = Date.now()

const localImages = computed({
  get: () => props.images,
  set: (val) => emit('update:images', val)
})

function imgStyle(img) {
  return {
    left: `${img.x}%`,
    top: `${img.y}%`,
    width: `${img.w}%`,
    height: `${img.h}%`
  }
}

function getPercent(clientX, clientY) {
  if (!pasteArea.value) return { x: 0, y: 0 }
  const rect = pasteArea.value.getBoundingClientRect()
  const x = ((clientX - rect.left) / rect.width) * 100
  const y = ((clientY - rect.top) / rect.height) * 100
  return { x: Math.max(0, Math.min(90, x)), y: Math.max(0, Math.min(90, y)) }
}

function onImgMouseDown(e, idx) {
  if (!props.editable) return
  selectedId.value = localImages.value[idx].id
  const img = localImages.value[idx]
  dragging.idx = idx
  dragging.startX = e.clientX
  dragging.startY = e.clientY
  dragging.origLeft = img.x
  dragging.origTop = img.y
}

function onResizeMouseDown(e, idx) {
  if (!props.editable) return
  e.preventDefault()
  const img = localImages.value[idx]
  resizing.idx = idx
  resizing.startX = e.clientX
  resizing.startY = e.clientY
  resizing.origW = img.w
  resizing.origH = img.h
}

function onAreaMouseDown(e) {
  if (!props.editable) return
  if (e.target !== pasteArea.value) return
  selectedId.value = null
}

function onAreaMouseMove(e) {
  if (!props.editable) return

  if (dragging.idx >= 0) {
    const rect = pasteArea.value.getBoundingClientRect()
    const dx = ((e.clientX - dragging.startX) / rect.width) * 100
    const dy = ((e.clientY - dragging.startY) / rect.height) * 100
    const newImages = [...localImages.value]
    newImages[dragging.idx] = {
      ...newImages[dragging.idx],
      x: Math.max(0, Math.min(90, dragging.origLeft + dx)),
      y: Math.max(0, Math.min(88, dragging.origTop + dy))
    }
    emit('update:images', newImages)
  }

  if (resizing.idx >= 0) {
    const rect = pasteArea.value.getBoundingClientRect()
    const dx = ((e.clientX - resizing.startX) / rect.width) * 100
    const dy = ((e.clientY - resizing.startY) / rect.height) * 100
    const newImages = [...localImages.value]
    newImages[resizing.idx] = {
      ...newImages[resizing.idx],
      w: Math.max(5, Math.min(90, resizing.origW + dx)),
      h: Math.max(5, Math.min(88, resizing.origH + dy))
    }
    emit('update:images', newImages)
  }
}

function onAreaMouseUp() {
  dragging.idx = -1
  resizing.idx = -1
}

function removeImage(idx) {
  const newImages = [...localImages.value]
  newImages.splice(idx, 1)
  emit('update:images', newImages)
  selectedId.value = null
}

function addImage(src) {
  const newImages = [...localImages.value, {
    id: ++idCounter,
    src,
    x: Math.min(localImages.value.length * 12, 80),
    y: Math.min(localImages.value.length * 10, 70),
    w: 25,
    h: 20
  }]
  emit('update:images', newImages)
}

defineExpose({ addImage })
</script>

<style scoped>
.voucher-sheet-wrap {
  page-break-after: always;
}
.voucher-sheet-wrap:last-child {
  page-break-after: auto;
}

.receipt-wrapper {
  font-family: "Kaiti", "STKaiti", "华文楷体", "SimKai", "Heiti", "SimHei", "Microsoft YaHei", sans-serif;
  padding: 10px 0;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #f0f2f5;
}

.receipt-container {
  background-color: #ffffff;
  width: 480px;
  aspect-ratio: 210 / 297;
  padding: 3cqw 4cqw;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  box-sizing: border-box;
  container-type: inline-size;
  color: #1a5c9e;
  display: flex;
}

.receipt-side-text {
  width: 3.5cqw;
  display: flex;
  align-items: center;
  justify-content: center;
  border-right: 1px dashed #1a5c9e;
  margin-right: 2.5cqw;
  padding-right: 0.5cqw;
}

.side-text-inner {
  writing-mode: sideways-rl;
  transform: rotate(180deg);
  font-size: 1.4cqw;
  white-space: nowrap;
  letter-spacing: 0.4cqw;
}

.receipt-main {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.receipt-header {
  text-align: center;
  margin-bottom: 2.5cqw;
  flex-shrink: 0;
}

.receipt-title {
  display: inline-block;
  margin-bottom: 1.5cqw;
}

.receipt-title span {
  font-size: 3.6cqw;
  font-weight: bold;
  letter-spacing: 1.2cqw;
  padding-bottom: 0.44cqw;
  padding-left: 1.2cqw;
  border-bottom: 3px double #1a5c9e;
}

.receipt-date {
  font-size: 1.8cqw;
  letter-spacing: 0.2cqw;
  margin-top: 0.5cqw;
}

.pasting-area {
  width: 100%;
  flex: 1;
  border: 1px solid #1a5c9e;
  border-bottom: none;
  box-sizing: border-box;
  position: relative;
  overflow: hidden;
}

.voucher-img-wrap {
  position: absolute;
  cursor: move;
  border: 2px solid transparent;
  border-radius: 2px;
  overflow: hidden;
}

.voucher-img-wrap.is-selected {
  border-color: #409EFF;
  z-index: 2;
}

.voucher-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
}

.resize-handle {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 12px;
  height: 12px;
  background: #409EFF;
  cursor: nwse-resize;
  border-radius: 0 0 2px 0;
}

.delete-btn {
  position: absolute;
  top: -8px;
  right: -8px;
  width: 18px;
  height: 18px;
  background: #f56c6c;
  color: #fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  cursor: pointer;
  line-height: 1;
  z-index: 3;
}

.receipt-footer-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  flex-shrink: 0;
}

.receipt-footer-table td {
  border: 1px solid #1a5c9e;
  height: 4.8cqw;
  font-size: 1.6cqw;
  padding: 0 1.2cqw;
  box-sizing: border-box;
  vertical-align: middle;
}

.line-space {
  display: inline-block;
  border-bottom: 1px solid #1a5c9e;
  height: 2cqw;
  vertical-align: bottom;
}

.filled-data {
  color: #000000 !important;
  font-family: "Heiti", "SimHei", "Heiti SC", "黑体", "Microsoft YaHei", sans-serif;
}

@media print {
  .receipt-wrapper {
    padding: 0;
    background: none;
  }
  .receipt-container {
    box-shadow: none;
    page-break-inside: avoid;
  }
}
</style>
