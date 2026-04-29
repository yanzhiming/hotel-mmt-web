<template>
  <div class="sales-map-container">
    <div class="map-layout">
      <div class="map-left-panel">
        <!-- 酒店选择器 - 悬浮在地图上方 -->
        <div v-if="tiandituToken" class="hotel-selector-float">
          <span class="hotel-selector-label">选择酒店：</span>
          <el-select v-model="selectedHotelId" filterable placeholder="请选择" size="small" :style="{ width: '160px' }"
            @change="onHotelChange">
            <el-option v-for="h in hotels" :key="h.id" :label="`${h.hotel_name}`" :value="h.id" />
          </el-select>
        </div>

        <!-- 操作按钮 - 悬浮在地图右上角 -->
        <div v-if="tiandituToken" class="action-button-float">
          <el-button type="primary" size="small" icon="Search" @click="openSearchModal" />
          <el-button type="primary" size="small" icon="List" @click="openCompanyModal" />
          <el-button type="success" size="small" icon="Plus" :disabled="!tempMarkerPosition"
            @click="startAddCompany">添加</el-button>
        </div>

        <tdt-map :center="mapCenter" :zoom="mapZoom"
          :controls="[{ name: 'Zoom', position: 'bottomright' }]"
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
          <el-button type="primary" size="small" @click="openAddCompanyModal(companyTabActive)"
            style="margin-left: 10px;">新增</el-button>
        </div>
        <el-tabs v-model="companyTabActive" class="company-tabs">
          <el-tab-pane label="目标客户" name="target">
            <div class="table-scroll-wrapper">
              <el-table ref="targetTableRef" :data="targetCustomerList" border :height="companyTableHeight"
                style="width: 100%" :row-class-name="getCompanyRowClass">
                <el-table-column fixed prop="name" label="公司名称" width="150">
                  <template #default="scope">
                    <span class="searchable-text" :class="{ 'highlight': isHighlighted(scope.row, 'target') }"
                      @click="searchByText(scope.row.name)">{{ scope.row.name }}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="legal_representative" label="法定代表人" width="120" />
                <el-table-column prop="insurance_count" label="参保人数" width="100" />
                <el-table-column prop="phone" label="联系电话" width="130" />
                <el-table-column prop="register_address" label="注册地址" width="300">
                  <template #default="scope">
                    <span class="searchable-text address-text" @click="searchByText(scope.row.register_address)">{{
                      scope.row.register_address }}</span>
                  </template>
                </el-table-column>
                <el-table-column fixed="right" label="操作" width="120">
                  <template #default="scope">
                    <div class="action-buttons">
                      <el-button size="small" type="primary" :icon="Edit" @click="editCompany(scope.row, 'target')"
                        title="编辑" />
                      <el-button size="small" type="danger" :icon="Delete" @click="deleteCompany(scope.row, 'target')"
                        title="删除" />
                    </div>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </el-tab-pane>
          <el-tab-pane label="待签约" name="pending">
            <div class="table-scroll-wrapper">
              <el-table ref="pendingTableRef" :data="pendingCompanyList" border :height="companyTableHeight"
                style="width: 100%" :row-class-name="getCompanyRowClass">
                <el-table-column fixed prop="name" label="公司名称" width="150">
                  <template #default="scope">
                    <span :class="{ 'highlight': isHighlighted(scope.row, 'pending') }">{{ scope.row.name }}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="address" label="地址" width="300" />
                <el-table-column prop="contact_name" label="负责人姓名" width="120" />
                <el-table-column prop="contact_phone" label="联系方式" width="130" />
                <el-table-column prop="remark" label="备注" width="200" />
                <el-table-column label="直线距离" width="120">
                  <template #default="scope">
                    {{ getCompanyDistance(scope.row) }}
                  </template>
                </el-table-column>
                <el-table-column fixed="right" label="操作" width="180">
                  <template #default="scope">
                    <div class="action-buttons">
                      <el-button size="small" :icon="MapLocation" @click="selectCompany(scope.row)" title="定位" />
                      <el-button size="small" type="primary" :icon="Edit" @click="editCompany(scope.row, 'pending')"
                        title="编辑" />
                      <el-button size="small" type="danger" :icon="Delete" @click="deleteCompany(scope.row, 'pending')"
                        title="删除" />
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
                <el-table-column prop="address" label="地址" width="300" />
                <el-table-column prop="contact_name" label="负责人姓名" width="120" />
                <el-table-column prop="contact_phone" label="联系方式" width="130" />
                <el-table-column prop="remark" label="备注" width="200" />
                <el-table-column label="直线距离" width="120">
                  <template #default="scope">
                    {{ getCompanyDistance(scope.row) }}
                  </template>
                </el-table-column>
                <el-table-column fixed="right" label="操作" width="180">
                  <template #default="scope">
                    <div class="action-buttons">
                      <el-button size="small" :icon="MapLocation" @click="selectCompany(scope.row)" title="定位" />
                      <el-button size="small" type="primary" :icon="Edit" @click="editCompany(scope.row, 'signed')"
                        title="编辑" />
                      <el-button size="small" type="danger" :icon="Delete" @click="deleteCompany(scope.row, 'signed')"
                        title="删除" />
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
      :width="isPc ? '400px' : '90%'" :z-index="100000" :draggable="isPc" :center="true" @close="closeAddCompanyModal">
      <div class="add-company-form-scroll">
        <el-form :label-position="isPc ? 'left' : 'top'" :label-width="isPc ? '90px' : 'auto'">
          <el-form-item label="绑定酒店">
            <el-input v-model="selectedHotelName" placeholder="未选择酒店" :disabled="true" />
          </el-form-item>
          <el-form-item label="公司名称">
            <el-input v-model="newCompanyName" placeholder="请输入公司名称" />
          </el-form-item>
          <!-- 目标客户专属字段 -->
          <template v-if="newCompanyStatus === 'target'">
            <el-form-item label="法定代表人">
              <el-input v-model="newCompanyLegalRepresentative" placeholder="请输入法定代表人" />
            </el-form-item>
            <el-form-item label="参保人数">
              <el-input-number v-model="newCompanyInsuranceCount" :min="0" placeholder="请输入参保人数" style="width: 100%" />
            </el-form-item>
            <el-form-item label="联系电话">
              <el-input v-model="newCompanyPhone" placeholder="请输入联系电话" />
            </el-form-item>
            <el-form-item label="注册地址">
              <el-input v-model="newCompanyAddress" placeholder="请输入注册地址" />
            </el-form-item>
            <el-form-item label="经纬度">
              <div class="coordinate-row">
                <el-input v-model="newCompanyLng" placeholder="经度" disabled class="coordinate-input" />
                <el-input v-model="newCompanyLat" placeholder="纬度" disabled class="coordinate-input" />
              </div>
              <el-button v-if="tiandituToken" size="small" type="primary" @click="openMapSelectModal"
                style="margin-top: 8px;">从地图选择位置</el-button>
            </el-form-item>
          </template>
          <!-- 待签约专属字段 -->
          <template v-else-if="newCompanyStatus === 'pending'">
            <el-form-item label="地址">
              <el-input v-model="newCompanyAddress" placeholder="请输入地址" />
            </el-form-item>
            <el-form-item label="经纬度">
              <div class="coordinate-row">
                <el-input v-model="newCompanyLng" placeholder="经度" disabled class="coordinate-input" />
                <el-input v-model="newCompanyLat" placeholder="纬度" disabled class="coordinate-input" />
              </div>
              <el-button v-if="tiandituToken" size="small" type="primary" @click="openMapSelectModal"
                style="margin-top: 8px;">从地图选择位置</el-button>
            </el-form-item>
            <el-form-item label="负责人">
              <el-input v-model="newCompanyContactName" placeholder="请输入负责人姓名" />
            </el-form-item>
            <el-form-item label="联系方式">
              <el-input v-model="newCompanyContactPhone" placeholder="请输入联系方式" />
            </el-form-item>
            <el-form-item label="备注">
              <el-input v-model="newCompanyRemark" type="textarea" placeholder="请输入备注信息" :rows="2" />
            </el-form-item>
          </template>
          <!-- 已签约专属字段 -->
          <template v-else>
            <el-form-item label="地址">
              <el-input v-model="newCompanyAddress" placeholder="请输入地址" />
            </el-form-item>
            <el-form-item label="经纬度">
              <div class="coordinate-row">
                <el-input v-model="newCompanyLng" placeholder="经度" disabled class="coordinate-input" />
                <el-input v-model="newCompanyLat" placeholder="纬度" disabled class="coordinate-input" />
              </div>
              <el-button v-if="tiandituToken" size="small" type="primary" @click="openMapSelectModal"
                style="margin-top: 8px;">从地图选择位置</el-button>
            </el-form-item>
            <el-form-item label="负责人">
              <el-input v-model="newCompanyContactName" placeholder="请输入负责人姓名" />
            </el-form-item>
            <el-form-item label="联系方式">
              <el-input v-model="newCompanyContactPhone" placeholder="请输入联系方式" />
            </el-form-item>
            <el-form-item label="备注">
              <el-input v-model="newCompanyRemark" type="textarea" placeholder="请输入备注信息" :rows="2" />
            </el-form-item>
          </template>
          <!-- 状态选择 -->
          <el-form-item label="状态">
            <el-radio-group v-model="newCompanyStatus">
              <el-radio value="target">目标客户</el-radio>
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
      <div class="map-select-container">
        <div class="map-select-tip">
          <el-icon>
            <MapLocation />
          </el-icon>
          <span>点击地图选择公司位置</span>
        </div>
        <tdt-map class="map-select-map" :center="getMapSelectCenter()" :zoom="17" :zoomControl="false"
          @click="handleMapSelectClick" @init="handleMapSelectInit">
          <tdt-marker v-if="tempMarkerPosition" :position="tempMarkerPosition" :options="mapSelectMarkerOptions" />
        </tdt-map>
        <div v-if="tempMarkerPosition" class="map-select-coords">
          <span>已选择位置：</span>
          <span>经度: {{ tempMarkerPosition[0] }}</span>
          <span>纬度: {{ tempMarkerPosition[1] }}</span>
        </div>
      </div>
      <template #footer>
        <el-button @click="closeMapSelectModal">取消</el-button>
        <el-button type="primary" @click="confirmMapSelect" :disabled="!tempMarkerPosition">确认选择</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, inject } from 'vue'
import { ElMessage, ElIcon } from 'element-plus'
import { MapLocation, Edit, Delete, Search } from '@element-plus/icons-vue'
import { getHotelList } from '@/api/hotel'
import { getSetting } from '@/api/setting'
import { getUserInfo } from '@/api/auth'
import { getAllCompanies, createCompany, updateCompany, deleteCompany as deleteCompanyApi, checkCompanyHotelBinding } from '@/api/company'
import MapSearch from '@/components/MapSearch.vue'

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

// 酒店选择
const selectedHotelId = ref('')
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
const companyTabActive = ref('target')

// 搜索关键词
const searchKeyword = ref('')

// 待签约公司列表
const pendingCompanyList = ref([
  { id: 1, name: '北京科技有限公司', address: '北京市朝阳区科技园区', contact_name: '刘经理', contact_phone: '13900139001', lng: '116.403874', lat: '39.914885', remark: '意向客户，预计下月签约', distance: '1.2公里' },
  { id: 2, name: '上海贸易有限公司', address: '上海市浦东新区陆家嘴', contact_name: '陈总监', contact_phone: '13900139002', lng: '121.506377', lat: '31.230416', remark: '正在洽谈合作细节', distance: '2.5公里' },
  { id: 3, name: '广州电子科技有限公司', address: '广州市天河区珠江新城', contact_name: '周主管', contact_phone: '13900139003', lng: '113.320775', lat: '23.129089', remark: '', distance: '3.8公里' }
])

// 已签约公司列表
const signedCompanyList = ref([
  { id: 4, name: '深圳软件有限公司', address: '深圳市南山区科技园', contact_name: '吴经理', contact_phone: '13900139004', lng: '113.942224', lat: '22.543099', remark: '长期合作伙伴', distance: '4.1公里' },
  { id: 5, name: '杭州网络科技有限公司', address: '杭州市西湖区文三路', contact_name: '郑总监', contact_phone: '13900139005', lng: '120.153576', lat: '30.287459', remark: '年度服务合同', distance: '5.3公里' },
  { id: 6, name: '成都信息技术有限公司', address: '成都市高新区天府大道', contact_name: '王主管', contact_phone: '13900139006', lng: '104.066541', lat: '30.572269', remark: '新签约客户', distance: '6.2公里' }
])

// 目标客户列表
const targetCustomerList = ref([
  { id: 1, name: '北京科技创新有限公司', legal_representative: '张三', insurance_count: 150, phone: '13800138001', register_address: '北京市朝阳区科技园区A座' },
  { id: 2, name: '上海国际贸易有限公司', legal_representative: '李四', insurance_count: 80, phone: '13800138002', register_address: '上海市浦东新区陆家嘴金融中心' },
  { id: 3, name: '广州电子科技有限公司', legal_representative: '王五', insurance_count: 200, phone: '13800138003', register_address: '广州市天河区珠江新城' },
  { id: 4, name: '深圳智能科技有限公司', legal_representative: '赵六', insurance_count: 120, phone: '13800138004', register_address: '深圳市南山区科技园南区' },
  { id: 5, name: '杭州互联网有限公司', legal_representative: '钱七', insurance_count: 95, phone: '13800138005', register_address: '杭州市西湖区文三路创业大厦' }
])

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

  // 搜索目标客户
  const targetIndex = targetCustomerList.value.findIndex(c =>
    c.name.toLowerCase().includes(keyword)
  )
  if (targetIndex !== -1) {
    companyTabActive.value = 'target'
    highlightedCompanyId.value = targetCustomerList.value[targetIndex].id
    highlightedCompanyType.value = 'target'
    nextTick(() => {
      const table = targetTableRef.value
      if (table) {
        table.scrollToRow(targetIndex)
      }
    })
    return
  }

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
const targetTableRef = ref()
const pendingTableRef = ref()
const signedTableRef = ref()

// 添加公司相关
const addCompanyModalVisible = ref(false)
const newCompanyName = ref('')
const newCompanyAddress = ref('')
const newCompanyLng = ref('')
const newCompanyLat = ref('')
const newCompanyStatus = ref('target')
const newCompanyLegalRepresentative = ref('')
const newCompanyInsuranceCount = ref(null)
const newCompanyPhone = ref('')
const newCompanyContactName = ref('')
const newCompanyContactPhone = ref('')
const newCompanyRemark = ref('')
const tPosition = ref(null)
const editingCompany = ref(null)
const editingCompanyType = ref('')
const tempMarkerOptions = ref({})

// 地图选择位置模态框
const mapSelectModalVisible = ref(false)
const tempMarkerPosition = ref(null)
const mapSelectMarkerOptions = ref({})

// 检查是否为PC端
const checkIsPc = () => {
  isPc.value = window.innerWidth > 768
}

// 打开搜索模态框
const openSearchModal = () => {
  checkIsPc()
  // 根据屏幕宽度调整模态框宽度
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
  // 根据屏幕宽度调整模态框宽度和表格高度
  if (window.innerWidth <= 768) {
    companyModalWidth.value = '90%'
    companyTableHeight.value = '300px'
  } else {
    companyModalWidth.value = '800px'
    companyTableHeight.value = '400px'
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

  newCompanyLng.value = lng.toFixed(6)
  newCompanyLat.value = lat.toFixed(6)

  // 设置临时标记位置
  tempMarkerPosition.value = [lng, lat]

  // 逆地理编码获取地址
  if (window.T && window.T.Geocoder) {
    const geocoder = new window.T.Geocoder()
    geocoder.getLocation(new window.T.LngLat(lng, lat), (result) => {
      if (result && result.address) {
        newCompanyAddress.value = result.address
      }
    })
  }

  ElMessage.success('已选择位置，点击右上角"添加"按钮继续')
}

// 处理地图右键点击 - 取消选点
const handleMapRightClick = (e) => {
  if (tempMarkerPosition.value) {
    tempMarkerPosition.value = null
    newCompanyLng.value = ''
    newCompanyLat.value = ''
    newCompanyAddress.value = ''
    ElMessage.info('已取消选点')
  }
}

// 开始添加公司 - 打开对话框
const startAddCompany = () => {
  if (!tempMarkerPosition.value) {
    ElMessage.warning('请先在地图上点击选择位置')
    return
  }
  addCompanyModalVisible.value = true
}

// 打开添加公司模态框（从Tab栏新增）
const openAddCompanyModal = (status) => {
  editingCompany.value = null
  editingCompanyType.value = ''
  newCompanyStatus.value = status
  addCompanyModalVisible.value = true
}

// 关闭添加公司模态框
const closeAddCompanyModal = () => {
  addCompanyModalVisible.value = false
  newCompanyName.value = ''
  newCompanyLegalRepresentative.value = ''
  newCompanyInsuranceCount.value = null
  newCompanyPhone.value = ''
  newCompanyAddress.value = ''
  newCompanyLng.value = ''
  newCompanyLat.value = ''
  newCompanyStatus.value = 'target'
  newCompanyContactName.value = ''
  newCompanyContactPhone.value = ''
  newCompanyRemark.value = ''
  editingCompany.value = null
  editingCompanyType.value = ''

  // 清除临时标记
  tempMarkerPosition.value = null
}

// 保存新公司
const saveNewCompany = async () => {
  // 根据状态验证必填项
  if (!newCompanyName.value) {
    ElMessage.warning('请输入公司名称')
    return
  }
  // 检查是否选择了酒店
  if (!selectedHotelId.value) {
    ElMessage.warning('请先选择绑定的酒店')
    return
  }
  // 待签约：负责人、联系方式必填
  if (newCompanyStatus.value === 'pending') {
    if (!newCompanyContactName.value) {
      ElMessage.warning('待签约公司请填写负责人')
      return
    }
    if (!newCompanyContactPhone.value) {
      ElMessage.warning('待签约公司请填写联系方式')
      return
    }
  }

  // 已签约：公司名称、注册地址、经纬度、负责人、联系方式必填
  if (newCompanyStatus.value === 'signed') {
    if (!newCompanyAddress.value) {
      ElMessage.warning('已签约公司请填写注册地址')
      return
    }
    if (!newCompanyLng.value || !newCompanyLat.value) {
      ElMessage.warning('已签约公司请从地图选择位置')
      return
    }
    if (!newCompanyContactName.value) {
      ElMessage.warning('已签约公司请填写负责人')
      return
    }
    if (!newCompanyContactPhone.value) {
      ElMessage.warning('已签约公司请填写联系方式')
      return
    }
  }

  try {
    if (editingCompany.value) {
      // 编辑模式
      // 检查是否已绑定该酒店
      const hotelId = selectedHotelId.value ? parseInt(selectedHotelId.value) : null
      if (hotelId) {
        const bindingRes = await checkCompanyHotelBinding(editingCompany.value.id, hotelId)
        if (bindingRes.data.exists) {
          ElMessage.info('该公司已绑定到当前酒店，将覆盖原有数据')
        }
      }
      
      await updateCompany(editingCompany.value.id, {
        hotelId: hotelId,
        name: newCompanyName.value,
        address: newCompanyAddress.value,
        registerAddress: newCompanyAddress.value,
        legalRepresentative: newCompanyLegalRepresentative.value,
        insuranceCount: newCompanyInsuranceCount.value,
        phone: newCompanyPhone.value,
        contactName: newCompanyContactName.value,
        contactPhone: newCompanyContactPhone.value,
        lng: newCompanyLng.value,
        lat: newCompanyLat.value,
        remark: newCompanyRemark.value,
        status: newCompanyStatus.value
      })

      // 如果是编辑模式，检查状态是否改变
      if (editingCompanyType.value !== newCompanyStatus.value) {
        // 切换到待签约：负责人、联系方式必填
        if (newCompanyStatus.value === 'pending') {
          if (!newCompanyContactName.value) {
            ElMessage.warning('待签约公司请填写负责人')
            return
          }
          if (!newCompanyContactPhone.value) {
            ElMessage.warning('待签约公司请填写联系方式')
            return
          }
        }

        // 切换到已签约：注册地址、经纬度、负责人、联系方式必填
        if (newCompanyStatus.value === 'signed') {
          if (!newCompanyAddress.value) {
            ElMessage.warning('已签约公司请填写注册地址')
            return
          }
          if (!newCompanyLng.value || !newCompanyLat.value) {
            ElMessage.warning('已签约公司请从地图选择位置')
            return
          }
          if (!newCompanyContactName.value) {
            ElMessage.warning('已签约公司请填写负责人')
            return
          }
          if (!newCompanyContactPhone.value) {
            ElMessage.warning('已签约公司请填写联系方式')
            return
          }
        }

        // 从原列表移除
        if (editingCompanyType.value === 'target') {
          const index = targetCustomerList.value.findIndex(c => c.id === editingCompany.value.id)
          if (index > -1) {
            targetCustomerList.value.splice(index, 1)
          }
        } else if (editingCompanyType.value === 'pending') {
          const index = pendingCompanyList.value.findIndex(c => c.id === editingCompany.value.id)
          if (index > -1) {
            pendingCompanyList.value.splice(index, 1)
          }
        } else if (editingCompanyType.value === 'signed') {
          const index = signedCompanyList.value.findIndex(c => c.id === editingCompany.value.id)
          if (index > -1) {
            signedCompanyList.value.splice(index, 1)
          }
        }

        // 更新公司状态
        editingCompany.value.status = newCompanyStatus.value
        editingCompany.value.name = newCompanyName.value
        editingCompany.value.address = newCompanyAddress.value || '暂无地址'
        editingCompany.value.register_address = newCompanyAddress.value || '暂无地址'
        editingCompany.value.legal_representative = newCompanyLegalRepresentative.value || ''
        editingCompany.value.insurance_count = newCompanyInsuranceCount.value
        editingCompany.value.phone = newCompanyPhone.value || ''
        editingCompany.value.lng = newCompanyLng.value
        editingCompany.value.lat = newCompanyLat.value
        editingCompany.value.contact_name = newCompanyContactName.value || '暂无'
        editingCompany.value.contact_phone = newCompanyContactPhone.value || '暂无'
        editingCompany.value.remark = newCompanyRemark.value

        // 添加到新状态列表
        if (newCompanyStatus.value === 'pending') {
          pendingCompanyList.value.push(editingCompany.value)
        } else if (newCompanyStatus.value === 'signed') {
          signedCompanyList.value.push(editingCompany.value)
        } else {
          targetCustomerList.value.push(editingCompany.value)
        }

        ElMessage.success('公司已移动到' + (newCompanyStatus.value === 'pending' ? '待签约' : newCompanyStatus.value === 'signed' ? '已签约' : '目标客户') + '列表')
      } else {
        // 状态未改变，只更新数据
        editingCompany.value.name = newCompanyName.value
        editingCompany.value.address = newCompanyAddress.value || '暂无地址'
        editingCompany.value.register_address = newCompanyAddress.value || '暂无地址'
        editingCompany.value.legal_representative = newCompanyLegalRepresentative.value || ''
        editingCompany.value.insurance_count = newCompanyInsuranceCount.value
        editingCompany.value.phone = newCompanyPhone.value || ''
        editingCompany.value.lng = newCompanyLng.value
        editingCompany.value.lat = newCompanyLat.value
        editingCompany.value.contact_name = newCompanyContactName.value || '暂无'
        editingCompany.value.contact_phone = newCompanyContactPhone.value || '暂无'
        editingCompany.value.remark = newCompanyRemark.value
        ElMessage.success('修改成功')
      }
    } else {
      // 新增模式
      const response = await createCompany({
        hotelId: selectedHotelId.value ? parseInt(selectedHotelId.value) : null,
        name: newCompanyName.value,
        address: newCompanyAddress.value,
        registerAddress: newCompanyAddress.value,
        legalRepresentative: newCompanyLegalRepresentative.value,
        insuranceCount: newCompanyInsuranceCount.value,
        phone: newCompanyPhone.value,
        contactName: newCompanyContactName.value,
        contactPhone: newCompanyContactPhone.value,
        lng: newCompanyLng.value,
        lat: newCompanyLat.value,
        remark: newCompanyRemark.value,
        status: newCompanyStatus.value
      })

      const newCompany = {
        id: response.data.id,
        name: newCompanyName.value,
        address: newCompanyAddress.value || '暂无地址',
        register_address: newCompanyAddress.value || '暂无地址',
        legal_representative: newCompanyLegalRepresentative.value || '',
        insurance_count: newCompanyInsuranceCount.value,
        phone: newCompanyPhone.value || '',
        lng: newCompanyLng.value,
        lat: newCompanyLat.value,
        contact_name: newCompanyContactName.value || '暂无',
        contact_phone: newCompanyContactPhone.value || '暂无',
        remark: newCompanyRemark.value,
        status: newCompanyStatus.value,
        distance: '0公里'
      }

      if (newCompanyStatus.value === 'pending') {
        pendingCompanyList.value.push(newCompany)
      } else if (newCompanyStatus.value === 'signed') {
        signedCompanyList.value.push(newCompany)
      } else {
        targetCustomerList.value.push(newCompany)
      }

      ElMessage.success('添加成功')
    }
  } catch (error) {
    ElMessage.error('保存失败')
  }

  closeAddCompanyModal()
}

// 编辑公司
const editCompany = (company, type) => {
  editingCompany.value = company
  editingCompanyType.value = type

  newCompanyName.value = company.name || ''
  newCompanyLegalRepresentative.value = company.legal_representative || ''
  newCompanyInsuranceCount.value = company.insurance_count || null
  newCompanyPhone.value = company.phone || ''
  newCompanyAddress.value = company.address || company.register_address || ''
  newCompanyLng.value = company.lng || ''
  newCompanyLat.value = company.lat || ''
  newCompanyContactName.value = company.contact_name || ''
  newCompanyContactPhone.value = company.contact_phone || company.phone || ''
  newCompanyRemark.value = company.remark || ''

  // 设置当前状态
  newCompanyStatus.value = type

  addCompanyModalVisible.value = true
}

// 获取地图选择模态框的中心点
const getMapSelectCenter = () => {
  // 优先级：
  // 1. 如果表单已有经纬度，使用表单的经纬度
  // 2. 如果已选择酒店，使用酒店的经纬度
  // 3. 默认使用北京的坐标
  if (newCompanyLng.value && newCompanyLat.value) {
    return [parseFloat(newCompanyLng.value), parseFloat(newCompanyLat.value)]
  } else if (selectedHotelMarker.value && selectedHotelMarker.value.length === 2) {
    return [selectedHotelMarker.value[0], selectedHotelMarker.value[1]]
  } else {
    return [116.397428, 39.90923]
  }
}

// 打开地图选择位置模态框
const openMapSelectModal = () => {
  // 初始化标记选项
  if (window.T && window.T.Map && window.T.Size && window.T.Point) {
    mapSelectMarkerOptions.value = {
      icon: new window.T.Map.Icon(
        'https://api.tianditu.gov.cn/img/markers/marker_red.png',
        new window.T.Size(21, 25),
        { anchor: new window.T.Point(10, 25) }
      )
    }
  }

  // 设置初始标记位置：
  // 1. 如果表单已有经纬度，使用表单的经纬度
  // 2. 否则使用选中酒店的经纬度
  if (newCompanyLng.value && newCompanyLat.value) {
    tempMarkerPosition.value = [parseFloat(newCompanyLng.value), parseFloat(newCompanyLat.value)]
  } else if (selectedHotelMarker.value) {
    tempMarkerPosition.value = [selectedHotelMarker.value[0], selectedHotelMarker.value[1]]
  }

  mapSelectModalVisible.value = true
}

// 处理地图选择点击
const handleMapSelectClick = (e) => {
  if (e && e.lnglat) {
    const lng = e.lnglat.getLng()
    const lat = e.lnglat.getLat()

    // 设置临时标记位置
    tempMarkerPosition.value = [lng, lat]

    // 逆地理编码获取地址
    if (window.T && window.T.Geocoder) {
      const geocoder = new window.T.Geocoder()
      geocoder.getLocation(new window.T.LngLat(lng, lat), (result) => {
        if (result && result.address) {
          newCompanyAddress.value = result.address
        }
      })
    }
  }
}

// 地图选择初始化
const handleMapSelectInit = () => {
  // 地图初始化完成后的回调
}

// 关闭地图选择模态框
const closeMapSelectModal = () => {
  mapSelectModalVisible.value = false
}

// 确认选择位置
const confirmMapSelect = () => {
  if (tempMarkerPosition.value) {
    newCompanyLng.value = tempMarkerPosition.value[0].toFixed(6)
    newCompanyLat.value = tempMarkerPosition.value[1].toFixed(6)
    ElMessage.success('位置选择成功')
  }
  closeMapSelectModal()
}

// 加载公司列表
const loadCompanies = async () => {
  try {
    const response = await getAllCompanies()
    if (response.data) {
      targetCustomerList.value = response.data.filter(c => c.status === 'target')
      pendingCompanyList.value = response.data.filter(c => c.status === 'pending')
      signedCompanyList.value = response.data.filter(c => c.status === 'signed')
    }
  } catch (error) {
    ElMessage.error('加载公司列表失败')
  }
}

// 删除公司
const deleteCompany = (company, type) => {
  ElMessage.confirm(
    `确定要删除 "${company.name}" 吗？`,
    '确认删除',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      await deleteCompanyApi(company.id)
      let list = []
      if (type === 'target') {
        list = targetCustomerList.value
      } else if (type === 'pending') {
        list = pendingCompanyList.value
      } else if (type === 'signed') {
        list = signedCompanyList.value
      }

      const index = list.findIndex(item => item.id === company.id)
      if (index > -1) {
        list.splice(index, 1)
        ElMessage.success('删除成功')
      }
    } catch (error) {
      ElMessage.error('删除失败')
    }
  }).catch(() => {
    ElMessage.info('已取消删除')
  })
}

// 选择公司进行定位
const selectCompany = (company) => {
  try {
    const lngNum = parseFloat(company.lng)
    const latNum = parseFloat(company.lat)

    if (isNaN(lngNum) || isNaN(latNum)) {
      ElMessage.warning('坐标格式错误')
      return
    }

    if (mapInstance.value) {
      const targetPoint = new window.T.LngLat(lngNum, latNum)
      mapInstance.value.panTo(targetPoint)
      mapInstance.value.setZoom(14)
    }

    searchMarker.value = [lngNum, latNum]
    selectedLng.value = company.lng
    selectedLat.value = company.lat

    closeCompanyModal()
    ElMessage.success(`已定位到：${company.name}`)
  } catch (error) {
    console.error('公司定位错误:', error)
    ElMessage.error('定位失败，请重试')
  }
}

// 搜索文本 - 点击公司名称或地址时触发
const searchByText = (text) => {
  searchKeyword.value = text
  closeCompanyModal()
  openSearchModal()
}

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

// 检查地图是否加载完成
const checkMapLoaded = () => {
  mapLoaded.value = !!window.T
}

// 隐藏天地图版权信息
const hideTiandituCopyright = () => {
  setTimeout(() => {
    const copyrightElements = document.querySelectorAll('.tdt-control-copyright, .tdt-control-copyright.tdt-control')
    copyrightElements.forEach(el => {
      el.style.display = 'none'
    })
  }, 500)
}

// 添加比例尺控件
const addScaleControl = () => {
  if (window.T && window.T.Control && window.T.Control.Scale) {
    const scaleControl = new window.T.Control.Scale()
    mapInstance.value.addControl(scaleControl)
  }
}

// 处理地图初始化
const handleMapInit = (map) => {
  mapInstance.value = map
  if (map) {
    mapZoom.value = map.getZoom()
    initSearchMarkerOptions()
    hideTiandituCopyright()
    addScaleControl()
    
    // 添加缩放事件监听
    map.addEventListener('zoomend', () => {
      const currentZoom = map.getZoom()
      console.log('当前地图缩放级别:', currentZoom)
    })
  }
}

// 初始化搜索标记选项
const initSearchMarkerOptions = () => {
  if (window.T && window.T.Map && window.T.Size && window.T.Point) {
    searchMarkerOptions.value = {
      icon: new window.T.Map.Icon(
        'https://api.tianditu.gov.cn/img/markers/marker_blue.png',
        new window.T.Size(21, 25),
        { anchor: new window.T.Point(10, 25) }
      )
    }
    // 初始化酒店选中标记选项（使用紫色图标区分）
    selectedHotelMarkerOptions.value = {
      icon: new window.T.Map.Icon(
        'https://api.tianditu.gov.cn/img/markers/marker_purple.png',
        new window.T.Size(21, 25),
        { anchor: new window.T.Point(10, 25) }
      )
    }
    // 初始化临时标记选项（使用绿色图标）
    tempMarkerOptions.value = {
      icon: new window.T.Map.Icon(
        'https://api.tianditu.gov.cn/img/markers/marker_green.png',
        new window.T.Size(21, 25),
        { anchor: new window.T.Point(10, 25) }
      )
    }
  }
}

// 生成标记选项
const getMarkerOptions = () => {
  if (window.T && window.T.Map && window.T.Size && window.T.Point) {
    return {
      icon: new window.T.Map.Icon(
        'https://api.tianditu.gov.cn/img/markers/marker_red.png',
        new window.T.Size(21, 25),
        { anchor: new window.T.Point(10, 25) }
      )
    }
  }
  return {}
}

// 获取酒店列表
const loadHotels = async () => {
  try {
    const res = await getHotelList({ page: 1, pageSize: 100 })
    hotels.value = res.data.list.filter(h => h.longitude && h.latitude)
  } catch (error) {
    ElMessage.error('获取酒店列表失败')
  }
}

// 处理搜索选择
const handleSearchSelect = (item) => {
  try {
    const lngNum = parseFloat(item.lng)
    const latNum = parseFloat(item.lat)

    if (isNaN(lngNum) || isNaN(latNum)) {
      ElMessage.warning('坐标格式错误')
      return
    }

    selectedLng.value = item.lng
    selectedLat.value = item.lat
    searchMarker.value = [lngNum, latNum]

    if (mapInstance.value) {
      mapInstance.value.panTo(new window.T.LngLat(lngNum, latNum))
    }
  } catch (error) {
    console.error('搜索选择错误:', error)
    ElMessage.error('定位失败，请重试')
  }
}

// 处理酒店选择变化
const onHotelChange = (hotelId) => {
  if (!hotelId) {
    selectedHotelMarker.value = null
    return
  }

  const hotel = hotels.value.find(h => h.id === hotelId)
  if (hotel && hotel.longitude && hotel.latitude) {
    const lng = parseFloat(hotel.longitude)
    const lat = parseFloat(hotel.latitude)

    if (!isNaN(lng) && !isNaN(lat)) {
      mapCenter.value = [lng, lat]
      // 设置酒店选中标记（用于显示范围圈）
      selectedHotelMarker.value = [lng, lat]

      if (mapInstance.value) {
        mapInstance.value.panTo(new window.T.LngLat(lng, lat))
        mapInstance.value.setZoom(14)
      }

      ElMessage.success(`已定位到酒店：${hotel.hotel_name}`)
    }
  }
}

// 生成距离标注线的路径
const getDistanceLinePath = (radius, markerCenter) => {
  if (!markerCenter || !window.T) return []

  const lng = markerCenter[0]
  const lat = markerCenter[1]

  // 使用天地图API进行精确的坐标转换
  const center = new window.T.LngLat(lng, lat)

  // 创建一个沿经度方向偏移的点，然后计算实际需要的偏移量
  // 使用投影转换来精确计算
  const projection = window.T.Projection && window.T.Projection.convertLngLatToPixel
    ? window.T.Projection
    : null

  if (projection && projection.convertLngLatToPixel && projection.convertPixelToLngLat) {
    // 使用投影计算精确的偏移
    const centerPixel = projection.convertLngLatToPixel(center)
    const endPixel = new window.T.Point(centerPixel.x + radius, centerPixel.y)
    const endLngLat = projection.convertPixelToLngLat(endPixel)
    return [
      [lng, lat],
      [endLngLat.lng, endLngLat.lat]
    ]
  } else {
    // 备用方法：使用近似值，但更精确地考虑地球曲率
    // 地球半径约为6371公里
    const earthRadius = 6371000 // 米
    // 将角度转换为弧度
    const latRad = (lat * Math.PI) / 180
    // 计算该纬度上1度经度对应的距离（米）
    const meterPerDegreeLng = Math.cos(latRad) * 2 * Math.PI * earthRadius / 360
    // 计算需要的经度偏移
    const lngOffset = radius / meterPerDegreeLng
    return [
      [lng, lat],
      [lng + lngOffset, lat]
    ]
  }
}

// 处理酒店点击
const handleHotelClick = (hotel) => {
  selectedHotelId.value = hotel.id
  ElMessage.info(`点击了酒店：${hotel.hotel_name}`)
}

// 获取用户信息并自动选择默认酒店
const loadUserInfo = async () => {
  try {
    const res = await getUserInfo()
    if (res.data && res.data.default_hotel_id) {
      // 如果有默认酒店，选择默认酒店
      selectedHotelId.value = res.data.default_hotel_id
      onHotelChange(res.data.default_hotel_id)
    } else {
      // 如果没有默认酒店，选择第一个有坐标的酒店
      const firstHotelWithCoord = hotels.value.find(h => h.longitude && h.latitude)
      if (firstHotelWithCoord) {
        selectedHotelId.value = firstHotelWithCoord.id
        onHotelChange(firstHotelWithCoord.id)
      }
    }
  } catch (error) {
    console.error('获取用户信息失败:', error)
    // 如果获取用户信息失败，也尝试选择第一个有坐标的酒店
    const firstHotelWithCoord = hotels.value.find(h => h.longitude && h.latitude)
    if (firstHotelWithCoord) {
      selectedHotelId.value = firstHotelWithCoord.id
      onHotelChange(firstHotelWithCoord.id)
    }
  }
}

// 计算两点之间的直线距离（使用Haversine公式）
const calculateDistance = (lng1, lat1, lng2, lat2) => {
  const R = 6371; // 地球半径（公里）
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return distance.toFixed(1);
}

// 获取公司到当前选中酒店的直线距离
const getCompanyDistance = (company) => {
  if (!selectedHotelMarker.value) {
    return '暂无';
  }
  const hotelLng = parseFloat(selectedHotelMarker.value[0]);
  const hotelLat = parseFloat(selectedHotelMarker.value[1]);
  const companyLng = parseFloat(company.lng);
  const companyLat = parseFloat(company.lat);

  if (isNaN(hotelLng) || isNaN(hotelLat) || isNaN(companyLng) || isNaN(companyLat)) {
    return '暂无';
  }

  const distance = calculateDistance(hotelLng, hotelLat, companyLng, companyLat);
  return `${distance}公里`;
}

// 页面挂载时加载数据
onMounted(async () => {
  loadTiandituToken()
  checkMapLoaded()
  checkIsPc()
  await loadHotels()
  // 加载用户信息，自动选择默认酒店
  loadUserInfo()
  // 加载公司列表
  loadCompanies()
})
</script>

<style scoped>
.sales-map-container {
  width: 100%;
  height: 100%;
  display: flex;
  padding: 10px;
  box-sizing: border-box;
  background: #f0f2f5;
}

.map-layout {
  display: flex;
  gap: 15px;
  width: 100%;
  height: 100%;
}

.map-left-panel {
  flex: 1;
  min-width: 0;
  position: relative;
  background: #fff;
  border-radius: 4px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.map-left-panel> :deep(.tdt-map) {
  width: 100%;
  height: 100%;
}

.map-left-panel> :deep(.tdt-map-container) {
  width: 100%;
  height: 100%;
}

.map-legend {
  position: absolute;
  bottom: 0.5rem;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  justify-content: center;
  gap: 1.25rem;
  padding: 0.5rem 1rem;
  background: rgba(255, 255, 255, 0.85);
  border-radius: 0.25rem;
  box-shadow: 0 0.125rem 0.5rem rgba(0, 0, 0, 0.15);
  z-index: 9999;
  pointer-events: none;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.legend-line {
  width: 2.5rem;
  height: 3px;
  border-radius: 2px;
}

.legend-line.green {
  background: repeating-linear-gradient(to right, #10b981 0, #10b981 6px, transparent 6px, transparent 10px);
}

.legend-line.orange {
  background: repeating-linear-gradient(to right, #f59e0b 0, #f59e0b 6px, transparent 6px, transparent 10px);
}

.legend-line.red {
  background: repeating-linear-gradient(to right, #ef4444 0, #ef4444 6px, transparent 6px, transparent 10px);
}

.legend-text {
  font-size: 12px;
  color: #666;
}

.action-button-float {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  z-index: 10001;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 0.25rem;
  padding: 0.375rem 0.5rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.15);
  display: flex;
  gap: 0.5rem;
}

@media (max-width: 768px) {
  .action-button-float {
    top: 4rem;
    gap: 4px;
  }
}

.hotel-selector-float {
  position: absolute;
  top: 0.5rem;
  left: 0.5rem;
  z-index: 10000;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 0.25rem;
  padding: 0.375rem 0.5rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.15);
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.hotel-selector-label {
  font-size: 12px;
  color: #666;
  font-weight: 500;
}

.search-modal-content {
  height: 500px;
  display: flex;
  flex-direction: column;
}

.search-modal-content :deep(.el-dialog) {
  z-index: 100000 !important;
}

.search-modal-content :deep(.el-dialog__wrapper) {
  z-index: 100000 !important;
}

:deep(.el-dialog.search-dialog) {
  position: fixed !important;
  right: 20px !important;
  left: auto !important;
  top: 10% !important;
}

@media screen and (max-width: 768px) {
  :deep(.el-dialog.search-dialog) {
    position: fixed !important;
    right: 5% !important;
    left: 5% !important;
    top: 10% !important;
  }
}

.search-modal-content :deep(.map-search) {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.search-modal-content :deep(.result-container) {
  flex: 1;
  overflow-y: auto;
}

.company-modal-content :deep(.searchable-text) {
  color: #409eff;
  cursor: pointer;
  text-decoration: underline;
}

.company-modal-content :deep(.searchable-text:hover) {
  color: #66b1ff;
}

.company-search-bar {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-bottom: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid #eee;
}

.company-modal-content :deep(.highlight-row) {
  background-color: #fff3e0 !important;
}

.company-modal-content :deep(.highlight) {
  color: #ff6600;
  font-weight: bold;
}

.company-modal-content {
  overflow: hidden;
}

.company-modal-content :deep(.table-scroll-wrapper) {
  width: 100%;
  max-width: 100%;
  overflow: hidden;
  max-height: 400px;
}

.company-modal-content :deep(.table-scroll-wrapper) .el-table {
  width: 100%;
  margin-bottom: 0;
}

.company-modal-content :deep(.el-table td),
.company-modal-content :deep(.el-table th) {
  white-space: nowrap;
}

.company-modal-content :deep(.el-table .name-column) {
  width: auto !important;
  min-width: 150px;
}

.company-modal-content :deep(.el-table .address-column) {
  width: 200px !important;
  max-width: 200px;
}

.company-modal-content :deep(.el-table .address-column > .cell) {
  white-space: normal;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  line-height: 1.5;
  max-height: 3em;
}

.company-modal-content :deep(.el-table .remark-column) {
  min-width: 120px;
}

.company-modal-content :deep(.el-table .remark-column > .cell) {
  white-space: normal;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  line-height: 1.5;
  max-height: 3em;
}

.company-modal-content :deep(.address-text) {
  color: #409eff;
  cursor: pointer;
  text-decoration: underline;
}

.company-modal-content :deep(.address-text:hover) {
  color: #66b1ff;
}

.add-company-form-scroll {
  max-height: 50vh;
  overflow-y: auto;
}

.coordinate-row {
  display: flex;
  gap: 10px;
  width: 100%;
}

.coordinate-input {
  flex: 1;
}

.add-company-form {
  padding: 10px 0;
}

.action-buttons {
  display: flex;
  gap: 4px;
  justify-content: center;
  align-items: center;
  width: 100%;
}

.action-buttons :deep(.el-button) {
  flex-shrink: 0;
}

@media (max-width: 768px) {
  .add-company-form-scroll {
    max-height: 50vh;
    overflow-y: auto;
  }

  .el-button+.el-button {
    margin-left: 4px;
  }
}

.hotel-info {
  padding: 10px;
  background: white;
  border-radius: 4px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
  min-width: 200px;
}

.hotel-info h4 {
  margin: 0 0 5px 0;
  font-size: 14px;
  font-weight: bold;
}

.hotel-info p {
  margin: 0 0 5px 0;
  font-size: 12px;
  color: #666;
}

@media (max-width: 768px) {
  .sales-map-container {
    padding: 5px;
  }

  .map-left-panel {
    height: calc(100vh - 70px);
  }

  .map-legend {
    gap: 0.75rem;
    padding: 0.375rem 0.75rem;
    min-width: 200px;
    white-space: nowrap;
  }

  .legend-item {
    white-space: nowrap;
  }

  .legend-line {
    width: 1.75rem;
    height: 2px;
  }

  .legend-text {
    font-size: 11px;
  }

  .search-modal-content {
    height: 400px;
  }
}

@media (max-width: 480px) {
  .map-legend {
    gap: 0.5rem;
    padding: 0.25rem 0.5rem;
    min-width: 160px;
    white-space: nowrap;
  }

  .legend-item {
    white-space: nowrap;
  }

  .legend-line {
    width: 1.5rem;
    height: 2px;
  }

  .legend-text {
    font-size: 10px;
  }
}

/* 地图选择位置模态框样式 */
.map-select-container {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.map-select-tip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: #f5f7fa;
  border-radius: 4px;
  font-size: 14px;
  color: #606266;
}

.map-select-map {
  width: 100% !important;
  height: 400px !important;
  border-radius: 4px;
  overflow: hidden;
}

.map-select-coords {
  display: flex;
  gap: 12px;
  padding: 10px;
  background: #e8f5e9;
  border-radius: 4px;
  font-size: 13px;
  color: #276678;
}
</style>
