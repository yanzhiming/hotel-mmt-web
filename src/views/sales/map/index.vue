<template>
  <div class="sales-map-container">
    <div class="map-layout">
      <div class="map-left-panel">
        <!-- 天地图 Token 未配置提示 -->
        <div v-if="!tiandituToken" class="token-warning-overlay">
          <div class="token-warning-content">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="token-warning-icon">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
            <p class="token-warning-text">未配置地图服务，请联系管理员</p>
          </div>
        </div>

        <!-- 地图内容 - 仅当配置了 Token 时显示 -->
        <template v-if="tiandituToken">
          <!-- 酒店选择器 - 悬浮在地图上方 -->
          <div class="hotel-selector-float">
            <span class="hotel-selector-label">选择酒店：</span>
            <el-select v-model="selectedHotelId" filterable placeholder="请选择" size="small" :style="{ width: '160px' }"
              @change="onHotelChange">
              <el-option v-for="h in hotels" :key="h.id" :label="h.hotel_name || h.name || '未知酒店'" :value="h.id" />
            </el-select>
          </div>

          <!-- 操作按钮 - 悬浮在地图右上角 -->
          <div class="action-button-float">
            <el-button type="primary" size="small" @click="openSearchModal">
              <el-icon><Search /></el-icon>
              <span class="btn-text">搜索</span>
            </el-button>
            <el-button type="primary" size="small" @click="openCompanyModal">
              <el-icon><List /></el-icon>
              <span class="btn-text">公司</span>
            </el-button>
            <el-button type="success" size="small" :disabled="!tempMarkerPosition"
              @click="startAddCompany">
              <el-icon><Plus /></el-icon>
              <span class="btn-text">添加</span>
            </el-button>
          </div>

          <tdt-map :center="mapCenter" :zoom="mapZoom"
            @click="handleMapClick" @contextmenu="handleMapRightClick" @init="handleMapInit">
            <!-- 临时标记点 - 用于添加公司时显示 -->
            <tdt-marker v-if="tempMarkerPosition" :position="tempMarkerPosition" :options="tempMarkerOptions" />
            <!-- 酒店标记 -->
            <template v-if="mapLoaded">
              <tdt-marker v-for="hotel in hotels" :key="hotel.id"
                :position="[parseFloat(hotel.longitude), parseFloat(hotel.latitude)]" :options="getMarkerOptions()"
                @click="handleHotelClick(hotel)" />
              <!-- 酒店名称标签 -->
              <tdt-label v-for="hotel in hotels" :key="'label-' + hotel.id"
                :position="[parseFloat(hotel.longitude), parseFloat(hotel.latitude)]" :text="hotel.hotel_name"
                :offset="[0, -30]" />
            </template>
            <!-- 搜索选中的标记点 -->
            <tdt-marker v-if="searchMarker" :position="searchMarker" :options="searchMarkerOptions" />

            <!-- 酒店选中的标记点 -->
            <tdt-marker v-if="selectedHotelMarker" :position="selectedHotelMarker"
              :options="selectedHotelMarkerOptions" />

            <!-- 用户定位标记点 -->
            <tdt-marker v-if="userLocationMarker" :position="userLocationMarker"
              :options="userLocationMarkerOptions" />

            <!-- 3公里直径范围圈（半径1.5公里）- 只在选中酒店时显示 -->
            <tdt-circle v-if="selectedHotelMarker" :center="selectedHotelMarker" :radius="1500" color="#10b981"
              fillColor="#10b981" :opacity="0.8" :fillOpacity="0.1" :weight="2" />

            <!-- 5公里直径范围圈（半径2.5公里）- 只在选中酒店时显示 -->
            <tdt-circle v-if="selectedHotelMarker" :center="selectedHotelMarker" :radius="2500" color="#f59e0b"
              fillColor="#f59e0b" :opacity="0.8" :fillOpacity="0.08" :weight="2" />

            <!-- 3公里距离标注虚线 - 只在选中酒店时显示 -->
            <tdt-polyline v-if="selectedHotelMarker" :path="getDistanceLinePath(1500, selectedHotelMarker)"
              color="#10b981" :opacity="0.8" :weight="2" lineStyle="dashed" />

            <!-- 5公里距离标注虚线 - 只在选中酒店时显示 -->
            <tdt-polyline v-if="selectedHotelMarker" :path="getDistanceLinePath(2500, selectedHotelMarker)"
              color="#f59e0b" :opacity="0.8" :weight="2" lineStyle="dashed" />

            <!-- 10公里直径范围圈（半径5公里）- 只在选中酒店时显示 -->
            <tdt-circle v-if="selectedHotelMarker" :center="selectedHotelMarker" :radius="5000" color="#ef4444"
              fillColor="#ef4444" :opacity="0.8" :fillOpacity="0.06" :weight="2" />

            <!-- 10公里距离标注虚线 - 只在选中酒店时显示 -->
            <tdt-polyline v-if="selectedHotelMarker" :path="getDistanceLinePath(5000, selectedHotelMarker)"
              color="#ef4444" :opacity="0.8" :weight="2" lineStyle="dashed" />

            <!-- 地图控制按钮 - 右下角（缩放 + 定位） -->
            <div class="map-control-float">
              <el-button size="small" circle @click="handleZoomIn" title="放大">
                <el-icon><Plus /></el-icon>
              </el-button>
              <el-button size="small" circle @click="handleZoomOut" title="缩小">
                <el-icon><Minus /></el-icon>
              </el-button>
              <div class="map-control-divider" />
              <el-button type="warning" size="small" circle @click="handleGeolocate" :loading="geolocating"
                title="定位到我的位置">
                <el-icon><Aim /></el-icon>
              </el-button>
            </div>
          </tdt-map>
          <!-- 距离范围图例 -->
          <div class="map-legend">
            <div class="legend-item">
              <span class="legend-line green"></span>
              <span class="legend-text">3公里</span>
            </div>
            <div class="legend-item">
              <span class="legend-line orange"></span>
              <span class="legend-text">5公里</span>
            </div>
            <div class="legend-item">
              <span class="legend-line red"></span>
              <span class="legend-text">10公里</span>
            </div>
          </div>
        </template>
      </div>
    </div>

    <!-- 搜索模态框 -->
    <el-dialog v-model="searchModalVisible" title="地址搜索" :width="searchModalWidth" :top="'10%'" :z-index="100000"
      :draggable="isPc" :class="{ 'search-dialog': true }" @close="closeSearchModal">
      <div class="search-modal-content">
        <MapSearch :map="mapInstance" :selected-lng="selectedLng" :selected-lat="selectedLat"
          :hotel-lng="selectedHotelMarker ? selectedHotelMarker[0].toString() : ''"
          :hotel-lat="selectedHotelMarker ? selectedHotelMarker[1].toString() : ''" :search-keyword="searchKeyword"
          @select="handleSearchSelect" />
      </div>
    </el-dialog>

    <!-- 公司列表模态框 -->
    <el-dialog v-model="companyModalVisible" title="公司列表" :width="companyModalWidth" :top="'10%'" :z-index="100000"
      :draggable="isPc" @close="closeCompanyModal">
      <div class="company-modal-content">
        <div class="company-search-bar">
          <el-input v-model="companySearchKeyword" placeholder="搜索公司名称..." clearable @input="handleCompanySearch"
            @clear="clearCompanySearch" style="width: 300px;">
            <template #prefix>
              <el-icon>
                <Search />
              </el-icon>
            </template>
          </el-input>
          <el-button type="primary" size="small" @click="openAddCompanyModal('pending')"
            style="margin-left: 10px;">新增待签约</el-button>
          <el-button type="success" size="small" @click="openAddCompanyModal('signed')"
            style="margin-left: 10px;">新增已签约</el-button>
        </div>
        <el-tabs v-model="companyTabActive" class="company-tabs">
          <el-tab-pane label="待签约" name="pending">
            <div class="table-scroll-wrapper">
              <el-table ref="pendingTableRef" :data="pendingCompanyList" border :height="companyTableHeight"
                style="width: 100%" :row-class-name="getCompanyRowClass">
                <el-table-column fixed prop="name" label="公司名称" width="150">
                  <template #default="scope">
                    <span :class="{ 'highlight': isHighlighted(scope.row, 'pending') }">{{ scope.row.name }}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="contact_name" label="联系人" width="120" />
                <el-table-column prop="contact_phone" label="联系方式" width="130" />
                <el-table-column prop="register_address" label="注册地址" width="300">
                  <template #default="scope">
                    <span class="searchable-text address-text" @click="searchByText(scope.row.register_address)">{{
                      scope.row.register_address }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="直线距离" width="120">
                  <template #default="scope">
                    {{ getCompanyDistance(scope.row) }}
                  </template>
                </el-table-column>
                <el-table-column fixed="right" label="操作" width="200">
                  <template #default="scope">
                    <div class="action-buttons">
                      <el-button size="small" :icon="MapLocation" @click="selectCompany(scope.row)" title="定位" />
                      <el-button size="small" type="primary" :icon="Edit" @click="editCompany(scope.row, 'pending')"
                        title="编辑" />
                      <el-button size="small" type="success" :icon="CircleCheck" @click="changeStatus(scope.row, 'pending', 'signed')"
                        title="转为已签约" />
                      <el-button size="small" type="danger" :icon="Delete" @click="deleteCompany(scope.row, 'pending')"
                        title="解绑" />
                    </div>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </el-tab-pane>
          <el-tab-pane label="已签约" name="signed">
            <div class="table-scroll-wrapper">
              <el-table ref="signedTableRef" :data="signedCompanyList" border :height="companyTableHeight"
                style="width: 100%" :row-class-name="getCompanyRowClass">
                <el-table-column fixed prop="name" label="公司名称" width="150">
                  <template #default="scope">
                    <span :class="{ 'highlight': isHighlighted(scope.row, 'signed') }">{{ scope.row.name }}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="contact_name" label="联系人" width="120" />
                <el-table-column prop="contact_phone" label="联系方式" width="130" />
                <el-table-column prop="register_address" label="注册地址" width="300">
                  <template #default="scope">
                    <span class="searchable-text address-text" @click="searchByText(scope.row.register_address)">{{
                      scope.row.register_address }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="直线距离" width="120">
                  <template #default="scope">
                    {{ getCompanyDistance(scope.row) }}
                  </template>
                </el-table-column>
                <el-table-column fixed="right" label="操作" width="200">
                  <template #default="scope">
                    <div class="action-buttons">
                      <el-button size="small" :icon="MapLocation" @click="selectCompany(scope.row)" title="定位" />
                      <el-button size="small" type="primary" :icon="Edit" @click="editCompany(scope.row, 'signed')"
                        title="编辑" />
                      <el-button size="small" type="warning" :icon="RefreshLeft" @click="changeStatus(scope.row, 'signed', 'pending')"
                        title="转为待签约" />
                      <el-button size="small" type="danger" :icon="Delete" @click="deleteCompany(scope.row, 'signed')"
                        title="解绑" />
                    </div>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </el-tab-pane>
        </el-tabs>
      </div>
    </el-dialog>

    <!-- 添加/编辑公司模态框 -->
    <el-dialog v-model="addCompanyModalVisible" :title="editingCompany ? '编辑公司' : '添加公司'"
      :width="isPc ? '500px' : '90%'" :z-index="100000" :draggable="isPc" :center="true" @close="closeAddCompanyModal">
      <div class="add-company-form-scroll">
        <el-form ref="companyFormRef" :model="companyForm" :label-position="isPc ? 'left' : 'top'" :label-width="isPc ? '100px' : 'auto'">
          <el-form-item label="绑定酒店" prop="hotelId" required>
            <el-select v-model="companyForm.hotelId" placeholder="请选择酒店">
              <el-option v-for="h in hotels" :key="h.id || h.hotel_name" :label="h.hotel_name || h.name || '未知酒店'" :value="(h.id !== undefined && h.id !== null) ? h.id : h.hotel_name" />
            </el-select>
          </el-form-item>
          <el-form-item label="公司名称" prop="name" required>
            <el-input v-model="companyForm.name" placeholder="请输入公司名称" />
          </el-form-item>
          <el-form-item label="联系人" prop="contactName">
            <el-input v-model="companyForm.contactName" placeholder="请输入联系人姓名" />
          </el-form-item>
          <el-form-item label="联系方式" prop="contactPhone">
            <el-input v-model="companyForm.contactPhone" placeholder="请输入联系方式" />
          </el-form-item>
          <el-form-item label="注册地址" prop="registerAddress">
            <el-input v-model="companyForm.registerAddress" placeholder="请输入注册地址" />
          </el-form-item>
          <el-form-item label="经纬度" prop="lng">
            <div class="coordinate-row">
              <el-input v-model="companyForm.lng" placeholder="经度" disabled class="coordinate-input" />
              <el-input v-model="companyForm.lat" placeholder="纬度" disabled class="coordinate-input" />
            </div>
            <el-button v-if="tiandituToken" size="small" type="primary" @click="openMapSelectModal"
              style="margin-top: 8px;">从地图选择位置</el-button>
          </el-form-item>
          <el-form-item label="备注" prop="remark">
            <el-input v-model="companyForm.remark" type="textarea" placeholder="请输入备注信息" :rows="2" />
          </el-form-item>
          <el-form-item label="状态" prop="status" required>
            <el-radio-group v-model="companyForm.status">
              <el-radio value="pending">待签约</el-radio>
              <el-radio value="signed">已签约</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="closeAddCompanyModal">取消</el-button>
        <el-button type="primary" @click="saveNewCompany">保存</el-button>
      </template>
    </el-dialog>

    <!-- 地图选择位置模态框 -->
    <el-dialog v-model="mapSelectModalVisible" title="从地图选择位置" :width="isPc ? '700px' : '95%'" :z-index="100001"
      :center="true" @close="closeMapSelectModal">
      <MapSelect
        ref="mapSelectRef"
        :key="mapSelectKey"
        :token="tiandituToken"
        :tip-text="'点击地图选择公司位置'"
        :initial-center="mapSelectCenter"
        :initial-lng="companyForm.lng"
        :initial-lat="companyForm.lat"
        @select="handleMapSelectConfirm"
      />
      <template #footer>
        <el-button @click="closeMapSelectModal">取消</el-button>
        <el-button type="primary" @click="confirmMapSelect" :disabled="!tempMarkerPosition">确认选择</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, inject, nextTick } from 'vue'
import { ElMessage, ElMessageBox, ElIcon } from 'element-plus'
import { MapLocation, Edit, Delete, Search, List, Plus, CircleCheck, RefreshLeft, Aim, Minus } from '@element-plus/icons-vue'
import { useUserStore } from '@/store/user'
import { getHotelList } from '@/api/hotel'
import { getSetting } from '@/api/setting'
import { getAllCompanies, createCompany, updateCompany, unbindCompanyHotel } from '@/api/company'
import MapSearch from '@/components/MapSearch.vue'
import MapSelect from '@/components/MapSelect.vue'

const userStore = useUserStore()

// 地图相关
const mapCenter = ref([116.397428, 39.90923])
const mapZoom = ref(14)
const mapLoaded = ref(false)
const tiandituToken = ref('')
const mapInstance = ref(null)
const selectedLng = ref('')
const selectedLat = ref('')
const searchMarker = ref(null)
const searchMarkerOptions = ref({})

// 酒店选中标记
const selectedHotelMarker = ref(null)
const selectedHotelMarkerOptions = ref({})

// 用户定位
const geolocating = ref(false)
const userLocationMarker = ref(null)
const userLocationMarkerOptions = computed(() => {
  if (window.T && window.T.Map && window.T.Size && window.T.Point) {
    try {
      return {
        icon: new window.T.Map.Icon(
          'https://api.tianditu.gov.cn/img/markers/marker_red.png',
          new window.T.Size(25, 34),
          { anchor: new window.T.Point(12, 34) }
        )
      }
    } catch (error) {
      return {}
    }
  }
  return {}
})

// 酒店选择
const selectedHotelId = ref(null)
const selectedHotelName = computed(() => {
  const hotelId = parseInt(selectedHotelId.value)
  if (isNaN(hotelId)) return ''
  const hotel = hotels.value.find(h => h.id === hotelId)
  return hotel ? (hotel.hotel_name || hotel.name || '') : ''
})

// 地图相关
const hotels = ref([])

// 获取侧边栏状态
const drawerVisible = inject('drawerVisible', ref(false))

// 搜索模态框
const searchModalVisible = ref(false)
const searchModalWidth = ref('500px')
const isPc = ref(true)

// 公司列表模态框
const companyModalVisible = ref(false)
const companyModalWidth = ref('600px')
const companyTableHeight = ref('400px')
const companyTabActive = ref('pending')

// 搜索关键词
const searchKeyword = ref('')

// 待签约公司列表
const pendingCompanyList = ref([])

// 已签约公司列表
const signedCompanyList = ref([])

// 公司搜索相关
const companySearchKeyword = ref('')
const highlightedCompanyId = ref(null)
const highlightedCompanyType = ref('')

const handleCompanySearch = () => {
  if (!companySearchKeyword.value.trim()) {
    clearCompanySearch()
    return
  }

  const keyword = companySearchKeyword.value.trim().toLowerCase()

  // 搜索待签约
  const pendingIndex = pendingCompanyList.value.findIndex(c =>
    c.name.toLowerCase().includes(keyword)
  )
  if (pendingIndex !== -1) {
    companyTabActive.value = 'pending'
    highlightedCompanyId.value = pendingCompanyList.value[pendingIndex].id
    highlightedCompanyType.value = 'pending'
    nextTick(() => {
      const table = pendingTableRef.value
      if (table) {
        table.scrollToRow(pendingIndex)
      }
    })
    return
  }

  // 搜索已签约
  const signedIndex = signedCompanyList.value.findIndex(c =>
    c.name.toLowerCase().includes(keyword)
  )
  if (signedIndex !== -1) {
    companyTabActive.value = 'signed'
    highlightedCompanyId.value = signedCompanyList.value[signedIndex].id
    highlightedCompanyType.value = 'signed'
    nextTick(() => {
      const table = signedTableRef.value
      if (table) {
        table.scrollToRow(signedIndex)
      }
    })
    return
  }
}

const clearCompanySearch = () => {
  highlightedCompanyId.value = null
  highlightedCompanyType.value = ''
}

const isHighlighted = (row, type) => {
  return highlightedCompanyId.value === row.id && highlightedCompanyType.value === type
}

const getCompanyRowClass = ({ row }) => {
  if (highlightedCompanyId.value === row.id) {
    return 'highlight-row'
  }
  return ''
}

// 表格ref
const pendingTableRef = ref()
const signedTableRef = ref()

// 添加公司相关
const addCompanyModalVisible = ref(false)
const companyFormRef = ref(null)
const companyForm = ref({
  hotelId: null,
  name: '',
  contactName: '',
  contactPhone: '',
  registerAddress: '',
  lng: '',
  lat: '',
  remark: '',
  status: 'pending'
})
const tPosition = ref(null)
const editingCompany = ref(null)
const editingCompanyType = ref('')
const tempMarkerOptions = ref({})

// 地图选择位置模态框
const mapSelectModalVisible = ref(false)
const tempMarkerPosition = ref(null)
const mapSelectRef = ref(null)
const mapSelectKey = ref(0)
const mapSelectCenter = computed(() => {
  if (companyForm.value.lng && companyForm.value.lat) {
    return [parseFloat(companyForm.value.lng), parseFloat(companyForm.value.lat)]
  } else if (selectedHotelMarker.value && selectedHotelMarker.value.length === 2) {
    return [selectedHotelMarker.value[0], selectedHotelMarker.value[1]]
  }
  return [116.397428, 39.90923]
})

// 检查是否为PC端
const checkIsPc = () => {
  isPc.value = window.innerWidth > 768
}

// 打开搜索模态框
const openSearchModal = () => {
  checkIsPc()
  if (window.innerWidth <= 768) {
    searchModalWidth.value = '90%'
  } else {
    searchModalWidth.value = '500px'
  }
  searchModalVisible.value = true
}

// 关闭搜索模态框
const closeSearchModal = () => {
  searchModalVisible.value = false
}

// 打开公司列表模态框
const openCompanyModal = () => {
  checkIsPc()
  if (window.innerWidth <= 768) {
    companyModalWidth.value = '90%'
    companyTableHeight.value = '300px'
  } else {
    companyModalWidth.value = '900px'
    companyTableHeight.value = '450px'
  }
  companyModalVisible.value = true
}

// 关闭公司列表模态框
const closeCompanyModal = () => {
  companyModalVisible.value = false
  companySearchKeyword.value = ''
  clearCompanySearch()
}

// 处理地图点击 - 选择位置
const handleMapClick = (e) => {
  const lng = e.lnglat.getLng()
  const lat = e.lnglat.getLat()

  companyForm.value.lng = lng.toFixed(6)
  companyForm.value.lat = lat.toFixed(6)

  tempMarkerPosition.value = [lng, lat]

  if (window.T && window.T.Geocoder) {
    try {
      const geocoder = new window.T.Geocoder()
      geocoder.getLocation(new window.T.LngLat(lng, lat), (result) => {
        if (result && result.address) {
          companyForm.value.registerAddress = result.address
        }
      })
    } catch (error) {
      console.warn('地理编码失败:', error)
    }
  }

  ElMessage.success('已选择位置，点击右上角"添加"按钮继续')
}

// 处理地图右键点击 - 取消选点
const handleMapRightClick = (e) => {
  if (tempMarkerPosition.value) {
    tempMarkerPosition.value = null
    companyForm.value.lng = ''
    companyForm.value.lat = ''
    companyForm.value.registerAddress = ''
    ElMessage.info('已取消选点')
  }
}

// 开始添加公司 - 打开对话框
const startAddCompany = () => {
  if (!tempMarkerPosition.value) {
    ElMessage.warning('请先在地图上点击选择位置')
    return
  }
  if (!selectedHotelId.value) {
    ElMessage.warning('请先选择绑定的酒店')
    return
  }
  companyForm.value.hotelId = selectedHotelId.value
  addCompanyModalVisible.value = true
}

// 打开添加公司模态框（从Tab栏新增）
const openAddCompanyModal = (status) => {
  editingCompany.value = null
  editingCompanyType.value = ''
  companyForm.value.status = status
  companyForm.value.hotelId = selectedHotelId.value
  addCompanyModalVisible.value = true
}

// 关闭添加公司模态框
const closeAddCompanyModal = () => {
  addCompanyModalVisible.value = false
  companyForm.value = {
    hotelId: null,
    name: '',
    contactName: '',
    contactPhone: '',
    registerAddress: '',
    lng: '',
    lat: '',
    remark: '',
    status: 'pending'
  }
  if (companyFormRef.value) {
    companyFormRef.value.resetFields()
  }
  editingCompany.value = null
  editingCompanyType.value = ''
  tempMarkerPosition.value = null
}

// 保存新公司
const saveNewCompany = async () => {
  if (!companyForm.value.name) {
    ElMessage.warning('请输入公司名称')
    return
  }
  if (!selectedHotelId.value) {
    ElMessage.warning('请选择绑定的酒店')
    return
  }

  if (!editingCompany.value) {
    const allCompanies = [...pendingCompanyList.value, ...signedCompanyList.value]
    const duplicateCompany = allCompanies.find(c => c.name === companyForm.value.name)
    if (duplicateCompany) {
      ElMessage.warning('该酒店已绑定此公司，请勿重复添加')
      return
    }
  } else {
    const allCompanies = [...pendingCompanyList.value, ...signedCompanyList.value]
    const duplicateCompany = allCompanies.find(c => c.name === companyForm.value.name && c.id !== editingCompany.value?.id)
    if (duplicateCompany) {
      ElMessage.warning('公司名称已存在')
      return
    }
  }

  try {
    if (editingCompany.value) {
      await updateCompany(editingCompany.value.id, {
        hotelId: parseInt(selectedHotelId.value),
        name: companyForm.value.name,
        registerAddress: companyForm.value.registerAddress,
        contactName: companyForm.value.contactName,
        contactPhone: companyForm.value.contactPhone,
        lng: companyForm.value.lng,
        lat: companyForm.value.lat,
        remark: companyForm.value.remark,
        status: companyForm.value.status
      })

      if (editingCompanyType.value !== companyForm.value.status) {
        const oldList = editingCompanyType.value === 'pending' ? pendingCompanyList.value : signedCompanyList.value
        const newList = companyForm.value.status === 'pending' ? pendingCompanyList.value : signedCompanyList.value
        
        const index = oldList.findIndex(c => c.id === editingCompany.value.id)
        if (index > -1) {
          oldList.splice(index, 1)
        }

        editingCompany.value.name = companyForm.value.name
        editingCompany.value.register_address = companyForm.value.registerAddress || '暂无地址'
        editingCompany.value.contact_name = companyForm.value.contactName || '暂无'
        editingCompany.value.contact_phone = companyForm.value.contactPhone || '暂无'
        editingCompany.value.lng = companyForm.value.lng
        editingCompany.value.lat = companyForm.value.lat
        editingCompany.value.remark = companyForm.value.remark
        editingCompany.value.status = companyForm.value.status

        newList.push(editingCompany.value)

        ElMessage.success('公司已移动到' + (companyForm.value.status === 'pending' ? '待签约' : '已签约') + '列表')
      } else {
        editingCompany.value.name = companyForm.value.name
        editingCompany.value.register_address = companyForm.value.registerAddress || '暂无地址'
        editingCompany.value.contact_name = companyForm.value.contactName || '暂无'
        editingCompany.value.contact_phone = companyForm.value.contactPhone || '暂无'
        editingCompany.value.lng = companyForm.value.lng
        editingCompany.value.lat = companyForm.value.lat
        editingCompany.value.remark = companyForm.value.remark
        editingCompany.value.status = companyForm.value.status
        ElMessage.success('修改成功')
      }
    } else {
      const response = await createCompany({
        hotelId: parseInt(selectedHotelId.value),
        name: companyForm.value.name,
        registerAddress: companyForm.value.registerAddress,
        contactName: companyForm.value.contactName,
        contactPhone: companyForm.value.contactPhone,
        lng: companyForm.value.lng,
        lat: companyForm.value.lat,
        remark: companyForm.value.remark,
        status: companyForm.value.status
      })

      const isExistingCompany = response.data?.isExistingCompany

      const newCompany = {
        id: response.data.id,
        name: companyForm.value.name,
        register_address: companyForm.value.registerAddress || '暂无地址',
        contact_name: companyForm.value.contactName || '暂无',
        contact_phone: companyForm.value.contactPhone || '暂无',
        lng: companyForm.value.lng,
        lat: companyForm.value.lat,
        remark: companyForm.value.remark,
        status: companyForm.value.status,
        distance: '0公里'
      }

      if (companyForm.value.status === 'pending') {
        pendingCompanyList.value.push(newCompany)
      } else {
        signedCompanyList.value.push(newCompany)
      }

      if (isExistingCompany) {
        ElMessage.success('该公司已在企业列表池中，已为当前酒店添加绑定')
      } else {
        ElMessage.success('添加成功')
      }
    }
  } catch (error) {
    const msg = error?.response?.data?.message || error?.message || '保存失败'
    ElMessage.error(msg)
  }

  closeAddCompanyModal()
}

// 编辑公司
const editCompany = (company, type) => {
  editingCompany.value = company
  editingCompanyType.value = type

  companyForm.value.hotelId = selectedHotelId.value
  companyForm.value.name = company.name || ''
  companyForm.value.registerAddress = company.register_address || company.address || ''
  companyForm.value.lng = company.lng || ''
  companyForm.value.lat = company.lat || ''
  companyForm.value.contactName = company.contact_name || ''
  companyForm.value.contactPhone = company.contact_phone || ''
  companyForm.value.remark = company.remark || ''
  companyForm.value.status = type

  addCompanyModalVisible.value = true
}

// 切换状态
const changeStatus = (company, fromType, toType) => {
  ElMessageBox.confirm(
    `确定要将 "${company.name}" 从${fromType === 'pending' ? '待签约' : '已签约'}转为${toType === 'pending' ? '待签约' : '已签约'}吗？`,
    '确认切换状态',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      await updateCompany(company.id, {
        hotelId: parseInt(selectedHotelId.value),
        status: toType
      })

      const fromList = fromType === 'pending' ? pendingCompanyList.value : signedCompanyList.value
      const toList = toType === 'pending' ? pendingCompanyList.value : signedCompanyList.value
      
      const index = fromList.findIndex(c => c.id === company.id)
      if (index > -1) {
        fromList.splice(index, 1)
      }

      company.status = toType
      toList.push(company)

      ElMessage.success('状态切换成功')
    } catch (error) {
      ElMessage.error('操作失败')
    }
  }).catch(() => {
    ElMessage.info('已取消操作')
  })
}

// 打开地图选择位置模态框
const openMapSelectModal = () => {
  mapSelectKey.value++
  tempMarkerPosition.value = null
  
  if (companyForm.value.lng && companyForm.value.lat) {
    tempMarkerPosition.value = [parseFloat(companyForm.value.lng), parseFloat(companyForm.value.lat)]
  }

  nextTick(() => {
    mapSelectModalVisible.value = true
  })
}

// 处理地图选择确认
const handleMapSelectConfirm = (data) => {
  tempMarkerPosition.value = [parseFloat(data.lng), parseFloat(data.lat)]
  companyForm.value.registerAddress = data.address
}

// 关闭地图选择模态框
const closeMapSelectModal = () => {
  mapSelectModalVisible.value = false
}

// 确认选择位置
const confirmMapSelect = () => {
  if (tempMarkerPosition.value) {
    companyForm.value.lng = tempMarkerPosition.value[0].toFixed(6)
    companyForm.value.lat = tempMarkerPosition.value[1].toFixed(6)
    ElMessage.success('位置选择成功')
  }
  closeMapSelectModal()
}

// 加载公司列表
const loadCompanies = async () => {
  try {
    const response = await getAllCompanies({ hotelId: selectedHotelId.value ? parseInt(selectedHotelId.value) : null })
    if (response.data) {
      pendingCompanyList.value = response.data.filter(c => c.status === 'pending').map(c => ({
        ...c,
        register_address: c.register_address || '暂无地址',
        contact_name: c.contact_name || '暂无',
        contact_phone: c.contact_phone || '暂无'
      }))
      signedCompanyList.value = response.data.filter(c => c.status === 'signed').map(c => ({
        ...c,
        register_address: c.register_address || '暂无地址',
        contact_name: c.contact_name || '暂无',
        contact_phone: c.contact_phone || '暂无'
      }))
    }
  } catch (error) {
    ElMessage.error('加载公司列表失败')
  }
}

// 删除公司（解绑）
const deleteCompany = (company, type) => {
  ElMessageBox.confirm(
    `确定要解绑 "${company.name}" 与当前酒店的关联吗？`,
    '确认解绑',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      await unbindCompanyHotel(company.id, parseInt(selectedHotelId.value))
      
      const list = type === 'pending' ? pendingCompanyList.value : signedCompanyList.value
      const index = list.findIndex(item => item.id === company.id)
      if (index > -1) {
        list.splice(index, 1)
        ElMessage.success('解绑成功')
      }
    } catch (error) {
      ElMessage.error('解绑失败')
    }
  }).catch(() => {
    ElMessage.info('已取消解绑')
  })
}

// 选择公司进行定位
const selectCompany = (company) => {
  try {
    if (company.lng && company.lat) {
      const lng = parseFloat(company.lng)
      const lat = parseFloat(company.lat)
      
      mapCenter.value = [lng, lat]
      mapZoom.value = 16

      searchMarker.value = [lng, lat]
      
      ElMessage.success('已定位到公司位置')
    } else {
      ElMessage.warning('该公司暂无位置信息')
    }
  } catch (error) {
    ElMessage.error('定位失败')
  }
  
  closeCompanyModal()
}

// 搜索文本
const searchByText = (text) => {
  if (!text) return
  closeCompanyModal()
  searchKeyword.value = text
  openSearchModal()
}

// 获取公司距离
const getCompanyDistance = (company) => {
  if (!company.lng || !company.lat || !selectedHotelMarker.value) {
    return '未知'
  }

  try {
    const companyLng = parseFloat(company.lng)
    const companyLat = parseFloat(company.lat)
    const hotelLng = selectedHotelMarker.value[0]
    const hotelLat = selectedHotelMarker.value[1]

    const R = 6371
    const dLat = (hotelLat - companyLat) * Math.PI / 180
    const dLon = (hotelLng - companyLng) * Math.PI / 180
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(companyLat * Math.PI / 180) * Math.cos(hotelLat * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    const distance = R * c

    if (distance < 1) {
      return (distance * 1000).toFixed(0) + '米'
    } else {
      return distance.toFixed(2) + '公里'
    }
  } catch (error) {
    return '未知'
  }
}

// 处理酒店选择变化
const onHotelChange = () => {
  selectedHotelMarker.value = null
  
  if (selectedHotelId.value) {
    const hotel = hotels.value.find(h => h.id === parseInt(selectedHotelId.value))
    if (hotel && hotel.longitude && hotel.latitude) {
      selectedHotelMarker.value = [parseFloat(hotel.longitude), parseFloat(hotel.latitude)]
      mapCenter.value = selectedHotelMarker.value
    }
  }
  
  loadCompanies()
}

// 地图缩放控制
const handleZoomIn = () => {
  if (mapInstance.value) {
    mapInstance.value.zoomIn()
  }
}

const handleZoomOut = () => {
  if (mapInstance.value) {
    mapInstance.value.zoomOut()
  }
}

// HTML5 Geolocation 定位
const handleGeolocate = () => {
  if (/MicroMessenger/i.test(navigator.userAgent)) {
    ElMessage.warning('微信内置浏览器不支持定位功能，请在系统浏览器中打开使用')
    return
  }

  if (!navigator.geolocation) {
    ElMessage.error('您的浏览器不支持地理定位功能')
    return
  }

  geolocating.value = true

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const lng = position.coords.longitude
      const lat = position.coords.latitude
      const accuracy = position.coords.accuracy

      mapCenter.value = [lng, lat]
      mapZoom.value = 16

      userLocationMarker.value = [lng, lat]

      ElMessage.success(`定位成功 (误差约 ${Math.round(accuracy)}米)`)
      geolocating.value = false
    },
    (error) => {
      geolocating.value = false
      switch (error.code) {
        case error.PERMISSION_DENIED:
          ElMessage.warning('您拒绝了位置权限请求，请在浏览器设置中允许')
          break
        case error.POSITION_UNAVAILABLE:
          ElMessage.error('无法获取您的位置信息，请检查设备定位服务')
          break
        case error.TIMEOUT:
          ElMessage.error('获取位置超时，请重试')
          break
        default:
          ElMessage.error('定位失败: ' + error.message)
      }
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    }
  )
}

// 处理地图初始化
const handleMapInit = (map) => {
  mapInstance.value = map
  mapLoaded.value = true
}

// 处理搜索选择
const handleSearchSelect = (data) => {
  if (data && data.lng && data.lat) {
    selectedLng.value = data.lng
    selectedLat.value = data.lat
    
    mapCenter.value = [parseFloat(data.lng), parseFloat(data.lat)]
    mapZoom.value = 16
    
    searchMarker.value = [parseFloat(data.lng), parseFloat(data.lat)]
    
    ElMessage.success('已定位到搜索位置')
  }
  closeSearchModal()
}

// 获取标记选项
const getMarkerOptions = () => {
  if (window.T && window.T.Map && window.T.Size && window.T.Point) {
    try {
      return {
        icon: new window.T.Map.Icon(
          'https://api.tianditu.gov.cn/img/markers/marker_blue.png',
          new window.T.Size(25, 34),
          { anchor: new window.T.Point(12, 34) }
        )
      }
    } catch (error) {
      return {}
    }
  }
  return {}
}

// 获取距离线路径
const getDistanceLinePath = (radius, center) => {
  const lngOffset = (radius / 111000) / Math.cos(center[1] * Math.PI / 180)
  
  return [
    center,
    [center[0] + lngOffset, center[1]]
  ]
}

// 获取用户信息
const getUserInfo = async () => {
  try {
    // 可以在这里添加用户信息获取逻辑
  } catch (error) {
    console.error('获取用户信息失败:', error)
  }
}

// 获取设置
const getSettings = async () => {
  try {
    const response = await getSetting('tianditu_token')
    tiandituToken.value = response.data?.setting_value || ''
  } catch (error) {
    tiandituToken.value = ''
  }
}

// 获取酒店列表
const getHotels = async () => {
  try {
    const response = await getHotelList()
    // getHotelList 返回的是分页数据 { list: [...], total: N }
    const hotelList = response.data?.list || response.data || []
    // 过滤掉 id 为空的酒店数据
    hotels.value = hotelList.filter(h => h && h.id !== undefined && h.id !== null)
    
    if (hotels.value.length > 0) {
      // 优先选择用户绑定的酒店（通过 default_hotel_id），如果没有则选择第一个
      const userDefaultHotelId = userStore.userInfo?.default_hotel_id
      const boundHotel = hotels.value.find(h => h.id === userDefaultHotelId)
      if (boundHotel) {
        selectedHotelId.value = boundHotel.id
      } else {
        selectedHotelId.value = hotels.value[0].id
      }
      onHotelChange()
    }
  } catch (error) {
    ElMessage.error('获取酒店列表失败')
  }
}

// 页面挂载时
onMounted(() => {
  checkIsPc()
  window.addEventListener('resize', checkIsPc)
  
  getUserInfo()
  getSettings()
  getHotels()
})
</script>

<style scoped>
.sales-map-container {
  width: 100%;
  height: 100%;
  position: relative;
  z-index: 1;
}

.sales-map-container :deep(.tdt-pane) {
  z-index: 1 !important;
}

.sales-map-container :deep(.tdt-control) {
  z-index: 2 !important;
}

.sales-map-container :deep(.tdt-label-layer) {
  z-index: 2 !important;
}

.sales-map-container :deep(.tdt-marker-layer) {
  z-index: 2 !important;
}

.map-layout {
  width: 100%;
  height: 100%;
  display: flex;
}

.map-left-panel {
  flex: 1;
  position: relative;
  height: 100%;
}

.token-warning-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: #f5f5f5;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
}

.token-warning-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.token-warning-icon {
  width: 48px;
  height: 48px;
  color: #999;
}

.token-warning-text {
  font-size: 14px;
  color: #999;
  margin: 0;
}

.hotel-selector-float {
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 3;
  background: rgba(255, 255, 255, 0.95);
  padding: 8px 12px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  display: flex;
  align-items: center;
  gap: 8px;
}

.hotel-selector-label {
  font-size: 12px;
  color: #666;
}

.action-button-float {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 3;
  display: flex;
  flex-direction: row;
  gap: 8px;
  background: rgba(255, 255, 255, 0.95);
  padding: 8px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.action-button-float .el-button {
  margin: 0;
}

.btn-text {
  display: inline;
}

.map-control-float {
  position: absolute;
  bottom: 12px;
  right: 12px;
  z-index: 3;
  display: flex;
  flex-direction: column;
  gap: 4px;
  background: rgba(255, 255, 255, 0.95);
  padding: 4px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.map-control-float .el-button {
  width: 32px;
  height: 32px;
  padding: 0;
  margin: 0 !important;
}

.map-control-divider {
  height: 1px;
  background: #dcdfe6;
  margin: 2px 4px;
}

  .map-legend {
  position: absolute;
  bottom: 10px;
  left: 10px;
  z-index: 1000;
  background: rgba(255, 255, 255, 0.95);
  padding: 8px 12px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  display: flex;
  gap: 16px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.legend-line {
  width: 20px;
  height: 3px;
  border-radius: 2px;
}

.legend-line.green {
  background-color: #10b981;
}

.legend-line.orange {
  background-color: #f59e0b;
}

.legend-line.red {
  background-color: #ef4444;
}

.legend-text {
  font-size: 12px;
  color: #666;
}

.search-dialog :deep(.el-dialog__body) {
  padding: 0;
}

.search-modal-content {
  padding: 10px;
}

.company-modal-content {
  display: flex;
  flex-direction: column;
  height: calc(100% - 60px);
}

.company-search-bar {
  display: flex;
  align-items: center;
  margin-bottom: 15px;
}

.company-tabs {
  flex: 1;
  overflow: hidden;
}

.table-scroll-wrapper {
  height: calc(100% - 40px);
  overflow: auto;
}

.highlight-row {
  background-color: #f0f9ff !important;
}

.searchable-text {
  color: #1890ff;
  cursor: pointer;
}

.searchable-text:hover {
  text-decoration: underline;
}

.address-text {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.action-buttons {
  display: flex;
  gap: 4px;
}

.add-company-form-scroll {
  max-height: 500px;
  overflow-y: auto;
}

.coordinate-row {
  display: flex;
  gap: 8px;
}

.coordinate-input {
  flex: 1;
}

@media (max-width: 768px) {
  .hotel-selector-float {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .hotel-selector-label {
    display: none;
  }
  
  .action-button-float {
    flex-direction: column;
    gap: 8px;
  }
  
  .btn-text {
    display: none;
  }
  
  .map-legend {
    flex-direction: column;
    gap: 8px;
  }
}
</style>