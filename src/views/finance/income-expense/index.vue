<template>
  <div class="income-expense-container">
    <div class="stats-row">
      <el-card shadow="hover" class="stat-card">
        <div class="stat-body">
          <div class="stat-label">待报销金额</div>
          <div class="stat-value pending">¥{{ stats.pendingAmount }}</div>
          <div class="stat-desc">未提交报销的因公支出总额</div>
        </div>
      </el-card>
      <el-card shadow="hover" class="stat-card">
        <div class="stat-body">
          <div class="stat-label">报销中金额</div>
          <div class="stat-value reimbursing">¥{{ stats.reimbursingAmount }}</div>
          <div class="stat-desc">已提交报销，尚未回款</div>
        </div>
      </el-card>
    </div>

    <el-card shadow="never" class="search-form">
      <div class="search-toggle-bar">
        <el-button size="small" text @click="searchExpanded = !searchExpanded">
          <el-icon><component :is="searchExpanded ? 'ArrowUp' : 'ArrowDown'" /></el-icon>
          {{ searchExpanded ? '收起筛选' : '展开筛选' }}
        </el-button>
      </div>
      <el-form :model="queryParams" inline class="search-form-inner" :class="{ 'search-collapsed': !searchExpanded }">
        <el-form-item label="状态" class="search-item-half">
          <el-select v-model="queryParams.status" clearable placeholder="全部" @change="handleSearch" style="width: 100%">
            <el-option label="全部" value="all" />
            <el-option label="未报销" value="pending" />
            <el-option label="报销中" value="reimbursing" />
            <el-option label="已打款" value="paid" />
          </el-select>
        </el-form-item>
        <el-form-item label="收支类型" class="search-item-half">
          <el-select v-model="queryParams.type" clearable placeholder="全部" @change="handleSearch" style="width: 100%">
            <el-option label="全部" value="all" />
            <el-option label="因公支出" value="expense" />
            <el-option label="报销收入" value="income" />
          </el-select>
        </el-form-item>
        <el-form-item label="消费分类" class="search-item-half">
          <el-select v-model="queryParams.category" clearable placeholder="全部" @change="handleSearch" style="width: 100%">
            <el-option label="全部" value="all" />
            <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
          </el-select>
        </el-form-item>
        <el-form-item label="项目名称" class="search-item-half">
          <el-input v-model="queryParams.projectName" placeholder="输入项目名称" clearable
            @keyup.enter="handleSearch" style="width: 100%" />
        </el-form-item>
        <el-form-item label="日期范围" class="search-item-full">
          <el-date-picker v-model="dateRange" type="daterange" range-separator="至"
            start-placeholder="开始日期" end-placeholder="结束日期" value-format="YYYY-MM-DD"
            @change="handleDateChange" style="width: 100%" />
        </el-form-item>
        <el-form-item>
          <el-input v-model="queryParams.keyword" placeholder="搜索项目/备注/分类" clearable
            @keyup.enter="handleSearch" style="width: 200px;">
            <template #prefix><el-icon><Search /></el-icon></template>
          </el-input>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch" icon="Search">搜索</el-button>
          <el-button @click="resetQuery" icon="Refresh">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never">
      <div class="table-header">
        <div class="left-actions">
          <el-button type="primary" icon="Plus" @click="handleAdd">记一笔支出</el-button>
          <el-button type="warning" icon="Upload" :disabled="selectedRows.length === 0"
            @click="handleBatchReimburse">
            批量报销 ({{ selectedRows.length }})
          </el-button>
        </div>
        <div v-if="selectedRows.length > 0" class="batch-info">
          已选 <strong>{{ selectedRows.length }}</strong> 笔，合计垫付金额 <strong class="amount-highlight">¥{{ selectedTotal.toFixed(2) }}</strong>
        </div>
      </div>

      <el-table :data="tableData" v-loading="loading" border stripe
        @selection-change="handleSelectionChange" ref="tableRef" row-key="id">
        <el-table-column type="selection" width="50" :selectable="row => row.type === 'expense' && !row.reimbursementId" />
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag size="small" :type="statusTagType(row.status)" effect="dark">
              {{ statusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="type" label="类型" width="90">
          <template #default="{ row }">
            <el-tag size="small" :type="row.type === 'income' ? 'success' : 'danger'" effect="plain">
              {{ row.type === 'income' ? '报销收入' : '因公支出' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="consumeDate" label="日期" width="110" sortable />
        <el-table-column prop="projectName" label="项目名称" width="120" show-overflow-tooltip />
        <el-table-column prop="category" label="消费分类" width="100" />
        <el-table-column prop="amount" label="金额" width="120" sortable>
          <template #default="{ row }">
            <span :class="amountCellClass(row)">
              {{ row.type === 'income' ? '+' : '-' }}¥{{ row.amount }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注" min-width="180" show-overflow-tooltip />
        <el-table-column label="凭证" width="70" align="center">
          <template #default="{ row }">
            <el-icon v-if="row.receiptImages && row.receiptImages.length > 0" color="#67C23A"><PictureFilled /></el-icon>
            <span v-else class="no-receipt">-</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button v-if="!row.reimbursementId" link type="primary" @click="handleEdit(row)">编辑</el-button>
            <el-button v-if="!row.reimbursementId" link type="danger" @click="handleDelete(row)">删除</el-button>
            <span v-if="row.reimbursementId" class="no-action">-</span>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrap">
        <el-pagination
          v-model:current-page="queryParams.page"
          v-model:page-size="queryParams.pageSize"
          :page-sizes="[10, 20, 50]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="getList"
          @current-change="getList"
        />
      </div>
    </el-card>

    <el-dialog :title="dialogTitle" v-model="dialogVisible" width="560px" align-center destroy-on-close @opened="onDialogOpened">
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="100px">
        <el-form-item label="金额" prop="amount">
          <el-input-number v-model="form.amount" :min="0.01" :precision="2"
            style="width: 100%" placeholder="请输入金额" />
        </el-form-item>
        <el-form-item label="项目名称" prop="projectName">
          <el-input v-model="form.projectName" placeholder="请输入项目名称" />
        </el-form-item>
        <el-form-item label="消费分类" prop="category">
          <el-select v-model="form.category" placeholder="请选择分类" clearable allow-create filterable style="width: 100%">
            <el-option label="打车" value="打车" />
            <el-option label="餐饮" value="餐饮" />
            <el-option label="住宿" value="住宿" />
            <el-option label="办公" value="办公" />
            <el-option label="交通" value="交通" />
            <el-option label="其他" value="其他" />
          </el-select>
        </el-form-item>
        <el-form-item label="消费日期" prop="consumeDate">
          <el-date-picker v-model="form.consumeDate" type="date" value-format="YYYY-MM-DD"
            placeholder="选择日期" style="width: 100%" />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="用途备注" />
        </el-form-item>
        <el-form-item label="发票凭证">
          <CosUpload v-model="form.receiptImages" :limit="9" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitLoading">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Plus, PictureFilled, ArrowDown, ArrowUp } from '@element-plus/icons-vue'
import CosUpload from '@/components/CosUpload.vue'
import {
  getIncomeExpenseList, getIncomeExpenseStats, getAllCategories,
  createIncomeExpense, updateIncomeExpense, deleteIncomeExpense, batchReimburse
} from '@/api/finance'
import { useRouter } from 'vue-router'

const router = useRouter()

const stats = reactive({ pendingAmount: 0, reimbursingAmount: 0 })
const categories = ref([])
const tableData = ref([])
const total = ref(0)
const loading = ref(false)
const dateRange = ref([])
const tableRef = ref(null)
const searchExpanded = ref(false)

const queryParams = reactive({
  page: 1,
  pageSize: 10,
  type: 'all',
  status: 'all',
  category: 'all',
  projectName: '',
  keyword: '',
  startDate: '',
  endDate: ''
})

const selectedRows = ref([])
const selectedTotal = computed(() => {
  return selectedRows.value.reduce((sum, r) => sum + parseFloat(r.amount || 0), 0)
})

const fetchStats = async () => {
  try {
    const res = await getIncomeExpenseStats()
    stats.pendingAmount = res.data.pending_amount || 0
    stats.reimbursingAmount = res.data.reimbursing_amount || 0
  } catch (e) { /* ignore */ }
}

const fetchCategories = async () => {
  try {
    const res = await getAllCategories()
    categories.value = res.data || []
  } catch (e) { /* ignore */ }
}

const getList = async () => {
  loading.value = true
  try {
    const res = await getIncomeExpenseList(queryParams)
    tableData.value = (res.data.list || []).map(r => ({
      ...r,
      projectName: r.project_name,
      consumeDate: r.consume_date,
      receiptImages: r.receipt_images,
      reimbursementId: r.reimbursement_id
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
  fetchStats()
}

const resetQuery = () => {
  queryParams.type = 'all'
  queryParams.status = 'all'
  queryParams.category = 'all'
  queryParams.projectName = ''
  queryParams.keyword = ''
  queryParams.startDate = ''
  queryParams.endDate = ''
  dateRange.value = []
  queryParams.page = 1
  getList()
  fetchStats()
}

const handleDateChange = (val) => {
  if (val && val.length === 2) {
    queryParams.startDate = val[0]
    queryParams.endDate = val[1]
  } else {
    queryParams.startDate = ''
    queryParams.endDate = ''
  }
  handleSearch()
}

const handleSelectionChange = (rows) => {
  selectedRows.value = rows
}

const statusTagType = (status) => {
  const map = { pending: 'info', reimbursing: 'primary', paid: 'success' }
  return map[status] || 'info'
}

const statusLabel = (status) => {
  const map = { pending: '未报销', reimbursing: '报销中', paid: '已打款' }
  return map[status] || status
}

const amountCellClass = (row) => {
  if (row.status === 'paid') return 'paid-text'
  return row.type === 'income' ? 'income-text' : 'expense-text'
}

const dialogVisible = ref(false)
const dialogTitle = ref('')
let isEdit = false
const submitLoading = ref(false)
const formRef = ref(null)
const form = reactive({
  id: null,
  type: 'expense',
  amount: null,
  projectName: '',
  category: '',
  consumeDate: '',
  remark: '',
  receiptImages: []
})

const formRules = {
  amount: [{ required: true, message: '请输入金额', trigger: 'blur' }],
  projectName: [{ required: true, message: '请输入项目名称', trigger: 'blur' }],
  category: [{ required: true, message: '请选择消费分类', trigger: 'change' }],
  consumeDate: [{ required: true, message: '请选择日期', trigger: 'change' }]
}

const resetForm = () => {
  form.id = null
  form.type = 'expense'
  form.amount = null
  form.projectName = ''
  form.category = ''
  form.consumeDate = ''
  form.remark = ''
  form.receiptImages = []
  isEdit = false
}

const handleAdd = () => {
  resetForm()
  dialogTitle.value = '记一笔支出'
  dialogVisible.value = true
}

const handleEdit = (row) => {
  resetForm()
  isEdit = true
  form.id = row.id
  form.type = row.type
  form.amount = row.amount
  form.projectName = row.projectName || ''
  form.category = row.category
  form.consumeDate = row.consumeDate
  form.remark = row.remark
  form.receiptImages = row.receiptImages || []
  dialogTitle.value = '编辑记录'
  dialogVisible.value = true
}

const handleSubmit = async () => {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  submitLoading.value = true
  try {
    const payload = {
      type: form.type,
      amount: form.amount,
      projectName: form.projectName,
      category: form.category,
      consumeDate: form.consumeDate,
      remark: form.remark,
      receiptImages: form.receiptImages
    }
    if (isEdit) {
      await updateIncomeExpense(form.id, payload)
      ElMessage.success('更新成功')
    } else {
      await createIncomeExpense(payload)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    getList()
    fetchStats()
    fetchCategories()
  } catch (e) { /* handled by interceptor */ }
  finally { submitLoading.value = false }
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定删除该记录吗？', '提示', { type: 'warning' })
  } catch { return }
  try {
    await deleteIncomeExpense(row.id)
    ElMessage.success('删除成功')
    getList()
    fetchStats()
  } catch (e) { /* handled */ }
}

const handleBatchReimburse = async () => {
  if (selectedRows.value.length === 0) {
    ElMessage.warning('请先选择未被关联的支出记录')
    return
  }
  try {
    await ElMessageBox.confirm(
      `确认将 ${selectedRows.value.length} 笔记录（合计 ¥${selectedTotal.value.toFixed(2)}）发起报销？`,
      '批量报销',
      { type: 'warning' }
    )
  } catch { return }

  try {
    const ids = selectedRows.value.map(r => r.id)
    const res = await batchReimburse(ids)
    ElMessage.success('报销单已生成')
    getList()
    fetchStats()
    router.push('/finance/reimbursement')
  } catch (e) {
    getList()
    fetchStats()
  }
}

onMounted(() => {
  fetchStats()
  fetchCategories()
  getList()
})
</script>

<style scoped>
.income-expense-container {
  padding: 20px;
}

.stats-row {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
}

.stat-card {
  flex: 1;
}

.stat-body {
  text-align: center;
  padding: 8px 0;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  margin-bottom: 4px;
}

.stat-value.pending {
  color: #909399;
}

.stat-value.reimbursing {
  color: #409EFF;
}

.stat-desc {
  font-size: 12px;
  color: #c0c4cc;
}

.search-form {
  margin-bottom: 16px;
}

.search-toggle-bar {
  display: none;
  margin-bottom: 8px;
}

.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 12px;
}

.left-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.batch-info {
  font-size: 14px;
  color: #606266;
  padding: 4px 12px;
  background: #fdf6ec;
  border-radius: 4px;
}

.amount-highlight {
  color: #e6a23c;
  font-size: 16px;
}

.income-text {
  color: #67c23a;
  font-weight: 600;
}

.expense-text {
  color: #f56c6c;
  font-weight: 600;
}

.paid-text {
  color: #909399;
  text-decoration: line-through;
}

.no-receipt {
  color: #c0c4cc;
}

.no-action {
  color: #c0c4cc;
}

.pagination-wrap {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

@media (max-width: 768px) {
  .stats-row {
    flex-direction: column;
    gap: 8px;
  }

  .search-toggle-bar {
    display: block;
  }

  .search-form-inner.search-collapsed {
    display: none;
  }

  .search-form-inner {
    display: flex;
    flex-wrap: wrap;
  }

  .search-item-half {
    width: 50%;
    margin-right: 0 !important;
    padding-right: 6px;
    box-sizing: border-box;
  }

  .search-item-half :deep(.el-form-item__content) {
    width: 100%;
  }

  .search-item-full {
    width: 100%;
    margin-right: 0 !important;
  }

  .search-item-full :deep(.el-form-item__content) {
    width: 100%;
  }

  .table-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .stat-value {
    font-size: 22px;
  }
}
</style>
