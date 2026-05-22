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
            <div class="hotel-selector-row">
              <span class="hotel-selector-label">选择酒店：</span>
              <el-select v-model="selectedHotelId" filterable placeholder="请选择" size="small" class="selector-fixed"
                @change="onHotelChange">
                <el-option v-for="h in hotels" :key="h.id" :label="h.hotel_name || h.name || '未知酒店'" :value="h.id" />
              </el-select>
              <el-checkbox v-model="showHotelRange" size="small" style="margin-left:4px">酒店范围</el-checkbox>
            </div>
            <div class="hotel-selector-row">
              <span class="hotel-selector-label" title="筛选用户标记区域">区域标记：</span>
              <el-select v-model="regionFilterCategory" size="small" placeholder="全部" class="selector-fixed" clearable
                @change="onRegionFilterChange">
                <el-option label="全部" value="" />
                <el-option v-for="cat in regionCategories" :key="cat" :label="cat" :value="cat" />
              </el-select>
              <el-checkbox v-model="showRegions" size="small" style="margin-left:4px" title="显示标记区域">显示筛选</el-checkbox>
            </div>
            <div class="hotel-selector-row">
              <span class="hotel-selector-label">公司显示：</span>
              <el-select v-model="companyRadiusFilter" size="small" class="selector-fixed" clearable
                placeholder="全部">
                <el-option label="全部" value="all" />
                <el-option v-for="km in companyRadiusOptions" :key="km" :label="km + '公里'" :value="km" />
              </el-select>
              <el-checkbox v-model="showCompanies" size="small" style="margin-left:4px">显示公司</el-checkbox>
            </div>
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
            <el-button type="info" size="small" :disabled="!selectedHotelId" @click="openRegionPanel" id="region-btn">
              <el-icon><MapLocation /></el-icon>
              <span class="btn-text">区域</span>
            </el-button>
          </div>

          <div v-if="drawing" class="draw-status-bar">
            <span class="draw-status-text">
              {{ drawMode === 'circle' ? '拖动绘制圆形范围' : '拖动绘制矩形范围' }}
            </span>
            <el-button size="small" type="danger" plain @click="cancelDraw">取消绘制</el-button>
          </div>

          <tdt-map :center="mapCenter" :zoom="mapZoom"
            @click="handleMapClick" @contextmenu="handleMapRightClick" @init="handleMapInit">
            <!-- 鼠标绘制工具 -->
            <tdt-mousetool v-if="mousetoolActive" ref="mousetoolRef"
              :circle-tool="{ color: '#409EFF', weight: 2, fillColor: '#409EFF', fillOpacity: 0.08, showLabel: true }"
              :rectangle-tool="{ color: '#409EFF', weight: 2, fillColor: '#409EFF', fillOpacity: 0.08 }"
              @circle-drawend="onCircleDrawEnd"
              @rectangle-draw="onRectangleDraw" />
            <!-- 临时标记点 - 用于添加公司时显示 -->
            <tdt-marker v-if="tempMarkerPosition" :position="tempMarkerPosition" :icon="tempMarkerIconConfig" />
            <!-- 酒店标记 -->
            <template v-if="mapLoaded">
              <tdt-marker v-for="hotel in hotels" :key="hotel.id"
                :position="[parseFloat(hotel.longitude), parseFloat(hotel.latitude)]"
                :icon="getHotelIconForHotel(hotel)"
                @click="handleHotelClick(hotel)" />
              <!-- 酒店名称标签 -->
              <tdt-label v-for="hotel in hotels" :key="'label-' + hotel.id"
                :position="[parseFloat(hotel.longitude), parseFloat(hotel.latitude)]" :text="hotel.hotel_name"
                :offset="[0, -30]" />
            </template>
            <!-- 搜索选中的标记点 -->
            <tdt-marker v-if="searchMarker" :position="searchMarker" :icon="searchMarkerIconConfig" />

            <!-- 用户定位标记点 -->
            <tdt-marker v-if="userLocationMarker" :position="userLocationMarker"
              :icon="userLocationIconConfig" />

            <!-- 公司标记点 - 待签约和已签约 -->
            <template v-if="mapLoaded">
              <tdt-marker v-for="company in filteredCompanies" :key="'company-' + company.id"
                :position="[parseFloat(company.lng), parseFloat(company.lat)]"
                :icon="getCompanyIconConfig(company)"
                @click="handleCompanyMarkerClick(company)" />
              <!-- 公司名称标签 -->
              <tdt-label v-for="company in filteredCompanies" :key="'company-label-' + company.id"
                :position="[parseFloat(company.lng), parseFloat(company.lat)]"
                :text="company.name"
                :offset="[0, -30]" />
            </template>

            <!-- 3公里直径范围圈（半径1.5公里）- 只在选中酒店时显示 -->
            <template v-if="selectedHotelMarker && showHotelRange">
            <tdt-circle :center="selectedHotelMarker" :radius="1500" color="#10b981"
              fillColor="#10b981" :opacity="0.6" :fillOpacity="0.02" :weight="2" />

            <!-- 5公里直径范围圈（半径2.5公里）- 只在选中酒店时显示 -->
            <tdt-circle :center="selectedHotelMarker" :radius="2500" color="#f59e0b"
              fillColor="#f59e0b" :opacity="0.6" :fillOpacity="0.02" :weight="2" />

            <!-- 3公里距离标注虚线 - 只在选中酒店时显示 -->
            <tdt-polyline :path="getDistanceLinePath(1500, selectedHotelMarker)"
              color="#10b981" :opacity="0.6" :weight="2" lineStyle="dashed" />

            <!-- 5公里距离标注虚线 - 只在选中酒店时显示 -->
            <tdt-polyline :path="getDistanceLinePath(2500, selectedHotelMarker)"
              color="#f59e0b" :opacity="0.6" :weight="2" lineStyle="dashed" />

            <!-- 10公里直径范围圈（半径5公里）- 只在选中酒店时显示 -->
            <tdt-circle :center="selectedHotelMarker" :radius="5000" color="#ef4444"
              fillColor="#ef4444" :opacity="0.6" :fillOpacity="0.02" :weight="2" />

            <!-- 10公里距离标注虚线 - 只在选中酒店时显示 -->
            <tdt-polyline :path="getDistanceLinePath(5000, selectedHotelMarker)"
              color="#ef4444" :opacity="0.6" :weight="2" lineStyle="dashed" />
            </template>

            <template v-if="showRegions">
            <tdt-circle v-for="item in circleRegions" :key="'region-' + item.id"
              :center="item.data.center" :radius="item.data.radius" :color="item.color"
              :fillColor="item.color" :opacity="0.7" :fillOpacity="0.08" :weight="2" />
            <tdt-label v-for="item in circleRegions" :key="'region-label-' + item.id"
              :position="item.data.center" :text="item.category ? '【' + item.category + '】' + item.name : item.name" :offset="[0, -20]" />
            <tdt-rectangle v-for="item in rectRegions" :key="'rect-' + item.id"
              :bounds="item.data.bounds" :color="item.color"
              :fillColor="item.color" :opacity="0.7" :fillOpacity="0.08" :weight="2" />
            <tdt-label v-for="item in rectRegions" :key="'rect-label-' + item.id"
              :position="[(item.data.bounds[0][0] + item.data.bounds[1][0]) / 2, (item.data.bounds[0][1] + item.data.bounds[1][1]) / 2]"
              :text="item.category ? '【' + item.category + '】' + item.name : item.name" :offset="[0, 0]" />
            </template>

            <!-- 绘制预览 -->
            <tdt-circle v-if="drawPreviewCircle" :center="drawPreviewCircle.center"
              :radius="drawPreviewCircle.radius" :color="newRegionColor"
              :fillColor="newRegionColor" :opacity="0.7" :fillOpacity="0.08" :weight="2" />
            <tdt-label v-if="drawPreviewCircle" :position="drawPreviewCircle.center"
              :text="newRegionName || '新区域'" :offset="[0, -20]" />
            <tdt-rectangle v-if="drawPreviewRect" :bounds="drawPreviewRect"
              :color="newRegionColor" :fillColor="newRegionColor" :opacity="0.7" :fillOpacity="0.08" :weight="2" />

            <!-- 地图控制按钮 - 右下角（缩放 + 定位） -->
            <MapControls :map-instance="mapInstance" @geolocate="onMapGeolocate" />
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

          <!-- 公司标记图例 -->
          <div v-if="allCompaniesWithCoords.length > 0" class="company-legend">
            <div class="legend-item">
              <span class="legend-icon hotel-icon"></span>
              <span class="legend-text">酒店</span>
            </div>
            <div class="legend-item">
              <span class="legend-icon signed-icon"></span>
              <span class="legend-text">已签约</span>
            </div>
            <div class="legend-item">
              <span class="legend-icon pending-icon"></span>
              <span class="legend-text">待签约</span>
            </div>
            <div class="legend-count">
              共 {{ allCompaniesWithCoords.length }} 家公司
            </div>
          </div>
        </template>
      </div>
    </div>

    <!-- 搜索模态框 -->
    <el-dialog align-center v-model="searchModalVisible" title="地址搜索" :width="searchModalWidth" :top="'10%'" :z-index="100000"
      :draggable="isPc" :class="{ 'search-dialog': true }" @close="closeSearchModal">
      <div class="search-modal-content">
        <MapSearch :map="mapInstance" :selected-lng="selectedLng" :selected-lat="selectedLat"
          :hotel-lng="selectedHotelMarker ? selectedHotelMarker[0].toString() : ''"
          :hotel-lat="selectedHotelMarker ? selectedHotelMarker[1].toString() : ''" :search-keyword="searchKeyword"
          @select="handleSearchSelect" />
      </div>
    </el-dialog>

    <!-- 公司列表模态框 -->
    <el-dialog align-center v-model="companyModalVisible" title="公司列表" :width="companyModalWidth" :top="'10%'" :z-index="100000"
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

          <!-- PC端：直接显示按钮 -->
          <template v-if="isPc">
            <el-button type="primary" size="small" @click="openAddCompanyModal('pending')"
              style="margin-left: 10px;">新增待签约</el-button>
            <el-button type="success" size="small" @click="openAddCompanyModal('signed')"
              style="margin-left: 10px;">新增已签约</el-button>
          </template>

          <!-- 移动端：使用下拉菜单 -->
          <el-dropdown v-else trigger="click" @command="handleAddCompanyCommand" style="margin-left: 10px;">
            <el-button type="primary" size="small">
              新增公司
              <el-icon class="el-icon--right">
                <Aim />
              </el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="pending">
                  <el-icon><Plus /></el-icon> 新增待签约
                </el-dropdown-item>
                <el-dropdown-item command="signed">
                  <el-icon><CircleCheck /></el-icon> 新增已签约
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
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
                <el-table-column fixed="right" label="操作" :width="isPc ? 200 : 80">
                  <template #default="scope">
                    <!-- PC端：显示所有操作按钮 -->
                    <div v-if="isPc" class="action-buttons">
                      <el-button size="small" :icon="MapLocation" @click="selectCompany(scope.row)" title="定位" />
                      <el-button size="small" type="primary" :icon="Edit" @click="editCompany(scope.row, 'pending')"
                        title="编辑" />
                      <el-button size="small" type="success" :icon="CircleCheck" @click="changeStatus(scope.row, 'pending', 'signed')"
                        title="转为已签约" />
                      <el-button size="small" type="danger" :icon="Delete" @click="deleteCompany(scope.row, 'pending')"
                        title="解绑" />
                    </div>

                    <!-- 移动端：使用下拉菜单 -->
                    <el-dropdown v-else trigger="click" @command="(cmd) => handlePendingAction(cmd, scope.row)">
                      <el-button size="small" type="primary">
                        操作
                        <el-icon class="el-icon--right"><Aim /></el-icon>
                      </el-button>
                      <template #dropdown>
                        <el-dropdown-menu>
                          <el-dropdown-item command="locate">
                            <el-icon><MapLocation /></el-icon> 定位
                          </el-dropdown-item>
                          <el-dropdown-item command="edit">
                            <el-icon><Edit /></el-icon> 编辑
                          </el-dropdown-item>
                          <el-dropdown-item command="sign">
                            <el-icon><CircleCheck /></el-icon> 转为已签约
                          </el-dropdown-item>
                          <el-dropdown-item command="delete" divided>
                            <el-icon><Delete /></el-icon> 解绑
                          </el-dropdown-item>
                        </el-dropdown-menu>
                      </template>
                    </el-dropdown>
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
                <el-table-column fixed="right" label="操作" :width="isPc ? 200 : 80">
                  <template #default="scope">
                    <!-- PC端：显示所有操作按钮 -->
                    <div v-if="isPc" class="action-buttons">
                      <el-button size="small" :icon="MapLocation" @click="selectCompany(scope.row)" title="定位" />
                      <el-button size="small" type="primary" :icon="Edit" @click="editCompany(scope.row, 'signed')"
                        title="编辑" />
                      <el-button size="small" type="warning" :icon="RefreshLeft" @click="changeStatus(scope.row, 'signed', 'pending')"
                        title="转为待签约" />
                      <el-button size="small" type="danger" :icon="Delete" @click="deleteCompany(scope.row, 'signed')"
                        title="解绑" />
                    </div>

                    <!-- 移动端：使用下拉菜单 -->
                    <el-dropdown v-else trigger="click" @command="(cmd) => handleSignedAction(cmd, scope.row)">
                      <el-button size="small" type="primary">
                        操作
                        <el-icon class="el-icon--right"><Aim /></el-icon>
                      </el-button>
                      <template #dropdown>
                        <el-dropdown-menu>
                          <el-dropdown-item command="locate">
                            <el-icon><MapLocation /></el-icon> 定位
                          </el-dropdown-item>
                          <el-dropdown-item command="edit">
                            <el-icon><Edit /></el-icon> 编辑
                          </el-dropdown-item>
                          <el-dropdown-item command="revert">
                            <el-icon><RefreshLeft /></el-icon> 转为待签约
                          </el-dropdown-item>
                          <el-dropdown-item command="delete" divided>
                            <el-icon><Delete /></el-icon> 解绑
                          </el-dropdown-item>
                        </el-dropdown-menu>
                      </template>
                    </el-dropdown>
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

    <!-- 公司信息弹出对话框 -->
    <el-dialog
      v-model="companyInfoDialogVisible"
      :title="selectedCompanyInfo?.name || '公司信息'"
      :width="isPc ? '480px' : '90%'"
      :z-index="100002"
      :draggable="isPc"
      :close-on-click-modal="true"
      @close="closeCompanyInfoDialog"
      class="company-info-dialog">
      <div class="company-info-content" v-if="selectedCompanyInfo">
        <!-- 状态标签 -->
        <div class="info-status-bar">
          <el-tag :type="selectedCompanyInfo.status === 'signed' ? 'success' : 'warning'" size="large" effect="dark">
            {{ selectedCompanyInfo.status === 'signed' ? '已签约' : '待签约' }}
          </el-tag>
          <span v-if="getCompanyDistance(selectedCompanyInfo) !== '未知'" class="info-distance">
            距离酒店：{{ getCompanyDistance(selectedCompanyInfo) }}
          </span>
        </div>

        <!-- 基本信息 -->
        <div class="info-section">
          <h4 class="section-title">📋 基本信息</h4>
          <div class="info-item">
            <span class="info-label">公司名称：</span>
            <span class="info-value name-value">{{ selectedCompanyInfo.name }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">联系人：</span>
            <span class="info-value">{{ selectedCompanyInfo.contact_name || '暂无' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">联系方式：</span>
            <span class="info-value phone-value">
              {{ selectedCompanyInfo.contact_phone || '暂无' }}
              <el-button
                v-if="selectedCompanyInfo.contact_phone"
                type="primary"
                link
                size="small"
                @click="copyToClipboard(selectedCompanyInfo.contact_phone, '电话号码')">
                复制
              </el-button>
            </span>
          </div>
        </div>

        <!-- 地址信息 -->
        <div class="info-section">
          <h4 class="section-title">📍 地址信息</h4>
          <div class="info-item">
            <span class="info-label">注册地址：</span>
            <span class="info-value address-value">{{ selectedCompanyInfo.register_address || '暂无' }}</span>
          </div>
          <div class="info-item" v-if="selectedCompanyInfo.lng && selectedCompanyInfo.lat">
            <span class="info-label">坐标位置：</span>
            <span class="info-value coord-value">
              {{ parseFloat(selectedCompanyInfo.lng).toFixed(6) }}, {{ parseFloat(selectedCompanyInfo.lat).toFixed(6) }}
              <el-button
                type="primary"
                link
                size="small"
                @click="copyToClipboard(`${selectedCompanyInfo.lng}, ${selectedCompanyInfo.lat}`, '坐标')">
                复制
              </el-button>
            </span>
          </div>
        </div>

        <!-- 其他信息 -->
        <div class="info-section" v-if="selectedCompanyInfo.remark">
          <h4 class="section-title">📝 备注信息</h4>
          <div class="info-item">
            <span class="info-value remark-value">{{ selectedCompanyInfo.remark }}</span>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="dialog-footer-actions">
          <el-button @click="locateCompanyOnMap(selectedCompanyInfo)" :icon="MapLocation">
            地图定位
          </el-button>
          <el-button @click="editCompanyFromDialog(selectedCompanyInfo)" type="primary" :icon="Edit">
            编辑公司
          </el-button>
          <el-button type="success" @click="openCompanyModal(); closeCompanyInfoDialog();" :icon="List">
            查看完整列表
          </el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 区域标记管理对话框 -->
    <el-dialog v-model="regionPanelVisible" title="区域标记" :width="isPc ? '560px' : '90vw'" align-center destroy-on-close
      @close="onRegionPanelClose">
      <div class="region-panel">
        <div class="region-draw-bar">
          <el-radio-group v-model="drawMode" :disabled="drawing" size="small">
            <el-radio-button value="circle">画圆</el-radio-button>
            <el-radio-button value="rectangle">画矩形</el-radio-button>
          </el-radio-group>
          <el-button v-if="!drawing" type="primary" size="small" @click="startDraw">开始绘制</el-button>
          <el-button v-else type="warning" size="small" @click="cancelDraw">取消绘制</el-button>
        </div>
        <div class="region-new-form" v-if="drawResult">
          <el-form :inline="true" size="small">
            <el-form-item label="分类">
              <el-select v-model="newRegionCategory" filterable allow-create default-first-option
                placeholder="输入或选择分类" style="width: 130px" size="small">
                <el-option v-for="cat in regionCategories" :key="cat" :label="cat" :value="cat" />
              </el-select>
            </el-form-item>
            <el-form-item label="名称">
              <el-input v-model="newRegionName" placeholder="输入区域名称" style="width: 130px" />
            </el-form-item>
            <el-form-item label="颜色">
              <el-color-picker v-model="newRegionColor" :predefine="predefineColors" />
            </el-form-item>
            <el-form-item>
              <el-button type="success" size="small" @click="saveDrawResult" :disabled="!newRegionName.trim()">
                保存区域
              </el-button>
              <el-button size="small" @click="discardDrawResult">丢弃</el-button>
            </el-form-item>
          </el-form>
        </div>
        <div class="region-list-title" v-if="allRegions.length > 0">
          <span>已保存区域 ({{ allRegions.length }})</span>
        </div>
        <div class="region-list" v-if="allRegions.length > 0">
          <div v-for="item in allRegions" :key="item.id" class="region-list-item">
            <span class="region-color-dot" :style="{ background: item.color }"></span>
            <el-tag v-if="item.category" size="small" type="info" class="region-list-category">{{ item.category }}</el-tag>
            <span class="region-list-name">{{ item.name }}</span>
            <el-tag size="small" :type="item.type === 'circle' ? 'primary' : 'success'">
              {{ item.type === 'circle' ? '圆形' : '矩形' }}
            </el-tag>
            <el-button link size="small" type="danger" @click="deleteRegion(item.id)">删除</el-button>
          </div>
        </div>
        <el-empty v-else description="暂无区域标记，请绘制" :image-size="60" />
      </div>
      <template #footer>
        <el-button @click="regionPanelVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, watch, computed, onMounted, onBeforeUnmount, inject, nextTick } from 'vue'
import { ElMessage, ElMessageBox, ElIcon } from 'element-plus'
import { MapLocation, Edit, Delete, Search, List, Plus, CircleCheck, RefreshLeft, Aim } from '@element-plus/icons-vue'
import { useUserStore } from '@/store/user'
import { getAllHotels, getHotelRegions, saveHotelRegions } from '@/api/hotel'
import { getSetting } from '@/api/setting'
import { getAllCompanies, createCompany, updateCompany, unbindCompanyHotel } from '@/api/company'
import MapSearch from '@/components/MapSearch.vue'
import MapSelect from '@/components/MapSelect.vue'
import MapControls from '@/components/MapControls.vue'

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

// 酒店选中标记
const selectedHotelMarker = ref(null)

// 区域标记
const regionPanelVisible = ref(false)
const drawMode = ref('circle')
const drawing = ref(false)
const drawResult = ref(null)
const newRegionName = ref('')
const newRegionColor = ref('#409EFF')
const predefineColors = ['#409EFF', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']
const allRegions = ref([])
const mousetoolRef = ref(null)
const mousetoolActive = ref(false)
const newRegionCategory = ref('')
const regionFilterCategory = ref('')
const showRegions = ref(localStorage.getItem('map_show_regions') !== 'false')
const showHotelRange = ref(localStorage.getItem('map_show_hotel_range') !== 'false')
const showCompanies = ref(localStorage.getItem('map_show_companies') !== 'false')
const companyRadiusFilter = ref('all')
const companyRadiusOptions = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

watch(showRegions, v => localStorage.setItem('map_show_regions', v))
watch(showHotelRange, v => localStorage.setItem('map_show_hotel_range', v))
watch(showCompanies, v => localStorage.setItem('map_show_companies', v))

const regionCategories = computed(() => {
  const cats = allRegions.value.map(r => r.category).filter(Boolean)
  return [...new Set(cats)]
})

const regionFiltered = computed(() => {
  if (!regionFilterCategory.value) return allRegions.value
  return allRegions.value.filter(r => r.category === regionFilterCategory.value)
})

const circleRegions = computed(() => regionFiltered.value.filter(r => r.type === 'circle' && r.data && Array.isArray(r.data.center) && r.data.center.length === 2))
const rectRegions = computed(() => regionFiltered.value.filter(r => r.type === 'rectangle' && r.data && Array.isArray(r.data.bounds) && r.data.bounds.length === 2))

const drawPreviewCircle = computed(() => {
  if (!drawResult.value || drawResult.value.type !== 'circle') return null
  return drawResult.value.data
})
const drawPreviewRect = computed(() => {
  if (!drawResult.value || drawResult.value.type !== 'rectangle') return null
  return drawResult.value.data.bounds
})

// 用户定位
const userLocationMarker = ref(null)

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
  if (drawing.value) return
  const lng = e.lnglat.getLng()
  const lat = e.lnglat.getLat()

  companyForm.value.lng = lng.toFixed(6)
  companyForm.value.lat = lat.toFixed(6)

  tempMarkerPosition.value = [lng, lat]
  userLocationMarker.value = null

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
  userLocationMarker.value = null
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

// 移动端：处理新增公司命令（下拉菜单）
const handleAddCompanyCommand = (command) => {
  openAddCompanyModal(command)
}

// 移动端：处理待签约公司操作（下拉菜单）
const handlePendingAction = (command, company) => {
  switch (command) {
    case 'locate':
      selectCompany(company)
      break
    case 'edit':
      editCompany(company, 'pending')
      break
    case 'sign':
      changeStatus(company, 'pending', 'signed')
      break
    case 'delete':
      deleteCompany(company, 'pending')
      break
  }
}

// 移动端：处理已签约公司操作（下拉菜单）
const handleSignedAction = (command, company) => {
  switch (command) {
    case 'locate':
      selectCompany(company)
      break
    case 'edit':
      editCompany(company, 'signed')
      break
    case 'revert':
      changeStatus(company, 'signed', 'pending')
      break
    case 'delete':
      deleteCompany(company, 'signed')
      break
  }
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
  console.log('onHotelChange 被调用，selectedHotelId:', selectedHotelId.value)
  console.log('当前酒店列表:', hotels.value)
  selectedHotelMarker.value = null
  
  if (selectedHotelId.value) {
    const hotel = hotels.value.find(h => {
      console.log('比较酒店ID:', h.id, '与', selectedHotelId.value, '类型:', typeof h.id, typeof selectedHotelId.value)
      return h.id == selectedHotelId.value // 使用 == 而不是 === 来处理类型不匹配问题
    })
    console.log('找到的酒店:', hotel)
    if (hotel && hotel.longitude && hotel.latitude) {
      selectedHotelMarker.value = [parseFloat(hotel.longitude), parseFloat(hotel.latitude)]
      mapCenter.value = selectedHotelMarker.value
      console.log('设置地图中心:', mapCenter.value)
    } else {
      console.warn('酒店信息不完整，缺少经纬度', hotel)
    }
  }
  
  loadCompanies()
  loadRegions()
}

const onRegionFilterChange = () => {
  // 筛选变更时 circleRegions/rectRegions 的 computed 自动响应
}

// ==================== 区域标记 ====================
const openRegionPanel = () => {
  regionPanelVisible.value = true
  if (!drawing.value) {
    loadRegions()
  }
}

const loadRegions = async () => {
  if (!selectedHotelId.value) return
  try {
    const res = await getHotelRegions(selectedHotelId.value)
    const list = (res && res.data) ? res.data : []
    allRegions.value = Array.isArray(list) ? list : []
  } catch {
    allRegions.value = []
  }
}

const hidingForDraw = ref(false)

const startDraw = () => {
  drawing.value = true
  drawResult.value = null
  newRegionName.value = ''
  hidingForDraw.value = true
  regionPanelVisible.value = false
  mousetoolActive.value = true
  nextTick(() => {
    safeOpenTool(drawMode.value === 'circle' ? 'circleTool' : 'rectangleTool')
  })
}

const safeCloseClear = (toolName) => {
  if (!mousetoolRef.value) return
  try { mousetoolRef.value.close(toolName) } catch {}
}

const safeOpenTool = (toolName) => {
  if (!mousetoolRef.value) return
  try { mousetoolRef.value.open(toolName) } catch {}
}

const cancelDraw = () => {
  safeCloseClear(drawMode.value === 'circle' ? 'circleTool' : 'rectangleTool')
  mousetoolActive.value = false
  drawing.value = false
  drawResult.value = null
  newRegionName.value = ''
  newRegionCategory.value = ''
  hidingForDraw.value = false
  regionPanelVisible.value = true
  ElMessage.info('已取消绘制')
}

const onRegionPanelClose = () => {
  if (hidingForDraw.value) {
    hidingForDraw.value = false
    return
  }
  safeCloseClear(drawMode.value === 'circle' ? 'circleTool' : 'rectangleTool')
  drawing.value = false
  drawResult.value = null
  newRegionName.value = ''
}

const onCircleDrawEnd = (e) => {
  if (!drawing.value) return
  const center = Array.isArray(e.currentCenter) ? e.currentCenter : [e.currentCenter.lng, e.currentCenter.lat]
  safeCloseClear('circleTool')
  mousetoolActive.value = false
  drawing.value = false
  drawResult.value = {
    type: 'circle',
    data: { center, radius: Math.round(e.currentRadius) }
  }
  newRegionColor.value = predefineColors[allRegions.value.length % predefineColors.length]
  regionPanelVisible.value = true
}

const onRectangleDraw = (e) => {
  if (!drawing.value) return
  const b = e.currentBounds
  const sw = b.getSouthWest()
  const ne = b.getNorthEast()
  safeCloseClear('rectangleTool')
  mousetoolActive.value = false
  drawing.value = false
  drawResult.value = {
    type: 'rectangle',
    data: { bounds: [[sw.lng, sw.lat], [ne.lng, ne.lat]] }
  }
  newRegionColor.value = predefineColors[allRegions.value.length % predefineColors.length]
  regionPanelVisible.value = true
}

const saveDrawResult = () => {
  if (!drawResult.value || !newRegionName.value.trim()) return
  const item = {
    id: 'r_' + Date.now(),
    type: drawResult.value.type,
    name: newRegionName.value.trim(),
    category: newRegionCategory.value.trim(),
    color: newRegionColor.value,
    data: drawResult.value.data
  }
  allRegions.value.push(item)
  drawResult.value = null
  newRegionName.value = ''
  newRegionCategory.value = ''
  saveAllRegions()
}

const discardDrawResult = () => {
  drawResult.value = null
  newRegionName.value = ''
  newRegionCategory.value = ''
}

const deleteRegion = (id) => {
  allRegions.value = allRegions.value.filter(r => r.id !== id)
  saveAllRegions()
}

const saveAllRegions = async () => {
  if (!selectedHotelId.value) return
  try {
    await saveHotelRegions(selectedHotelId.value, allRegions.value)
  } catch {
    // 静默失败，增删操作不阻塞用户
  }
}

// 地图缩放控制 — 已移入 MapControls 组件
// Geolocation 定位回调
const onMapGeolocate = ({ lng, lat, accuracy }) => {
  mapCenter.value = [lng, lat]
  mapZoom.value = 16
  userLocationMarker.value = [lng, lat]
  tempMarkerPosition.value = null
  ElMessage.success(`定位成功 (误差约 ${Math.round(accuracy)}米)`)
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

// 功能性标记的图标配置
const tempMarkerIconConfig = {
  iconUrl: '/images/sale/local.svg',  // 用户点击地图选点时的位置图标
  iconSize: [24, 24],
  iconAnchor: [12, 24]
}

const searchMarkerIconConfig = {
  iconUrl: '/images/sale/local-hotel.svg',
  iconSize: [24, 24],
  iconAnchor: [12, 24]
}

const userLocationIconConfig = {
  iconUrl: '/images/sale/local.svg',
  iconSize: [24, 24],
  iconAnchor: [12, 24]
}

// 获取单个酒店的图标配置（选中的酒店显示大图标）
const getHotelIconForHotel = (hotel) => {
  // 判断当前酒店是否为选中酒店
  const isSelected = selectedHotelMarker.value &&
    hotel.id === selectedHotelId.value

  // 选中的酒店使用大图标，未选中的使用小图标
  const baseSize = isSelected ? 32 : 24
  const scaleFactor = Math.max(0.8, Math.min(1.5, mapZoom.value / 14))
  const size = Math.round(baseSize * scaleFactor)

  return {
    iconUrl: '/images/sale/local-hotel.svg',
    iconSize: [size, size],
    iconAnchor: [Math.round(size / 2), size]
  }
}

// 获取所有有坐标的公司
const allCompaniesWithCoords = computed(() => {
  const allCompanies = [...pendingCompanyList.value, ...signedCompanyList.value]
  return allCompanies.filter(company =>
    company.lng && company.lat &&
    !isNaN(parseFloat(company.lng)) &&
    !isNaN(parseFloat(company.lat))
  )
})

const haversineKm = (lng1, lat1, lng2, lat2) => {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

const filteredCompanies = computed(() => {
  if (!showCompanies.value) return []
  if (companyRadiusFilter.value === 'all') return allCompaniesWithCoords.value
  if (!selectedHotelMarker.value) return allCompaniesWithCoords.value
  const maxKm = parseInt(companyRadiusFilter.value)
  const [hlng, hlat] = selectedHotelMarker.value
  return allCompaniesWithCoords.value.filter(c => {
    const dist = haversineKm(hlng, hlat, parseFloat(c.lng), parseFloat(c.lat))
    return dist <= maxKm
  })
})

// 获取公司标记图标配置（自定义 SVG 图标，支持动态缩放）
const getCompanyIconConfig = (company) => {
  const iconUrl = company.status === 'signed'
    ? '/images/sale/pennant-red.svg'     // 已签约：红色旗帜
    : '/images/sale/pennant-yellow.svg' // 待签约：黄色旗帜

  const baseSize = 24
  // 根据地图缩放级别动态调整图标大小（zoom 10-18 对应 0.8x-1.5x）
  const scaleFactor = Math.max(0.8, Math.min(1.5, mapZoom.value / 14))
  const size = Math.round(baseSize * scaleFactor)

  return {
    iconUrl: iconUrl,
    iconSize: [size, size],
    iconAnchor: [Math.round(size / 2), size]
  }
}

// 公司信息对话框相关
const companyInfoDialogVisible = ref(false)
const selectedCompanyInfo = ref(null)

// 处理公司标记点击事件 - 显示公司信息对话框
const handleCompanyMarkerClick = (company) => {
  if (!company) {
    ElMessage.warning('公司信息不存在')
    return
  }

  selectedCompanyInfo.value = company

  nextTick(() => {
    companyInfoDialogVisible.value = true

    if (company.lng && company.lat) {
      const lng = parseFloat(company.lng)
      const lat = parseFloat(company.lat)

      // 只平移地图中心到该公司位置，不改变缩放级别
      mapCenter.value = [lng, lat]
    }
  })
}

// 关闭公司信息对话框
const closeCompanyInfoDialog = () => {
  companyInfoDialogVisible.value = false
  selectedCompanyInfo.value = null
  // 清理可能残留的搜索标记（确保不干扰公司标记显示）
  searchMarker.value = null
}

// 复制到剪贴板
const copyToClipboard = async (text, type) => {
  try {
    await navigator.clipboard.writeText(text)
    ElMessage.success(`${type}已复制到剪贴板`)
  } catch (error) {
    // 兼容处理：使用传统方法
    const textarea = document.createElement('textarea')
    textarea.value = text
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    document.body.removeChild(textarea)
    ElMessage.success(`${type}已复制到剪贴板`)
  }
}

// 从信息对话框定位公司到地图
const locateCompanyOnMap = (company) => {
  if (company && company.lng && company.lat) {
    const lng = parseFloat(company.lng)
    const lat = parseFloat(company.lat)

    // 只平移地图，不设置额外的标记点
    mapCenter.value = [lng, lat]
    mapZoom.value = 17

    closeCompanyInfoDialog()
    ElMessage.success(`已定位到 ${company.name}`)
  }
}

// 从信息对话框编辑公司
const editCompanyFromDialog = (company) => {
  if (!company) return

  closeCompanyInfoDialog()

  const companyType = company.status === 'signed' ? 'signed' : 'pending'
  editCompany(company, companyType)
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
    console.log('开始获取酒店列表')
    const response = await getAllHotels()
    console.log('getAllHotels 响应:', response)
    // getAllHotels 返回所有酒店列表
    const hotelList = response.data || []
    console.log('酒店列表数据:', hotelList)
    // 过滤掉 id 为空的酒店数据
    hotels.value = hotelList.filter(h => h && h.id !== undefined && h.id !== null)
    console.log('过滤后的酒店列表:', hotels.value)
    
    if (hotels.value.length > 0) {
      // 优先选择用户绑定的酒店（通过 default_hotel_id），如果没有则选择第一个
      const userDefaultHotelId = userStore.userInfo?.default_hotel_id
      console.log('用户默认酒店ID:', userDefaultHotelId)
      const boundHotel = hotels.value.find(h => h.id == userDefaultHotelId)
      if (boundHotel) {
        selectedHotelId.value = boundHotel.id
      } else {
        selectedHotelId.value = hotels.value[0].id
      }
      console.log('选中的酒店ID:', selectedHotelId.value)
      onHotelChange()
    }
  } catch (error) {
    console.error('获取酒店列表失败:', error)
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

onBeforeUnmount(() => {
  window.removeEventListener('resize', checkIsPc)
  if (drawing.value && mousetoolRef.value) {
    const tool = drawMode.value === 'circle' ? 'circleTool' : 'rectangleTool'
    try { mousetoolRef.value.close(tool) } catch {}
  }
  drawing.value = false
  regionPanelVisible.value = false
  mousetoolActive.value = false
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
  flex-direction: column;
  gap: 4px;
}

.hotel-selector-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.hotel-selector-label {
  font-size: 12px;
  color: #666;
  width: 64px;
  flex-shrink: 0;
}

.selector-fixed {
  width: 140px;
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

.draw-status-bar {
  position: absolute;
  top: 58px;
  right: 10px;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(255, 255, 255, 0.97);
  padding: 6px 12px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  font-size: 13px;
}

.draw-status-text {
  color: #606266;
  white-space: nowrap;
}

.btn-text {
  display: inline;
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

.company-legend {
  position: absolute;
  bottom: 60px;
  left: 10px;
  z-index: 1000;
  background: rgba(255, 255, 255, 0.95);
  padding: 10px 12px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 120px;
}

.company-legend .legend-icon {
  width: 24px;
  height: 24px;
  display: inline-block;
  background-size: contain;
  background-repeat: no-repeat;
  background-position: center;
}

.company-legend .hotel-icon {
  background-image: url('/images/sale/local-hotel.svg');
}

.company-legend .signed-icon {
  background-image: url('/images/sale/pennant-red.svg');
}

.company-legend .pending-icon {
  background-image: url('/images/sale/pennant-yellow.svg');
}

.company-legend .legend-count {
  font-size: 11px;
  color: #909399;
  margin-top: 4px;
  padding-top: 4px;
  border-top: 1px solid #ebeef5;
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

.action-buttons{
  display: flex;

}

.action-buttons .el-button+.el-button{
  margin-left: 6px;
  
}

/* 移动端公司列表操作优化 */
@media (max-width: 768px) {
  .company-search-bar {
    flex-wrap: wrap;
    gap: 8px;
  }

  .company-search-bar .el-input {
    width: 100% !important;
    flex: 1 1 100%;
  }

  .company-search-bar .el-dropdown,
  .company-search-bar .el-button {
    flex-shrink: 0;
  }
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
    gap: 6px;
  }

  .hotel-selector-row {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .hotel-selector-label {
    display: none;
  }
  
  .btn-text {
    display: none;
  }

  .company-legend .legend-item {
    font-size: 10px;
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .company-legend .legend-icon {
    width: 16px;
    height: 16px;
  }

  .company-legend .legend-count {
    font-size: 9px;
    margin-top: 2px;
    padding-top: 2px;
    border-top: 1px solid #ebeef5;
    width: 100%;
    text-align: left;
  }
}

/* 公司信息对话框样式 */
.company-info-dialog :deep(.el-dialog__body) {
  padding: 20px;
}

.company-info-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.info-status-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: linear-gradient(135deg, #f5f7fa 0%, #e8ecf1 100%);
  border-radius: 8px;
  border-left: 4px solid #409eff;
}

.info-distance {
  font-size: 13px;
  color: #666;
  font-weight: 500;
}

.info-section {
  background: #fafbfc;
  border-radius: 8px;
  padding: 16px;
  border: 1px solid #ebeef5;
}

.section-title {
  margin: 0 0 12px 0;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  border-bottom: 2px solid #e4e7ed;
  padding-bottom: 8px;
}

.info-item {
  display: flex;
  align-items: flex-start;
  margin-bottom: 10px;
  line-height: 1.6;
}

.info-item:last-child {
  margin-bottom: 0;
}

.info-label {
  flex-shrink: 0;
  width: 80px;
  color: #606266;
  font-weight: 500;
  font-size: 13px;
}

.info-value {
  flex: 1;
  color: #303133;
  font-size: 13px;
  word-break: break-all;
}

.name-value {
  font-size: 15px;
  font-weight: 600;
  color: #1890ff;
}

.phone-value {
  display: flex;
  align-items: center;
  gap: 8px;
}

.address-value {
  color: #5a5a5a;
  line-height: 1.8;
}

.coord-value {
  font-family: 'Courier New', monospace;
  color: #67c23a;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
}

.remark-value {
  color: #909399;
  font-style: italic;
  line-height: 1.8;
  background: #fff;
  padding: 10px;
  border-radius: 4px;
  border: 1px dashed #dcdfe6;
}

.dialog-footer-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  width: 100%;
}

@media (max-width: 768px) {
  .company-info-dialog :deep(.el-dialog) {
    margin-top: 5vh !important;
  }

  .info-status-bar {
    flex-direction: column;
    gap: 8px;
    align-items: flex-start;
  }

  .info-item {
    flex-direction: column;
    gap: 4px;
  }

  .info-label {
    width: auto;
  }

  .dialog-footer-actions {
    flex-direction: column;
  }

  .dialog-footer-actions .el-button {
    width: 100%;
  }
}

.region-panel {
  min-height: 200px;
}

.region-draw-bar {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 14px;
}

.region-new-form {
  background: #f5f7fa;
  padding: 12px;
  border-radius: 6px;
  margin-bottom: 14px;
}

.region-list-title {
  font-size: 13px;
  color: #909399;
  margin-bottom: 8px;
}

.region-list-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid #f0f0f0;
}

.region-color-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  flex-shrink: 0;
}

.region-list-name {
  flex: 1;
  font-size: 13px;
  color: #303133;
}

@media (max-width: 768px) {
  .region-draw-bar {
    flex-wrap: wrap;
  }
}
</style>