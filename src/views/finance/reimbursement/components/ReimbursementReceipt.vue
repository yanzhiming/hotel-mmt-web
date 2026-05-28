<template>
  <div class="print-pages">
    <div v-for="(page, pageIndex) in pages" :key="pageIndex" class="receipt-wrapper" :class="{ 'page-break-print': pageIndex % 2 === 1 && pageIndex !== pages.length - 1 }">
      <div class="receipt-container">
        <div class="receipt-side-text">
          <div class="side-text-inner">MMT.ATOUR.LIFE 费用报销单</div>
        </div>
        <div class="receipt-main">
          <div class="receipt-title">
            <span>费用报销单</span>
          </div>
          <div class="receipt-info">
            <div style="width: 18.88cqw;">报销部门：</div>
            <div style="width: 18.88cqw; text-align: center;">
              年
              <span style="display:inline-block; width:3.33cqw;"></span>月
              <span style="display:inline-block; width:3.33cqw;"></span>日
            </div>
            <div style="width: 18.88cqw; text-align: right;">
              单据及附件共<span class="filled-data" style="display:inline-block; width: 6cqw; border-bottom: 1px solid #1a5c9e; margin: 0 0.55cqw; text-align: center;"></span>页
            </div>
          </div>
          <table class="receipt-table">
            <colgroup>
              <col style="width: 14%;">
              <col style="width: 36%;">
              <col style="width: 2.8%;">
              <col style="width: 2.8%;">
              <col style="width: 2.8%;">
              <col style="width: 2.8%;">
              <col style="width: 2.8%;">
              <col style="width: 2.8%;">
              <col style="width: 2.8%;">
              <col style="width: 2.8%;">
              <col style="width: 2.8%;">
              <col style="width: 3.8%;">
              <col style="width: 21%;">
            </colgroup>
            <tbody>
              <tr>
                <td rowspan="2">报 销 项 目</td>
                <td rowspan="2">摘&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;要</td>
                <td colspan="9">金&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;额</td>
                <td rowspan="4" style="vertical-align: middle; font-size: 1.4cqw;">
                  <div style="margin: 0 auto; line-height: 2;">备<br><br>注</div>
                </td>
                <td rowspan="4" class="filled-data word-wrap-cell" style="vertical-align: middle; text-align: left; padding: 0 0.44cqw;">{{ detail.title }}</td>
              </tr>
              <tr style="font-size: 1.33cqw;">
                <td>百</td><td>十</td><td>万</td><td>千</td><td>百</td><td>十</td><td>元</td><td>角</td><td>分</td>
              </tr>
              <tr v-for="ri in 5" :key="'r' + ri">
                <td class="td-data filled-data">{{ page.items[ri - 1] ? formatProjectLabel(page.items[ri - 1]) : '' }}</td>
                <td class="filled-data word-wrap-cell">{{ page.items[ri - 1] ? page.items[ri - 1].remark : '' }}</td>
                <td v-for="ci in 9" :key="ci" class="filled-data">{{ page.items[ri - 1] ? splitAmount(page.items[ri - 1].amount)[ci - 1] : '' }}</td>
                <td v-if="ri === 3" rowspan="4" style="vertical-align: middle; font-size: 1.4cqw;">
                  <div style="margin: 0 auto; line-height: 1.5;">领<br>导<br>审<br>批</div>
                </td>
                <td v-if="ri === 3" rowspan="4"></td>
              </tr>
              <tr>
                <td colspan="2" style="padding: 0.88cqw;">合&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;计</td>
                <td v-for="ci in 9" :key="'t' + ci" class="filled-data">{{ splitAmount(page.totalAmount)[ci - 1] }}</td>
              </tr>
              <tr>
                <td style="padding: 0.44cqw 0;">金额<br>（大写）</td>
                <td class="filled-data" style="text-align: left; padding: 0 0.55cqw;">{{ toChineseAmount(page.totalAmount) }}</td>
                <td colspan="9" style="text-align: left; padding: 0 0.55cqw;">
                  原借款：<span style="float: right; padding-right: 0.55cqw;">元</span>
                </td>
                <td colspan="2" style="text-align: left; padding: 0 1.11cqw;">
                  应退（补）款：<span style="float: right;">元</span>
                </td>
              </tr>
            </tbody>
          </table>
          <div class="receipt-footer">
            <div>会计主管</div>
            <div>复核</div>
            <div>出纳</div>
            <div>报销人</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  detail: {
    type: Object,
    required: true
  }
})

const pages = computed(() => {
  const items = props.detail.items || []
  const pageSize = 5
  const result = []
  const chunks = []
  for (let i = 0; i < items.length; i += pageSize) {
    chunks.push(items.slice(i, i + pageSize))
  }
  if (chunks.length === 0) chunks.push([])
  for (const chunk of chunks) {
    result.push({
      items: chunk,
      totalAmount: chunk.reduce((s, it) => s + parseFloat(it.amount || 0), 0)
    })
  }
  return result
})

function formatProjectLabel(item) {
  if (!item) return ''
  const name = item.projectName || ''
  const dateStr = item.consumeDate || item.consume_date || ''
  if (!dateStr) return name
  // 从日期字符串中提取 mm-dd，支持 YYYY-MM-DD 或 YYYY/MM/DD 等格式
  const match = dateStr.match(/[-/](\d{1,2})[-/](\d{1,2})/)
  if (!match) return name
  const mm = match[1].padStart(2, '0')
  const dd = match[2].padStart(2, '0')
  return `${mm}-${dd} ${name}`
}

function splitAmount(amount) {
  const fen = Math.round(parseFloat(amount || 0) * 100)
  const str = String(fen).padStart(9, '0')
  const arr = str.split('').map(Number)
  const firstNonZero = arr.findIndex(d => d !== 0)
  if (firstNonZero === -1) return arr.map(() => '')
  return arr.map((d, i) => i < firstNonZero ? '' : d)
}

function toChineseAmount(amount) {
  const digits = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖']
  const units = ['', '拾', '佰', '仟', '万', '拾', '佰', '仟', '亿']
  const fen = Math.round(parseFloat(amount || 0) * 100)
  if (fen === 0) return '零元整'
  const yuan = Math.floor(fen / 100)
  const jiao = Math.floor((fen % 100) / 10)
  const fenVal = fen % 10

  let result = ''
  if (yuan === 0) {
    result = '零元'
  } else {
    const yuanStr = String(yuan)
    let zeroFlag = false
    for (let i = 0; i < yuanStr.length; i++) {
      const digit = parseInt(yuanStr[i])
      const unitIdx = yuanStr.length - 1 - i
      if (digit === 0) {
        zeroFlag = true
      } else {
        if (zeroFlag) { result += '零'; zeroFlag = false }
        result += digits[digit] + units[unitIdx]
      }
    }
    result += '元'
  }
  if (jiao === 0 && fenVal === 0) {
    result += '整'
  } else {
    if (jiao > 0) result += digits[jiao] + '角'
    else result += '零'
    if (fenVal > 0) result += digits[fenVal] + '分'
  }
  return result
}
</script>

<style scoped>
.page-break-print {
  page-break-after: always;
  break-after: page;
}

.receipt-wrapper {
  font-family: "Kaiti", "STKaiti", "华文楷体", "SimKai", "Heiti", "SimHei", "Microsoft YaHei", sans-serif;
  padding: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #f1f1f1;
}

.receipt-container {
  background-color: #ffffff;
  width: 210mm;
  height: 135mm;
  padding: 2.2cqw 3.3cqw;
  display: flex;
  align-items: center;
  color: #1a5c9e;
  box-sizing: border-box;
  container-type: inline-size;
  max-width: 100%;
  overflow: hidden;
}

.receipt-side-text {
  width: 3.33cqw;
  display: flex;
  align-items: center;
  justify-content: center;
  border-right: 1px dashed #ccc;
  margin-right: 2.22cqw;
  align-self: stretch;
}

.side-text-inner {
  writing-mode: sideways-rl;
  transform: rotate(180deg);
  font-size: 1.33cqw;
  white-space: nowrap;
  letter-spacing: 0.11cqw;
}

.receipt-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.receipt-title {
  text-align: center;
  margin-bottom: 2.22cqw;
}

.receipt-title span {
  font-size: 3.55cqw;
  font-weight: bold;
  letter-spacing: 1.66cqw;
  border-bottom: 0.33cqw double #1a5c9e;
  padding-bottom: 0.44cqw;
  padding-left: 1.66cqw;
}

.receipt-info {
  display: flex;
  justify-content: space-between;
  font-size: 1.55cqw;
  margin-bottom: 0.88cqw;
  padding: 0 0.55cqw;
}

.receipt-table {
  width: 100%;
  border-collapse: collapse;
  text-align: center;
  table-layout: fixed;
}

.receipt-table td {
  border: 1px solid #1a5c9e;
  box-sizing: border-box;
  font-size: 1.55cqw;
}

.td-data {
  height: 4.22cqw;
}

.filled-data {
  color: #000000 !important;
  font-family: "Heiti", "SimHei", "Heiti SC", "黑体", "Microsoft YaHei", sans-serif;
}

.word-wrap-cell {
  word-break: break-all;
  word-wrap: break-word;
  white-space: normal;
  line-height: 1.3;
}

.receipt-footer {
  display: flex;
  justify-content: space-between;
  font-size: 1.55cqw;
  margin-top: 1.11cqw;
  margin-right: 8.88cqw;
  padding: 0 1.11cqw;
}
</style>
