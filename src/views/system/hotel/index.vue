<template>
  <div class="app-container">
    <!-- 搜索 -->
    <el-card shadow="never" class="search-form">
      <el-form :model="queryParams" inline>
        <el-form-item label="酒店编号">
          <el-input v-model="queryParams.hotelCode" placeholder="请输入编号" clearable @keyup.enter="handleSearch" />
        </el-form-item>
        <el-form-item label="酒店名称">
          <el-input v-model="queryParams.hotelName" placeholder="请输入名称" clearable @keyup.enter="handleSearch" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch" icon="Search">搜索</el-button>
          <el-button @click="resetQuery" icon="Refresh">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 工具栏 -->
    <div class="toolbar">
      <el-button type="primary" icon="Plus" @click="handleAdd" v-permission="'system:hotel:add'">新增酒店</el-button>
    </div>

    <!-- 表格 -->
    <el-card shadow="never">
      <el-table :data="tableData" v-loading="loading" border stripe>
        <el-table-column prop="hotel_code" label="酒店编号" width="150" />
        <el-table-column prop="hotel_name" label="酒店名称" min-width="200" />
        <el-table-column prop="address" label="酒店地址" min-width="200">
          <template #default="{ row }">{{ row.address || '-' }}</template>
        </el-table-column>
        <el-table-column label="坐标" width="200">
          <template #default="{ row }">
            <div v-if="row.longitude && row.latitude">
              {{ parseFloat(row.longitude).toFixed(4) }}, {{ parseFloat(row.latitude).toFixed(4) }}
            </div>
            <div v-else>-</div>
          </template>
        </el-table-column>
        <el-table-column prop="opening_date" label="开业时间" width="120">
          <template #default="{ row }">{{ row.opening_date ? row.opening_date.slice(0, 10) : '-' }}</template>
        </el-table-column>
        <el-table-column prop="created_by_name" label="创建者" width="120">
          <template #default="{ row }">{{ row.created_by_name || '-' }}</template>
        </el-table-column>
        <el-table-column label="绑定用户数" width="110" align="center">
          <template #default="{ row }">
            <el-tag size="small">{{ row.user_count || 0 }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="create_time" label="创建时间" width="170">
          <template #default="{ row }">{{ formatTime(row.create_time) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="240" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleEdit(row)" v-permission="'system:hotel:edit'">编辑</el-button>
            <el-button link type="primary" @click="handleBindUsers(row)" v-permission="'system:hotel:bindUser'">绑定用户</el-button>
            <el-button link type="danger" @click="handleDelete(row)" v-permission="'system:hotel:delete'">删除</el-button>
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

    <!-- 新增/编辑对话框 -->
    <el-dialog align-center :title="dialogTitle" v-model="dialogVisible" width="480px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="80px">
        <el-form-item label="酒店编号" prop="hotelCode">
          <el-input v-model="form.hotelCode" :disabled="!!form.id" placeholder="请输入酒店编号" />
        </el-form-item>
        <el-form-item label="酒店名称" prop="hotelName">
          <el-input v-model="form.hotelName" placeholder="请输入酒店名称" />
        </el-form-item>
        <el-form-item label="开业时间" prop="openingDate">
          <el-date-picker v-model="form.openingDate" type="date" value-format="YYYY-MM-DD" placeholder="请选择开业时间" style="width: 100%" />
        </el-form-item>
        <el-form-item label="酒店地址" prop="address">
          <el-input v-model="form.address" placeholder="请输入酒店地址" />
        </el-form-item>
        <el-form-item label="经度" prop="longitude">
          <el-input v-model="form.longitude" placeholder="请输入经度" style="width: 48%" />
          <el-form-item label="纬度" prop="latitude" style="margin-left: 4%; width: 48%">
            <el-input v-model="form.latitude" placeholder="请输入纬度" />
          </el-form-item>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="openMapDialog">
            <el-icon><Position /></el-icon>
            从地图选择位置
          </el-button>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitLoading">确定</el-button>
      </template>
    </el-dialog>

    <!-- 绑定用户对话框 -->
    <el-dialog align-center title="绑定用户" v-model="bindVisible" width="560px" destroy-on-close>
      <div style="margin-bottom: 16px">
        <span style="font-weight: bold">当前酒店：</span>{{ currentHotel.hotel_name }}
      </div>

      <el-form inline>
        <el-form-item label="选择用户">
          <el-select
            v-model="selectedUserIds"
            multiple
            filterable
            placeholder="请选择要绑定的用户"
            style="width: 320px"
          >
            <el-option
              v-for="user in userOptions"
              :key="user.id"
              :label="`${user.nickname || user.username} (${user.username})`"
              :value="user.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleBindSubmit" :loading="bindLoading">保存绑定</el-button>
        </el-form-item>
      </el-form>

      <el-divider content-position="left">已绑定用户</el-divider>

      <el-table :data="boundUsers" border size="small">
        <el-table-column prop="username" label="用户名" width="120" />
        <el-table-column prop="nickname" label="昵称" width="120" />
        <el-table-column prop="phone" label="手机号" width="140" />
        <el-table-column label="操作" width="80" align="center">
          <template #default="{ row }">
            <el-button link type="danger" size="small" @click="handleUnbind(row)">解绑</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>

    <!-- 天地图选择对话框 -->
    <el-dialog align-center title="选择酒店位置" v-model="mapDialogVisible" width="900px" destroy-on-close>
      <div class="map-container">
        <div class="map-left-panel">
          <tdt-map :center="mapCenter" :zoom="mapZoom" :zoomControl="false" @click="handleMapClick" @init="handleMapInit" style="width: 100%; height: 400px;">
            <tdt-marker v-if="mapMarker" :position="mapMarker" :options="markerOptions" />
          </tdt-map>
          <div class="custom-zoom-control">
            <el-button-group>
              <el-button @click="zoomIn" :icon="Plus" size="small" />
              <el-button @click="zoomOut" :icon="Minus" size="small" />
            </el-button-group>
            <span class="zoom-level">缩放: {{ mapZoom }}</span>
          </div>
          <div class="map-info" v-if="mapMarker">
            <p>选中位置：</p>
            <p>经度：{{ mapMarker[0] }}</p>
            <p>纬度：{{ mapMarker[1] }}</p>
            <p>地址：{{ mapAddress }}</p>
          </div>
        </div>
        <div class="map-right-panel">
           <template v-if="tiandituToken">
             <div class="coord-panel">
               <el-input v-model="manualLng" placeholder="经度" style="width: 120px; margin-right: 10px" />
               <el-input v-model="manualLat" placeholder="纬度" style="width: 120px; margin-right: 10px" />
               <el-button type="primary" @click="handleManualCoord" :disabled="!mapInstance" size="small">定位</el-button>
             </div>
             <div class="search-panel">
               <MapSearch :map="mapInstance" :default-address="form.address" :selected-lng="mapMarker ? String(mapMarker[0]) : ''" :selected-lat="mapMarker ? String(mapMarker[1]) : ''" @select="handleSearchSelect" @search-complete="handleSearchComplete" />
             </div>
           </template>
          <template v-else>
            <div class="no-token">
              <el-alert
                title="请先配置天地图 Token"
                type="warning"
                description="请进入系统管理 → 地图设置页面配置天地图 Token"
                show-icon
                :closable="false"
              />
            </div>
          </template>
        </div>
      </div>
      <template #footer>
        <el-button @click="mapDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmMapSelection" :disabled="!mapMarker || !tiandituToken">确定选择</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { getHotelList, createHotel, updateHotel, deleteHotel, getHotelUsers, bindHotelUsers, unbindHotelUser } from '@/api/hotel'
import { getUserList } from '@/api/user'
import { getSetting } from '@/api/setting'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Position, Plus, Minus } from '@element-plus/icons-vue'
import MapSearch from '@/components/MapSearch.vue'

const loading = ref(false)
const submitLoading = ref(false)
const bindLoading = ref(false)
const tableData = ref([])
const total = ref(0)
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formRef = ref(null)
const bindVisible = ref(false)
const currentHotel = ref({})
const boundUsers = ref([])
const userOptions = ref([])
const selectedUserIds = ref([])

// 天地图相关
const mapDialogVisible = ref(false)
const mapCenter = ref([116.397428, 39.90923]) // 默认北京
const mapZoom = ref(12)
const mapMarker = ref(null)
const mapAddress = ref('')
const markerOptions = ref({})
const tiandituToken = ref('')
const manualLng = ref('')
const manualLat = ref('')
const mapInstance = ref(null)

// 获取天地图 token
const loadTiandituToken = async () => {
  try {
    const res = await getSetting('tianditu_token')
    if (res.data && res.data.setting_value) {
      tiandituToken.value = res.data.setting_value
    }
  } catch (error) {
    console.error('获取天地图 token 失败:', error)
  }
}

// 初始化标记选项
const initMarkerOptions = () => {
  if (window.T && window.T.Map && window.T.Size && window.T.Point) {
    markerOptions.value = {
      icon: new window.T.Map.Icon(
        'https://api.tianditu.gov.cn/img/markers/marker_blue.png',
        new window.T.Size(21, 25),
        { anchor: new window.T.Point(10, 25) }
      )
    }
  }
}

const queryParams = reactive({ page: 1, pageSize: 10, hotelCode: '', hotelName: '' })

const form = reactive({ id: null, hotelCode: '', hotelName: '', openingDate: null, address: '', longitude: '', latitude: '' })

const formRules = {
  hotelCode: [{ required: true, message: '请输入酒店编号', trigger: 'blur' }],
  hotelName: [{ required: true, message: '请输入酒店名称', trigger: 'blur' }]
}

const formatTime = (t) => t ? new Date(t).toLocaleString('zh-CN') : ''

const getList = async () => {
  loading.value = true
  try {
    const res = await getHotelList(queryParams)
    tableData.value = res.data.list
    total.value = res.data.total
  } finally {
    loading.value = false
  }
}

const handleSearch = () => { queryParams.page = 1; getList() }

const resetQuery = () => {
  queryParams.hotelCode = ''
  queryParams.hotelName = ''
  queryParams.page = 1
  getList()
}

const resetForm = () => {
  form.id = null
  form.hotelCode = ''
  form.hotelName = ''
  form.openingDate = null
  form.address = ''
  form.longitude = ''
  form.latitude = ''
}

// 打开地图对话框
const openMapDialog = () => {
  // 初始化标记选项
  initMarkerOptions()
  
  // 如果已有坐标，设置地图中心
  if (form.longitude && form.latitude) {
    mapCenter.value = [parseFloat(form.longitude), parseFloat(form.latitude)]
    mapMarker.value = [parseFloat(form.longitude), parseFloat(form.latitude)]
    mapAddress.value = form.address
    manualLng.value = form.longitude
    manualLat.value = form.latitude
    // 有坐标时缩放级别设为18
    mapZoom.value = 18
  } else {
    mapCenter.value = [116.397428, 39.90923] // 默认北京
    mapMarker.value = null
    mapAddress.value = ''
    manualLng.value = ''
    manualLat.value = ''
    // 没有坐标时缩放级别设为12
    mapZoom.value = 12
  }
  mapDialogVisible.value = true
}

// 处理地图点击
const handleMapClick = (e) => {
  const lng = e.lnglat.getLng()
  const lat = e.lnglat.getLat()
  mapMarker.value = [lng, lat]
  // 保持当前缩放级别，不更新mapCenter以避免地图重置缩放
  // 自动填入坐标输入框
  manualLng.value = lng.toFixed(6)
  manualLat.value = lat.toFixed(6)
  
  // 逆地理编码获取地址
  if (window.T && window.T.Geocoder) {
    const geocoder = new window.T.Geocoder()
    geocoder.getLocation(new window.T.LngLat(lng, lat), (result) => {
      if (result && result.address) {
        mapAddress.value = result.address
      }
    })
  }
}



// 处理地图初始化
const handleMapInit = (map) => {
  mapInstance.value = map
  // 获取当前缩放级别并保存
  if (map) {
    mapZoom.value = map.getZoom()
  }
}

// 放大
const zoomIn = () => {
  if (mapInstance.value && mapZoom.value < 18) {
    mapZoom.value = mapInstance.value.getZoom() + 1
  }
}

// 缩小
const zoomOut = () => {
  if (mapInstance.value && mapZoom.value > 3) {
    mapZoom.value = mapInstance.value.getZoom() - 1
  }
}

// 处理搜索结果选择
const handleSearchSelect = (item) => {
  try {
    // 直接使用原始坐标字符串，确保符号不丢失
    const lng = item.lng
    const lat = item.lat
    const lngNum = parseFloat(lng)
    const latNum = parseFloat(lat)
    
    if (isNaN(lngNum) || isNaN(latNum)) {
      ElMessage.warning('坐标格式错误')
      return
    }
    
    // 只更新标记点位置，不重新初始化地图
    mapMarker.value = [lngNum, latNum]
    // 自动填入坐标输入框，使用原始字符串确保符号不丢失
    manualLng.value = lng
    manualLat.value = lat
    // 不设置地址，保持酒店原地址不变
    mapAddress.value = form.address || item.name || item.address || ''
    
    // 定位到选择的位置，使用panTo移动地图，保持当前缩放
    if (mapInstance.value) {
      mapInstance.value.panTo(new window.T.LngLat(lngNum, latNum))
    }
  } catch (error) {
    console.error('搜索结果选择错误:', error)
    ElMessage.error('定位失败，请重试')
  }
}

// 处理搜索完成
const handleSearchComplete = (result) => {
  console.log('搜索完成:', result)
}

// 处理手动输入坐标
const handleManualCoord = () => {
  try {
    const lng = parseFloat(manualLng.value)
    const lat = parseFloat(manualLat.value)
    
    if (isNaN(lng) || isNaN(lat)) {
      ElMessage.warning('请输入有效的坐标')
      return
    }
    
    if (lng < -180 || lng > 180 || lat < -90 || lat > 90) {
      ElMessage.warning('坐标范围无效')
      return
    }
    
    mapCenter.value = [lng, lat]
    mapMarker.value = [lng, lat]
    // 不强制设置缩放级别，保持当前缩放
    
    // 获取详细地址
    if (window.T && window.T.Geocoder && window.T.LngLat) {
      const geocoder = new window.T.Geocoder()
      geocoder.getLocation(new window.T.LngLat(lng, lat), (result) => {
        if (result && result.address) {
          mapAddress.value = result.address
        }
      })
    }
  } catch (error) {
    console.error('手动坐标定位错误:', error)
    ElMessage.error('坐标定位失败，请重试')
  }
}



// 确认地图选择
const confirmMapSelection = () => {
  if (mapMarker.value) {
    form.longitude = mapMarker.value[0].toFixed(6)
    form.latitude = mapMarker.value[1].toFixed(6)
    // 不修改酒店地址，保持原地址不变
    mapDialogVisible.value = false
    ElMessage.success('位置选择成功')
  }
}

const handleAdd = () => {
  resetForm()
  dialogTitle.value = '新增酒店'
  dialogVisible.value = true
}

const handleEdit = (row) => {
  resetForm()
  dialogTitle.value = '编辑酒店'
  form.id = row.id
  form.hotelCode = row.hotel_code
  form.hotelName = row.hotel_name
  form.openingDate = row.opening_date ? row.opening_date.slice(0, 10) : null
  form.address = row.address || ''
  form.longitude = row.longitude ? String(row.longitude) : ''
  form.latitude = row.latitude ? String(row.latitude) : ''
  dialogVisible.value = true
}

const handleSubmit = async () => {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  submitLoading.value = true
  try {
    const hotelData = {
      hotelName: form.hotelName,
      openingDate: form.openingDate,
      address: form.address,
      longitude: form.longitude ? parseFloat(form.longitude) : null,
      latitude: form.latitude ? parseFloat(form.latitude) : null
    }
    if (form.id) {
      await updateHotel(form.id, hotelData)
      ElMessage.success('更新成功')
    } else {
      await createHotel({ ...hotelData, hotelCode: form.hotelCode })
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    getList()
  } finally {
    submitLoading.value = false
  }
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm(`确定删除酒店 "${row.hotel_name}" 吗？`, '提示', { type: 'warning' })
  await deleteHotel(row.id)
  ElMessage.success('删除成功')
  getList()
}

// 绑定用户
const loadUsers = async () => {
  try {
    const res = await getUserList({ page: 1, pageSize: 1000 })
    userOptions.value = res.data.list
  } catch (e) { /* ignore */ }
}

const handleBindUsers = async (row) => {
  currentHotel.value = row
  bindVisible.value = true

  try {
    const res = await getHotelUsers(row.id)
    boundUsers.value = res.data
    selectedUserIds.value = res.data.map(u => u.id)
  } catch (e) {
    boundUsers.value = []
    selectedUserIds.value = []
  }

  if (userOptions.value.length === 0) {
    await loadUsers()
  }
}

const handleBindSubmit = async () => {
  bindLoading.value = true
  try {
    await bindHotelUsers(currentHotel.value.id, selectedUserIds.value)
    ElMessage.success('绑定成功')
    // 刷新已绑定用户列表
    const res = await getHotelUsers(currentHotel.value.id)
    boundUsers.value = res.data
    getList()
  } finally {
    bindLoading.value = false
  }
}

const handleUnbind = async (row) => {
  await ElMessageBox.confirm(`确定解绑用户 "${row.nickname || row.username}" 吗？`, '提示', { type: 'warning' })
  await unbindHotelUser(currentHotel.value.id, row.id)
  ElMessage.success('解绑成功')
  // 刷新
  const res = await getHotelUsers(currentHotel.value.id)
  boundUsers.value = res.data
  selectedUserIds.value = res.data.map(u => u.id)
  getList()
}

onMounted(() => {
  getList()
  loadTiandituToken()
})
</script>

<style scoped>
.app-container {
  padding: 20px;
}

.search-form {
  margin-bottom: 20px;
}

.toolbar {
  margin-bottom: 20px;
}

.pagination-wrap {
  margin-top: 20px;
  text-align: right;
}

.map-container {
  position: relative;
  display: flex;
  gap: 15px;
  max-height: 600px;
  overflow: hidden;
}

.map-left-panel {
  flex: 1;
  min-width: 0;
}

.map-right-panel {
  width: 280px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.search-panel {
  padding: 10px;
  background: #f5f7fa;
  border-radius: 4px;
}

.coord-panel {
  padding: 10px;
  background: #f5f7fa;
  border-radius: 4px;
  display: flex;
  align-items: center;
}

.map-info {
  margin-top: 10px;
  padding: 10px;
  background: #f5f7fa;
  border-radius: 4px;
  font-size: 14px;
}

.map-info p {
  margin: 5px 0;
}

.no-token {
  height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f7fa;
  border-radius: 4px;
}

.custom-zoom-control {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 10px;
  padding: 8px;
  background: #f5f7fa;
  border-radius: 4px;
}

.zoom-level {
  font-size: 12px;
  color: #666;
}

@media (max-width: 768px) {
  .map-container {
    flex-direction: column;
    max-height: none;
  }
  
  .map-right-panel {
    width: 100%;
  }
}
</style>
