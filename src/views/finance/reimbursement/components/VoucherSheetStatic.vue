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
          <div class="pasting-area">
            <div
              v-for="img in images"
              :key="img.id"
              class="voucher-img-wrap"
              :style="{ left: img.x + '%', top: img.y + '%', width: img.w + '%', height: img.h + '%' }"
            >
              <img :src="getImgUrl(img.src)" class="voucher-img" />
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
import { getImgUrl } from '@/utils/imgUrl'

defineProps({
  images: { type: Array, default: () => [] },
  totalAmount: { type: Number, default: 0 }
})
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
  padding: 40px 0;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #f0f2f5;
}

.receipt-container {
  background-color: #ffffff;
  width: 210mm;
  aspect-ratio: 210 / 297;
  max-width: 100%;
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
  overflow: hidden;
}

.voucher-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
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
