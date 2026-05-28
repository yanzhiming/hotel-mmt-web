<template>
  <div class="reimbursement-container">
    <el-card shadow="never" class="search-form">
      <el-form :model="queryParams" inline>
        <el-form-item label="状态">
          <el-select v-model="queryParams.status" clearable placeholder="全部" @change="handleSearch" style="width: 150px">
            <el-option label="全部" value="all" />
            <el-option label="草稿" value="draft" />
            <el-option label="已提交公司" value="submitted" />
            <el-option label="财务审核中" value="auditing" />
            <el-option label="已驳回" value="rejected" />
            <el-option label="已打款" value="paid" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch" icon="Search">搜索</el-button>
          <el-button @click="resetQuery" icon="Refresh">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never">
      <div class="table-header">
        <el-button type="primary" icon="Plus" @click="handleAdd">新建报销单</el-button>
      </div>

      <el-table :data="tableData" v-loading="loading" border stripe>
        <el-table-column prop="projectName" label="项目名称" width="140" show-overflow-tooltip />
        <el-table-column prop="title" label="报销事由" min-width="200" show-overflow-tooltip />
        <el-table-column prop="totalAmount" label="合计金额" width="120">
          <template #default="{ row }">
            <span class="amount-text">¥{{ row.totalAmount }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="itemCount" label="关联明细" width="90" align="center" />
        <el-table-column prop="submitTime" label="提交时间" width="170" />
        <el-table-column label="状态" width="110" align="center">
          <template #default="{ row }">
            <el-tag size="small" :type="reimbStatusType(row.status)">{{ reimbStatusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" :width="actionColumnWidth" fixed="right">
          <template #default="{ row }">
            <div class="action-buttons-pc">
              <el-button link type="primary" @click="handleEdit(row)">编辑</el-button>
              <el-button link type="primary" @click="handleViewDetail(row)">详情</el-button>
              <el-button link type="success" v-if="row.status !== 'paid'" @click="handleConfirmPayment(row)">
                确认打款
              </el-button>
              <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
            </div>
            <el-dropdown class="action-dropdown-mb" trigger="click">
              <el-button link type="primary" size="small">
                <el-icon :size="18"><MoreFilled /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item @click="handleEdit(row)">编辑</el-dropdown-item>
                  <el-dropdown-item @click="handleViewDetail(row)">详情</el-dropdown-item>
                  <el-dropdown-item v-if="row.status !== 'paid'" @click="handleConfirmPayment(row)">确认打款</el-dropdown-item>
                  <el-dropdown-item @click="handleDelete(row)">删除</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
        </el-table-column>
      </el-table>

      <Pagination v-model:page="queryParams.page" v-model:pageSize="queryParams.pageSize" :total="total" @change="getList" />
    </el-card>

    <!-- 新建/编辑弹窗 -->
    <el-dialog :title="dialogTitle" v-model="dialogVisible" width="680px" align-center destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="100px">
        <el-form-item label="报销事由" prop="title">
          <el-input v-model="form.title" placeholder="请输入报销事由" />
        </el-form-item>
        <el-form-item label="项目名称" prop="projectName">
          <el-input v-model="form.projectName" placeholder="请输入项目名称" />
        </el-form-item>
        <el-form-item label="提交时间" prop="submitTime">
          <el-date-picker v-model="form.submitTime" type="datetime" value-format="YYYY-MM-DD HH:mm:ss"
            placeholder="选择提交时间" style="width: 100%" />
        </el-form-item>
        <el-form-item label="单据状态" prop="status">
          <el-select v-model="form.status" style="width: 100%">
            <el-option label="草稿" value="draft" />
            <el-option label="已提交公司" value="submitted" />
            <el-option label="财务审核中" value="auditing" />
            <el-option label="已驳回" value="rejected" />
            <el-option label="已打款" value="paid" />
          </el-select>
        </el-form-item>
        <el-form-item label="关联明细">
          <div class="linked-expenses">
            <div class="link-header">
              <span>已关联 {{ linkedExpenses.length }} 笔支出</span>
              <el-button v-if="!originalIsPaid" size="small" type="primary" @click="showExpensePickerHandler">添加支出</el-button>
            </div>
            <el-table v-if="linkedExpenses.length > 0" :data="linkedExpenses" size="small" border
              max-height="200">
              <el-table-column label="项目名称" width="130" show-overflow-tooltip>
                <template #default="{ row }">{{ formatProjectWithDate(row) }}</template>
              </el-table-column>
              <el-table-column prop="amount" label="金额" width="100">
                <template #default="{ row }">¥{{ row.amount }}</template>
              </el-table-column>
              <el-table-column prop="category" label="分类" width="80" />
              <el-table-column prop="consumeDate" label="日期" width="110" />
              <el-table-column prop="remark" label="备注" show-overflow-tooltip />
              <el-table-column label="凭证" width="60" align="center">
                <template #default="{ row }">
                  <el-icon v-if="row.receiptImages && row.receiptImages.length > 0" color="#67C23A"><PictureFilled /></el-icon>
                  <span v-else>-</span>
                </template>
              </el-table-column>
              <el-table-column v-if="!originalIsPaid" label="操作" width="60">
                <template #default="{ $index }">
                  <el-button link type="danger" size="small" @click="linkedExpenses.splice($index, 1)">
                    <el-icon><Delete /></el-icon>
                  </el-button>
                </template>
              </el-table-column>
            </el-table>
            <span v-else class="no-linked">暂无关联明细，可从收支明细页面批量报销或手动添加</span>
          </div>
        </el-form-item>
        <el-form-item label="已计算总额" v-if="linkedExpenses.length > 0">
          <span class="calc-total">¥{{ linkedTotal.toFixed(2) }}</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitLoading">确定</el-button>
      </template>
    </el-dialog>

    <!-- 选择支出明细弹窗 -->
    <el-dialog title="选择未报销支出" v-model="showExpensePicker" width="700px" align-center destroy-on-close>
      <el-table :data="pendingExpenses" v-loading="expenseLoading" border stripe
        @selection-change="handleExpenseSelectionChange" ref="expenseTableRef" max-height="400">
        <el-table-column type="selection" width="50" />
        <el-table-column prop="projectName" label="项目名称" width="100" show-overflow-tooltip />
        <el-table-column prop="amount" label="金额" width="100">
          <template #default="{ row }">¥{{ row.amount }}</template>
        </el-table-column>
        <el-table-column prop="category" label="分类" width="80" />
        <el-table-column prop="consumeDate" label="日期" width="110" />
        <el-table-column prop="remark" label="备注" show-overflow-tooltip />
      </el-table>
      <template #footer>
        <el-button @click="showExpensePicker = false">取消</el-button>
        <el-button type="primary" @click="confirmAddExpenses">添加选中项 ({{ pickedExpenses.length }})</el-button>
      </template>
    </el-dialog>

    <!-- 详情弹窗 -->
    <el-dialog title="报销单详情" v-model="detailVisible" width="700px" align-center>
      <template v-if="detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="项目名称">{{ detail.projectName }}</el-descriptions-item>
          <el-descriptions-item label="报销事由">{{ detail.title }}</el-descriptions-item>
          <el-descriptions-item label="单据状态">
            <el-tag size="small" :type="reimbStatusType(detail.status)">{{ reimbStatusLabel(detail.status) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="合计金额">¥{{ detail.totalAmount }}</el-descriptions-item>
          <el-descriptions-item label="提交时间">{{ detail.submitTime }}</el-descriptions-item>
        </el-descriptions>
        <el-divider />
        <h4>关联支出明细 ({{ detail.items ? detail.items.length : 0 }} 笔)</h4>
        <el-table :data="detail.items || []" size="small" border max-height="300">
          <el-table-column label="项目名称" width="130" show-overflow-tooltip>
            <template #default="{ row }">{{ formatProjectWithDate(row) }}</template>
          </el-table-column>
          <el-table-column prop="amount" label="金额" width="100">
            <template #default="{ row }">¥{{ row.amount }}</template>
          </el-table-column>
          <el-table-column prop="category" label="分类" width="80" />
          <el-table-column prop="consumeDate" label="日期" width="110" />
          <el-table-column prop="remark" label="备注" show-overflow-tooltip />
          <el-table-column label="凭证" width="70" align="center">
            <template #default="{ row }">
              <el-icon v-if="row.receiptImages && row.receiptImages.length > 0" color="#67C23A"><PictureFilled /></el-icon>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="80" align="center">
            <template #default="{ row }">
              <el-tag size="small" :type="row.status === 'paid' ? 'success' : 'info'">
                {{ row.status === 'paid' ? '已打款' : row.status === 'reimbursing' ? '报销中' : '未报销' }}
              </el-tag>
            </template>
          </el-table-column>
        </el-table>
      </template>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
        <el-button type="primary" @click="showReceiptDialog">生成报销单</el-button>
      </template>
    </el-dialog>

    <!-- 报销单预览弹窗 -->
    <el-dialog title="生成报销单" v-model="receiptVisible" width="980px" align-center destroy-on-close @opened="onReceiptDialogOpened" class="receipt-dialog">
      <div ref="receiptRenderBox" v-show="false"></div>
      <el-tabs v-model="previewTab" type="border-card">
        <el-tab-pane label="费用报销单" name="receipt">
          <iframe ref="receiptIframe" class="receipt-iframe" :src="receiptSrc" />
        </el-tab-pane>
        <el-tab-pane label="凭证粘贴单" name="voucher">
          <div class="voucher-editor-scroll">
          <div class="voucher-editor-header">
            <el-button size="small" type="primary" @click="addVoucherSheet">添加粘贴单</el-button>
            <el-button size="small" type="success" @click="autoFillVoucherImages">自动填入凭证图片</el-button>
            <el-button size="small" @click="refreshReceiptPreview">刷新报销单预览</el-button>
          </div>
          <div v-for="(sheet, si) in voucherSheets" :key="si" class="voucher-editor-sheet">
            <div class="voucher-sheet-header">
              <span>粘贴单 {{ si + 1 }} / {{ voucherSheets.length }}</span>
              <el-button v-if="voucherSheets.length > 1" size="small" type="danger" text @click="removeVoucherSheet(si)">删除此单</el-button>
            </div>
            <VoucherSheet
              :images="sheet.images"
              :total-amount="voucherTotalAmount"
              :editable="true"
              @update:images="onVoucherImagesUpdate(si, $event)"
            />
          </div>
          </div>
        </el-tab-pane>
      </el-tabs>
      <template #footer>
        <el-button @click="handleCloseReceiptDialog">关闭</el-button>
        <el-button type="primary" @click="handlePrintReceipt">打印</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, nextTick, h, render } from 'vue'
import Pagination from '@/components/Pagination.vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Plus, Delete, PictureFilled, MoreFilled } from '@element-plus/icons-vue'
import ReimbursementReceipt from './components/ReimbursementReceipt.vue'
import VoucherSheet from './components/VoucherSheet.vue'
import VoucherSheetStatic from './components/VoucherSheetStatic.vue'
import { getImgUrl, getApiOrigin } from '@/utils/imgUrl'
import {
  getReimbursementList, getReimbursementDetail, createReimbursement,
  updateReimbursement, deleteReimbursement, confirmPayment,
  getIncomeExpenseList
} from '@/api/finance'

const tableData = ref([])
const total = ref(0)
const loading = ref(false)
const queryParams = reactive({ page: 1, pageSize: 10, status: 'all' })

const isMobile = ref(false)
const onResize = () => { isMobile.value = window.innerWidth <= 768 }
const actionColumnWidth = computed(() => isMobile.value ? 60 : 260)

const reimbStatusType = (status) => {
  const map = { draft: 'info', submitted: '', auditing: 'warning', rejected: 'danger', paid: 'success' }
  return map[status] || 'info'
}

const reimbStatusLabel = (status) => {
  const map = { draft: '草稿', submitted: '已提交公司', auditing: '财务审核中', rejected: '已驳回', paid: '已打款' }
  return map[status] || status
}

const formatProjectWithDate = (item) => {
  if (!item) return ''
  const name = item.projectName || ''
  const dateStr = item.consumeDate || item.consume_date || ''
  if (!dateStr) return name
  const match = dateStr.match(/[-/](\d{1,2})[-/](\d{1,2})/)
  if (!match) return name
  const mm = match[1].padStart(2, '0')
  const dd = match[2].padStart(2, '0')
  return `${mm}-${dd} ${name}`
}

const getList = async () => {
  loading.value = true
  try {
    const res = await getReimbursementList(queryParams)
    tableData.value = (res.data.list || []).map(r => ({
      ...r,
      projectName: r.project_name,
      totalAmount: r.total_amount,
      itemCount: r.item_count,
      submitTime: r.submit_time
    }))
    total.value = res.data.total || 0
  } catch (e) {
    tableData.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  queryParams.page = 1
  getList()
}

const resetQuery = () => {
  queryParams.status = 'all'
  queryParams.page = 1
  getList()
}

// ==================== 创建/编辑弹窗 ====================
const dialogVisible = ref(false)
const dialogTitle = ref('')
let isEdit = false
const submitLoading = ref(false)
const formRef = ref(null)
const form = reactive({
  id: null,
  title: '',
  projectName: '',
  submitTime: '',
  status: 'draft',
  remark: ''
})
const linkedExpenses = ref([])
const linkedTotal = computed(() => linkedExpenses.value.reduce((s, r) => s + parseFloat(r.amount || 0), 0))
const originalIsPaid = ref(false)

const formRules = {
  title: [{ required: true, message: '请输入报销事由', trigger: 'blur' }],
  projectName: [{ required: true, message: '请输入项目名称', trigger: 'blur' }],
  submitTime: [{ required: true, message: '请选择提交时间', trigger: 'change' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
}

const resetForm = () => {
  form.id = null
  form.title = ''
  form.projectName = ''
  form.submitTime = ''
  form.status = 'draft'
  form.remark = ''
  linkedExpenses.value = []
  originalIsPaid.value = false
  isEdit = false
}

const handleAdd = () => {
  resetForm()
  dialogTitle.value = '新建报销单'
  dialogVisible.value = true
}

const handleEdit = async (row) => {
  resetForm()
  isEdit = true
  try {
    const res = await getReimbursementDetail(row.id)
    const d = res.data
    form.id = d.id
    form.title = d.title
    form.projectName = d.project_name || ''
    form.submitTime = d.submit_time
    form.status = d.status
    form.remark = d.remark
    originalIsPaid.value = d.status === 'paid'
    linkedExpenses.value = (d.items || []).map(item => ({
      id: item.id,
      amount: item.amount,
      projectName: item.project_name || '',
      category: item.category,
      consumeDate: item.consume_date,
      remark: item.remark,
      receiptImages: item.receipt_images || []
    }))
  } catch (e) { /* handled */ }
  dialogTitle.value = '编辑报销单'
  dialogVisible.value = true
}

const handleSubmit = async () => {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  submitLoading.value = true
  try {
    const payload = {
      title: form.title,
      projectName: form.projectName,
      submitTime: form.submitTime,
      status: form.status,
      remark: form.remark,
      expenseIds: linkedExpenses.value.map(e => e.id)
    }
    if (isEdit) {
      await updateReimbursement(form.id, payload)
      ElMessage.success('更新成功')
    } else {
      await createReimbursement(payload)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    getList()
  } catch (e) { /* handled */ }
  finally { submitLoading.value = false }
}

// ==================== 选择支出弹窗 ====================
const showExpensePicker = ref(false)
const pendingExpenses = ref([])
const expenseLoading = ref(false)
const pickedExpenses = ref([])
const expenseTableRef = ref(null)

const handleExpenseSelectionChange = (rows) => {
  pickedExpenses.value = rows
}

const confirmAddExpenses = () => {
  const existingIds = new Set(linkedExpenses.value.map(e => e.id))
  const newItems = pickedExpenses.value
    .filter(e => !existingIds.has(e.id))
    .map(e => ({
      id: e.id,
      amount: e.amount,
      projectName: e.projectName || e.project_name || '',
      category: e.category,
      consumeDate: e.consumeDate || e.consume_date || '',
      remark: e.remark || '',
      receiptImages: e.receiptImages || e.receipt_images || []
    }))
  linkedExpenses.value = [...linkedExpenses.value, ...newItems]
  showExpensePicker.value = false
}

const showExpensePickerHandler = async () => {
  expenseLoading.value = true
  try {
    const res = await getIncomeExpenseList({
      page: 1, pageSize: 200, type: 'expense', status: 'pending'
    })
    pendingExpenses.value = (res.data.list || []).filter(e => e.type === 'expense' && e.status === 'pending')
      .map(e => ({
        ...e,
        projectName: e.project_name,
        consumeDate: e.consume_date,
        receiptImages: e.receipt_images
      }))
  } catch (e) {
    pendingExpenses.value = []
  } finally {
    expenseLoading.value = false
  }
  showExpensePicker.value = true
}

// ==================== 详情弹窗 ====================
const detailVisible = ref(false)
const detail = ref(null)

const handleViewDetail = async (row) => {
  try {
    const res = await getReimbursementDetail(row.id)
    const d = res.data
    detail.value = {
      ...d,
      projectName: d.project_name,
      totalAmount: d.total_amount,
      submitTime: d.submit_time,
      items: (d.items || []).map(item => ({
        ...item,
        projectName: item.project_name,
        consumeDate: item.consume_date,
        receiptImages: item.receipt_images
      }))
    }
    detailVisible.value = true
  } catch (e) { /* handled */ }
}

// ==================== 报销单预览 ====================
const receiptVisible = ref(false)
const receiptSrc = ref('')
const receiptIframe = ref(null)
const receiptRenderBox = ref(null)
const receiptBlobUrl = ref(null)
const previewTab = ref('receipt')
const voucherSheets = ref([{ images: [] }])
const voucherTotalAmount = ref(0)

const showReceiptDialog = () => {
  if (!detail.value) return
  if (receiptBlobUrl.value) {
    URL.revokeObjectURL(receiptBlobUrl.value)
    receiptBlobUrl.value = null
  }
  receiptSrc.value = ''
  previewTab.value = 'receipt'
  initVoucherSheets()
  receiptVisible.value = true
}

const initVoucherSheets = () => {
  const allImages = []
  if (detail.value && detail.value.items) {
    for (const item of detail.value.items) {
      const imgs = item.receiptImages || item.receipt_images || []
      for (const src of imgs) {
        if (src) allImages.push(src)
      }
    }
  }
  voucherTotalAmount.value = parseFloat(detail.value?.totalAmount || 0)
  if (allImages.length > 0) {
    voucherSheets.value = [{ images: allImages.map((src, i) => ({
      id: Date.now() + i,
      src,
      x: (i % 3) * 30,
      y: Math.floor(i / 3) * 28,
      w: 28,
      h: 26
    })) }]
  } else {
    voucherSheets.value = [{ images: [] }]
  }
}

const autoFillVoucherImages = () => {
  initVoucherSheets()
  ElMessage.success('已自动填入所有凭证图片')
}

const addVoucherSheet = () => {
  voucherSheets.value.push({ images: [] })
}

const removeVoucherSheet = (si) => {
  voucherSheets.value.splice(si, 1)
}

const onVoucherImagesUpdate = (si, images) => {
  voucherSheets.value[si] = { ...voucherSheets.value[si], images }
}

const refreshReceiptPreview = () => {
  renderReceiptToIframe()
  previewTab.value = 'receipt'
}

const buildFullHtml = async () => {
  if (!receiptRenderBox.value || !detail.value) return ''

  const vnode = h(ReimbursementReceipt, { detail: { ...detail.value } })
  render(vnode, receiptRenderBox.value)
  await nextTick()
  let html = receiptRenderBox.value.innerHTML
  render(null, receiptRenderBox.value)

  for (const sheet of voucherSheets.value) {
    const resolvedImages = sheet.images.map(img => ({
      ...img,
      src: getImgUrl(img.src)
    }))
    const svnode = h(VoucherSheetStatic, {
      images: resolvedImages,
      totalAmount: voucherTotalAmount.value
    })
    render(svnode, receiptRenderBox.value)
    await nextTick()
    html += receiptRenderBox.value.innerHTML
    render(null, receiptRenderBox.value)
  }

  const apiOrigin = getApiOrigin()
  html = html.replace(
    /<img\s+[^>]*src\s*=\s*"(\/api\/[^"]+)"/g,
    (match, path) => match.replace(path, apiOrigin + path)
  )

  return html
}

const buildReceiptOnlyHtml = async () => {
  if (!receiptRenderBox.value || !detail.value) return ''

  const vnode = h(ReimbursementReceipt, { detail: { ...detail.value } })
  render(vnode, receiptRenderBox.value)
  await nextTick()
  const html = receiptRenderBox.value.innerHTML
  render(null, receiptRenderBox.value)
  return html
}

const collectAllStyles = () => {
  const parts = []
  document.querySelectorAll('style').forEach(s => {
    parts.push(s.outerHTML)
  })
  document.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
    parts.push(`<link rel="stylesheet" href="${link.href}">`)
  })
  return parts.join('\n')
}

const renderReceiptToIframe = async () => {
  const receiptHtml = await buildReceiptOnlyHtml()
  if (!receiptHtml) return

  const allStyles = collectAllStyles()

  const fullHtml = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>费用报销单</title>
${allStyles}
<style>@page { size: A4 portrait; margin: 0; }</style>
</head><body style="margin:0;padding:0;">
${receiptHtml}
</body></html>`

  const blob = new Blob([fullHtml], { type: 'text/html' })
  const url = URL.createObjectURL(blob)
  if (receiptBlobUrl.value) {
    URL.revokeObjectURL(receiptBlobUrl.value)
  }
  receiptBlobUrl.value = url
  receiptSrc.value = url
}

const onReceiptDialogOpened = async () => {
  await nextTick()
  renderReceiptToIframe()
}

const handleCloseReceiptDialog = () => {
  receiptVisible.value = false
  if (receiptBlobUrl.value) {
    URL.revokeObjectURL(receiptBlobUrl.value)
    receiptBlobUrl.value = null
  }
  receiptSrc.value = ''
}

const handlePrintReceipt = async () => {
  const fullHtml = await buildFullHtml()
  if (!fullHtml) return

  const allStyles = collectAllStyles()

  const combinedHtml = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>MMT - 财务工具</title>
${allStyles}
<style>@page { size: A4 portrait; margin: 0; }</style>
</head><body style="margin:0;padding:0;">
${fullHtml}
</body></html>`
  const win = window.open('', '_blank', 'width=900,height=700')
  if (win) {
    win.document.write(combinedHtml)
    win.document.close()
    setTimeout(() => win.print(), 800)
  }
}

// ==================== 确认打款 ====================
const handleConfirmPayment = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确认将报销单「${row.title}」(¥${row.totalAmount}) 标记为已打款？\n\n确认后系统将自动：\n1. 更新报销单状态为「已打款」\n2. 该单据下所有支出明细改为「已打款」\n3. 自动生成对应金额的收入流水`,
      '确认打款',
      { type: 'warning', confirmButtonText: '确认打款' }
    )
  } catch { return }
  try {
    const res = await confirmPayment(row.id)
    ElMessage.success(res.message || '打款确认成功')
    getList()
  } catch (e) { /* handled */ }
}

// ==================== 删除 ====================
const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定删除该报销单吗？关联的支出明细将恢复为未报销状态', '提示', { type: 'warning' })
  } catch { return }
  try {
    await deleteReimbursement(row.id)
    ElMessage.success('删除成功')
    getList()
  } catch (e) { /* handled */ }
}

onMounted(() => {
  onResize()
  window.addEventListener('resize', onResize)
  getList()
})

onUnmounted(() => {
  window.removeEventListener('resize', onResize)
})
</script>

<style scoped>
.reimbursement-container {
  padding: 20px;
}

.search-form {
  margin-bottom: 16px;
}

.table-header {
  margin-bottom: 16px;
}

.amount-text {
  color: #e6a23c;
  font-weight: 600;
}

.linked-expenses {
  width: 100%;
}

.link-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  font-size: 13px;
  color: #606266;
}

.no-linked {
  font-size: 13px;
  color: #c0c4cc;
}

.calc-total {
  font-size: 18px;
  font-weight: 700;
  color: #e6a23c;
}

.action-buttons-pc {
  display: flex;
  flex-wrap: nowrap;
  gap: 4px;
}

.action-dropdown-mb {
  display: none;
}

.receipt-iframe {
  width: 100%;
  height: 600px;
  border: 1px solid #dcdfe6;
}

.voucher-editor-header {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.voucher-editor-sheet {
  margin-bottom: 16px;
}

.voucher-sheet-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  font-size: 14px;
  color: #606266;
  font-weight: 600;
}

.voucher-editor-scroll {
  max-height: 60vh;
  overflow-y: auto;
  padding-right: 4px;
}

@media (max-width: 768px) {
  .receipt-dialog :deep(.el-dialog) {
    width: 96% !important;
    max-width: 98vw;
  }

  .receipt-iframe {
    height: 420px;
  }

  .action-buttons-pc {
    display: none;
  }

  .action-dropdown-mb {
    display: inline-flex;
  }

  .voucher-editor-scroll {
    max-height: 50vh;
  }
}
</style>