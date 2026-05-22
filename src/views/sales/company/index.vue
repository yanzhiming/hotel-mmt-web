<template>
  <div class="app-container">
    <el-card shadow="never" class="search-form">
      <el-form :model="queryParams" inline>
        <el-form-item label="企业名称">
          <el-input v-model="queryParams.name" placeholder="请输入企业名称" clearable @keyup.enter="handleSearch" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch" icon="Search">搜索</el-button>
          <el-button @click="resetQuery" icon="Refresh">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <div class="toolbar">
      <el-button type="primary" icon="Plus" @click="handleAdd" v-permission="'sales:company:add'" v-if="isAdmin">新增企业</el-button>
      <el-button type="success" icon="Download" @click="handleExport">导出 CSV</el-button>
    </div>

    <el-card shadow="never">
      <el-table :data="tableData" v-loading="loading" border stripe>
        <el-table-column prop="name" label="企业名称" min-width="200" show-overflow-tooltip />
        <template v-if="isAdmin">
          <el-table-column prop="legal_representative" label="法人代表" width="130">
            <template #default="{ row }">{{ row.legal_representative || '-' }}</template>
          </el-table-column>
          <el-table-column label="绑定酒店数" width="110" align="center">
            <template #default="{ row }">
              <span class="hotel-count-clickable" @click="handleViewHotels(row)">
                <el-tag size="small" type="success" v-if="row.hotel_count > 0">{{ row.hotel_count }}</el-tag>
                <el-tag size="small" type="info" v-else>0</el-tag>
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="created_by_name" label="创建者" width="110">
            <template #default="{ row }">{{ row.created_by_name || '-' }}</template>
          </el-table-column>
          <el-table-column prop="create_time" label="创建时间" width="165">
            <template #default="{ row }">{{ formatTime(row.create_time) }}</template>
          </el-table-column>
          <el-table-column prop="update_time" label="更新时间" width="165">
            <template #default="{ row }">{{ formatTime(row.update_time) }}</template>
          </el-table-column>
        </template>
        <template v-else>
          <el-table-column prop="hotel_name" label="所属酒店" width="160" show-overflow-tooltip>
            <template #default="{ row }">{{ row.hotel_name || '-' }}</template>
          </el-table-column>
          <el-table-column prop="contact_name" label="联系人" width="110">
            <template #default="{ row }">{{ row.contact_name || '-' }}</template>
          </el-table-column>
          <el-table-column prop="contact_phone" label="联系电话" width="130">
            <template #default="{ row }">{{ row.contact_phone || '-' }}</template>
          </el-table-column>
          <el-table-column prop="register_address" label="注册地址" min-width="220" show-overflow-tooltip />
          <el-table-column label="状态" width="90" align="center">
            <template #default="{ row }">
              <el-tag size="small" :type="statusTagType(row.status)">{{ statusLabel(row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="update_time" label="更新时间" width="165">
            <template #default="{ row }">{{ formatTime(row.update_time) }}</template>
          </el-table-column>
        </template>
        <el-table-column label="操作" width="60" fixed="right">
          <template #default="{ row }">
            <div class="action-buttons">
              <el-button link type="primary" @click="handleEdit(row)" v-permission="'sales:company:edit'">编辑</el-button>
              <el-button link type="danger" @click="handleDelete(row)" v-if="isAdmin" v-permission="'sales:company:delete'">删除</el-button>
              <el-button v-if="isAdmin && row.hotel_count > 0" link type="default" @click="handleViewHotels(row)" v-permission="'sales:company:list'">酒店</el-button>
            </div>
            <div class="mobile-actions">
              <el-dropdown trigger="click" @command="(cmd) => handleAction(cmd, row)">
                <el-button link type="primary" circle>
                  <el-icon><MoreFilled /></el-icon>
                </el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="viewHotels" v-if="isAdmin && row.hotel_count > 0" v-permission="'sales:company:list'" icon="Hotel">酒店</el-dropdown-item>
                    <el-dropdown-item command="edit" v-permission="'sales:company:edit'" icon="Edit">编辑</el-dropdown-item>
                    <el-dropdown-item command="delete" v-if="isAdmin" v-permission="'sales:company:delete'" icon="Delete" divided>删除</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <Pagination v-model:page="queryParams.page" v-model:pageSize="queryParams.pageSize" :total="total" @change="getList" />
    </el-card>

    <!-- 新增/编辑对话框 -->
    <el-dialog class="company-form-dialog" :title="dialogTitle" v-model="dialogVisible" :width="isAdmin ? '560px' : '600px'" align-center destroy-on-close>
      <div class="dialog-form-scroll">
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="100px">
        <template v-if="isAdmin && !form.id">
          <el-form-item label="企业名称" prop="name">
            <el-input v-model="form.name" placeholder="请输入企业名称" />
          </el-form-item>
          <el-form-item label="法人代表" prop="legalRepresentative">
            <el-input v-model="form.legalRepresentative" placeholder="请输入法人代表" />
          </el-form-item>
        </template>
        <template v-else>
          <el-form-item label="企业名称" v-if="isAdmin">
            <el-input v-model="form.name" placeholder="请输入企业名称" />
          </el-form-item>
          <el-form-item label="企业名称" v-else>
            <el-input v-model="form.name" disabled />
          </el-form-item>
          <el-form-item label="法人代表" v-if="isAdmin">
            <el-input v-model="form.legalRepresentative" placeholder="请输入法人代表" />
          </el-form-item>
        </template>

        <el-form-item label="绑定酒店" prop="hotelId" v-if="isAdmin">
          <el-select v-model="form.hotelId" placeholder="请选择酒店" filterable clearable>
            <el-option v-for="h in hotels" :key="h.id" :label="h.hotel_name" :value="h.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="所属酒店" v-else-if="form.hotelName">
          <span class="hotel-name-display">{{ form.hotelName }}</span>
        </el-form-item>

        <el-form-item label="联系人" prop="contactName">
          <el-input v-model="form.contactName" placeholder="请输入联系人姓名" />
        </el-form-item>
        <el-form-item label="联系电话" prop="contactPhone">
          <el-input v-model="form.contactPhone" placeholder="请输入联系方式" />
        </el-form-item>
        <el-form-item label="注册地址" prop="registerAddress">
          <el-input v-model="form.registerAddress" placeholder="请输入注册地址" />
        </el-form-item>
        <el-form-item label="经纬度" prop="lng">
          <div class="coordinate-row">
            <el-input v-model="form.lng" placeholder="经度" disabled class="coordinate-input" />
            <el-input v-model="form.lat" placeholder="纬度" disabled class="coordinate-input" />
          </div>
          <el-button v-if="tiandituToken" size="small" type="primary" @click="openMapSelectModal" style="margin-top: 8px;">
            从地图选择位置
          </el-button>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" placeholder="请输入备注信息" :rows="2" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio value="pending">待跟进</el-radio>
            <el-radio value="signed">已签约</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      </div>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitLoading">
          <el-icon><CircleCheck /></el-icon>
          <span>确定</span>
        </el-button>
      </template>
    </el-dialog>

    <!-- 地图选择位置模态框 -->
    <el-dialog v-model="mapSelectModalVisible" title="从地图选择位置" width="700px" align-center destroy-on-close @close="closeMapSelectModal">
      <MapSelect
        ref="mapSelectRef"
        :key="mapSelectKey"
        :token="tiandituToken"
        tip-text="点击地图选择公司位置"
        :initial-lng="form.lng"
        :initial-lat="form.lat"
        @select="handleMapSelectConfirm"
      />
      <template #footer>
        <el-button @click="closeMapSelectModal">取消</el-button>
        <el-button type="primary" @click="confirmMapSelect" :disabled="!tempMarkerPosition">确认选择</el-button>
      </template>
    </el-dialog>

    <!-- 绑定酒店对话框（管理员） -->
    <el-dialog title="绑定酒店列表" v-model="hotelDialogVisible" width="800px" align-center destroy-on-close>
      <div class="hotel-dialog-header">
        <span class="header-label">企业名称：</span>
        <span class="header-value">{{ currentCompany.name }}</span>
      </div>

      <el-collapse v-model="bindFormExpanded" class="bind-form-collapse">
        <el-collapse-item name="bind">
          <template #title>
            <div class="collapse-title">
              <el-icon><Plus /></el-icon>
              <span>新增绑定酒店</span>
            </div>
          </template>
          <el-form ref="bindFormRef" :model="bindForm" :rules="bindFormRules" inline label-width="80px" size="default"
            class="bind-form-inline">
            <el-form-item label="选择酒店" prop="hotelId">
              <el-select v-model="bindForm.hotelId" placeholder="请选择酒店" filterable style="width: 200px;">
                <el-option v-for="h in availableHotels" :key="h.id" :label="h.hotel_name" :value="h.id" />
              </el-select>
            </el-form-item>
            <el-form-item label="联系人" prop="contactName">
              <el-input v-model="bindForm.contactName" placeholder="联系人姓名" style="width: 130px;" />
            </el-form-item>
            <el-form-item label="联系电话" prop="contactPhone">
              <el-input v-model="bindForm.contactPhone" placeholder="联系方式" style="width: 140px;" />
            </el-form-item>
            <el-form-item label="状态" prop="status">
              <el-radio-group v-model="bindForm.status" size="small">
                <el-radio value="pending">待跟进</el-radio>
                <el-radio value="signed">已签约</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="handleBindHotel" :loading="bindSubmitting">
                绑定
              </el-button>
            </el-form-item>
          </el-form>
        </el-collapse-item>
      </el-collapse>

      <el-table :data="boundHotels" v-loading="hotelLoading" border size="small" empty-text="该企业暂无绑定酒店">
        <el-table-column prop="hotel_code" label="酒店编号" width="120" />
        <el-table-column prop="hotel_name" label="酒店名称" min-width="160" show-overflow-tooltip />
        <el-table-column prop="contact_name" label="联系人" width="110">
          <template #default="{ row }">{{ row.contact_name || '-' }}</template>
        </el-table-column>
        <el-table-column prop="contact_phone" label="联系电话" width="130">
          <template #default="{ row }">{{ row.contact_phone || '-' }}</template>
        </el-table-column>
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag size="small" :type="statusTagType(row.status)">{{ statusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="80" align="center" fixed="right">
          <template #default="{ row }">
            <el-button link type="danger" size="small" @click="handleUnbindHotel(row)">
              <el-icon><RefreshLeft /></el-icon>
              解绑
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, unref } from 'vue'
import Pagination from '@/components/Pagination.vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { CircleCheck, RefreshLeft, Plus, MoreFilled } from '@element-plus/icons-vue'
import { useUserStore } from '@/store/user'
import {
  getCompanyList,
  createCompany,
  updateCompany,
  deleteCompany,
  getCompanyHotels,
  unbindCompanyHotel,
  getCompanyById,
  exportCompanyCsv
} from '@/api/company'
import { getAllHotels } from '@/api/hotel'
import { getSetting } from '@/api/setting'
import MapSelect from '@/components/MapSelect.vue'

const userStore = useUserStore()
const isAdmin = computed(() => userStore.roles.some(r => r.role_key === 'admin' || r.roleKey === 'admin'))

const loading = ref(false)
const submitLoading = ref(false)
const tableData = ref([])
const total = ref(0)
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formRef = ref(null)

const hotelDialogVisible = ref(false)
const hotelLoading = ref(false)
const currentCompany = ref({})
const boundHotels = ref([])

const bindFormExpanded = ref([])
const bindFormRef = ref(null)
const bindSubmitting = ref(false)
const bindForm = reactive({
  hotelId: null,
  contactName: '',
  contactPhone: '',
  status: 'pending'
})
const bindFormRules = {
  hotelId: [{ required: true, message: '请选择酒店', trigger: 'change' }]
}

const availableHotels = computed(() => {
  const boundIds = new Set(boundHotels.value.map(h => h.hotel_id))
  return hotels.value.filter(h => !boundIds.has(h.id))
})

const hotels = ref([])
const tiandituToken = ref('')

const mapSelectModalVisible = ref(false)
const mapSelectKey = ref(0)
const mapSelectRef = ref(null)
const tempMarkerPosition = ref(null)

const queryParams = reactive({ page: 1, pageSize: 10, name: '' })

const form = reactive({
  id: null,
  name: '',
  legalRepresentative: '',
  hotelId: null,
  hotelName: '',
  contactName: '',
  contactPhone: '',
  registerAddress: '',
  lng: '',
  lat: '',
  remark: '',
  status: 'pending'
})

const formRules = {
  name: [
    { required: true, message: '请输入企业名称', trigger: 'blur' },
    { max: 100, message: '企业名称不能超过100个字符', trigger: 'blur' }
  ]
}

const formatTime = (t) => (t ? new Date(t).toLocaleString('zh-CN') : '-')

const statusLabel = (s) => {
  if (s === 'signed' || s === 1) return '已签约'
  if (s === 'pending' || s === 0) return '待跟进'
  if (s === 'failed') return '失败'
  return s || '待跟进'
}

const statusTagType = (s) => {
  if (s === 'signed' || s === 1) return 'success'
  if (s === 'failed') return 'danger'
  return 'warning'
}

const loadTiandituToken = async () => {
  try {
    const res = await getSetting('tianditu_token')
    if (res.data && res.data.setting_value) {
      tiandituToken.value = res.data.setting_value
    }
  } catch (e) {
    console.warn('加载天地图token失败')
  }
}

const loadHotels = async () => {
  try {
    const res = await getAllHotels()
    hotels.value = res.data || []
  } catch (e) {
    hotels.value = []
  }
}

const getList = async () => {
  loading.value = true
  try {
    const res = await getCompanyList(queryParams)
    tableData.value = res.data.list || []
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
  queryParams.name = ''
  queryParams.page = 1
  getList()
}

const handleExport = async () => {
  try {
    const res = await exportCompanyCsv({ name: queryParams.name || undefined })
    const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    const filename = isAdmin.value ? '企业列表.csv' : '我的企业列表.csv'
    link.download = decodeURIComponent(
      res.headers['content-disposition']?.match(/filename="(.+?)"/)?.[1] || filename
    )
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch (e) {
    if (e.response?.status === 404) {
      ElMessage.warning('没有可导出的数据')
    } else {
      ElMessage.error('导出失败')
    }
  }
}

const resetForm = () => {
  form.id = null
  form.name = ''
  form.legalRepresentative = ''
  form.hotelId = null
  form.hotelName = ''
  form.contactName = ''
  form.contactPhone = ''
  form.registerAddress = ''
  form.lng = ''
  form.lat = ''
  form.remark = ''
  form.status = 'pending'
  formRef.value?.clearValidate()
}

const handleAdd = () => {
  resetForm()
  dialogTitle.value = '新增企业'
  dialogVisible.value = true
}

const handleEdit = async (row) => {
  resetForm()
  dialogTitle.value = '编辑企业'
  form.id = row.id
  form.name = row.name || ''

  if (isAdmin.value) {
    form.legalRepresentative = row.legal_representative || ''
  }

  if (!isAdmin.value && row.hotel_id) {
    form.hotelId = row.hotel_id
    form.hotelName = row.hotel_name || ''
    form.contactName = row.contact_name || ''
    form.contactPhone = row.contact_phone || ''
    form.registerAddress = row.register_address || ''
    form.lng = row.lng || ''
    form.lat = row.lat || ''
    form.remark = row.remark || ''
    form.status = row.status || 'pending'
  } else if (isAdmin.value) {
    try {
      const res = await getCompanyById(row.id)
      const detail = res.data
      form.legalRepresentative = detail.legal_representative || ''
      if (detail.hotel_id) {
        form.hotelId = detail.hotel_id
        form.contactName = detail.contact_name || ''
        form.contactPhone = detail.contact_phone || ''
        form.registerAddress = detail.register_address || ''
        form.lng = detail.lng || ''
        form.lat = detail.lat || ''
        form.remark = detail.remark || ''
        form.status = detail.status || 'pending'
      }
    } catch (e) {
      // ignore
    }
  }

  dialogVisible.value = true
}

const handleSubmit = async () => {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  submitLoading.value = true
  try {
    let payload
    if (isAdmin.value) {
      payload = {
        name: form.name.trim(),
        legalRepresentative: form.legalRepresentative.trim(),
        hotelId: form.hotelId,
        contactName: form.contactName.trim(),
        contactPhone: form.contactPhone.trim(),
        registerAddress: form.registerAddress.trim(),
        lng: form.lng || null,
        lat: form.lat || null,
        remark: form.remark.trim(),
        status: form.status
      }
    } else {
      payload = {
        hotelId: form.hotelId,
        contactName: form.contactName.trim(),
        contactPhone: form.contactPhone.trim(),
        registerAddress: form.registerAddress.trim(),
        lng: form.lng || null,
        lat: form.lat || null,
        remark: form.remark.trim(),
        status: form.status
      }
    }

    if (form.id) {
      await updateCompany(form.id, payload)
      ElMessage.success('更新成功')
    } else {
      await createCompany(payload)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    getList()
  } catch (e) {
    /* 错误已由 request 拦截器统一处理 */
  } finally {
    submitLoading.value = false
  }
}

const handleDelete = async (row) => {
  if (row.hotel_count && row.hotel_count > 0) {
    try {
      await ElMessageBox.confirm(
        `该企业当前已绑定 ${row.hotel_count} 家酒店，删除后将同时清除所有绑定关系，确定继续吗？`,
        '危险操作',
        { type: 'warning', confirmButtonText: '确认删除', cancelButtonText: '取消' }
      )
    } catch {
      return
    }
  } else {
    try {
      await ElMessageBox.confirm(`确定删除企业 "${row.name}" 吗？`, '提示', {
        type: 'warning',
        confirmButtonText: '确认删除',
        cancelButtonText: '取消'
      })
    } catch {
      return
    }
  }
  try {
    await deleteCompany(row.id)
    ElMessage.success('删除成功')
    getList()
  } catch (e) {
    /* 错误已由 request 拦截器统一处理 */
  }
}

const handleViewHotels = async (rawRow) => {
  const row = unref(rawRow)
  const companyId = row?.id || row?.company_id
  if (!companyId && companyId !== 0) {
    console.warn('handleViewHotels: row 缺少 id, 可用字段:', Object.keys(row || {}))
    ElMessage.warning('无法获取企业信息')
    return
  }
  currentCompany.value = { ...row, id: companyId }
  hotelDialogVisible.value = true
  bindFormExpanded.value = []
  bindForm.hotelId = null
  bindForm.contactName = ''
  bindForm.contactPhone = ''
  bindForm.status = 'pending'
  hotelLoading.value = true
  boundHotels.value = []
  try {
    const res = await getCompanyHotels(row.id)
    boundHotels.value = res.data || []
  } catch (e) {
    boundHotels.value = []
  } finally {
    hotelLoading.value = false
  }
}

const handleAction = (cmd, row) => {
  switch (cmd) {
    case 'edit':
      handleEdit(row)
      break
    case 'delete':
      handleDelete(row)
      break
    case 'viewHotels':
      handleViewHotels(row)
      break
  }
}

const handleUnbindHotel = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定将企业 "${currentCompany.value.name}" 与酒店 "${row.hotel_name}" 解绑吗？`,
      '提示',
      { type: 'warning', confirmButtonText: '确认解绑', cancelButtonText: '取消' }
    )
  } catch {
    return
  }
  try {
    await unbindCompanyHotel(currentCompany.value.id, row.hotel_id)
    ElMessage.success('解绑成功')
    handleViewHotels(currentCompany)
    getList()
  } catch (e) {
    /* 错误已由 request 拦截器统一处理 */
  }
}

const handleBindHotel = async () => {
  const valid = await bindFormRef.value?.validate().catch(() => false)
  if (!valid) return

  bindSubmitting.value = true
  try {
    await updateCompany(currentCompany.value.id, {
      hotelId: bindForm.hotelId,
      contactName: bindForm.contactName.trim(),
      contactPhone: bindForm.contactPhone.trim(),
      status: bindForm.status
    })
    ElMessage.success('绑定成功')
    bindFormExpanded.value = []
    bindForm.hotelId = null
    bindForm.contactName = ''
    bindForm.contactPhone = ''
    bindForm.status = 'pending'
    handleViewHotels(currentCompany)
    getList()
  } catch (e) {
    /* 错误已由 request 拦截器统一处理 */
  } finally {
    bindSubmitting.value = false
  }
}

const openMapSelectModal = () => {
  mapSelectKey.value++
  tempMarkerPosition.value = null
  mapSelectModalVisible.value = true
}

const closeMapSelectModal = () => {
  mapSelectModalVisible.value = false
  tempMarkerPosition.value = null
}

const handleMapSelectConfirm = ({ lng, lat, address }) => {
  tempMarkerPosition.value = { lng, lat, address }
}

const confirmMapSelect = () => {
  if (!tempMarkerPosition.value) return
  form.lng = tempMarkerPosition.value.lng.toFixed(6)
  form.lat = tempMarkerPosition.value.lat.toFixed(6)
  if (tempMarkerPosition.value.address && !form.registerAddress) {
    form.registerAddress = tempMarkerPosition.value.address
  }
  closeMapSelectModal()
}

onMounted(async () => {
  await Promise.all([loadTiandituToken(), loadHotels()])
  getList()
})
</script>

<style scoped>
.app-container {
  padding: 20px;
}

/* 编辑企业对话框 — Header/Footer 固定，中间自适应滚动 */
.company-form-dialog .dialog-form-scroll {
  max-height: calc(90vh - 140px);
  overflow-y: auto;
  padding-right: 6px;
}

.company-form-dialog .dialog-form-scroll::-webkit-scrollbar {
  width: 6px;
}
.company-form-dialog .dialog-form-scroll::-webkit-scrollbar-thumb {
  background: #c0c4cc;
  border-radius: 3px;
}
.company-form-dialog .dialog-form-scroll::-webkit-scrollbar-track {
  background: transparent;
}

.search-form {
  margin-bottom: 20px;
}

.toolbar {
  margin-bottom: 20px;
}

.hotel-dialog-header {
  margin-bottom: 16px;
  padding: 10px 14px;
  background: #f5f7fa;
  border-radius: 4px;
  font-size: 14px;
}

.hotel-dialog-header .header-label {
  color: #909399;
}

.hotel-dialog-header .header-value {
  color: #303133;
  font-weight: 600;
}

.coordinate-row {
  display: flex;
  gap: 8px;
}

.coordinate-input {
  flex: 1;
}

.hotel-name-display {
  color: #303133;
  font-weight: 500;
}

.bind-form-collapse {
  margin-bottom: 16px;
}

.bind-form-collapse .collapse-title {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #409eff;
  font-weight: 500;
}

.bind-form-inline {
  padding: 12px 0 4px;
}

.bind-form-inline .el-form-item {
  margin-bottom: 10px;
}

.hotel-count-clickable {
  cursor: pointer;
  display: inline-flex;
  align-items: center;
}

.hotel-count-clickable:hover .el-tag {
  opacity: 0.8;
  transform: scale(1.05);
  transition: all 0.2s ease;
}

/* 桌面端显示按钮，移动端显示三点下拉 */
.action-buttons {
  display: flex;
  flex-wrap: nowrap;
  white-space: nowrap;
  gap: 4px;
}

.mobile-actions {
  display: none;
}

@media (max-width: 768px) {
  .action-buttons {
    display: none;
  }
  .mobile-actions {
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
}
</style>
