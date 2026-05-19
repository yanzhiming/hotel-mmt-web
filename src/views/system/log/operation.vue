<template>
  <div class="app-container">
    <el-card shadow="never" class="search-form">
      <el-form :model="queryParams" inline>
        <el-form-item label="用户名">
          <el-input v-model="queryParams.username" placeholder="请输入用户名" clearable @keyup.enter="handleSearch" style="width: 150px" />
        </el-form-item>
        <el-form-item label="模块">
          <el-select v-model="queryParams.module" placeholder="全部模块" clearable style="width: 120px">
            <el-option label="用户管理" value="user" />
            <el-option label="角色管理" value="role" />
            <el-option label="权限管理" value="permission" />
            <el-option label="酒店管理" value="hotel" />
            <el-option label="网评管理" value="review" />
            <el-option label="AI管理" value="ai" />
            <el-option label="留言管理" value="message" />
            <el-option label="公告管理" value="announcement" />
            <el-option label="系统设置" value="setting" />
            <el-option label="企业管理" value="company" />
            <el-option label="认证模块" value="auth" />
            <el-option label="日志查看" value="log" />
          </el-select>
        </el-form-item>
        <el-form-item label="操作">
          <el-select v-model="queryParams.action" placeholder="全部操作" clearable style="width: 120px">
            <el-option label="创建" value="create" />
            <el-option label="更新" value="update" />
            <el-option label="删除" value="delete" />
            <el-option label="查看" value="view" />
            <el-option label="登录" value="login" />
            <el-option label="登出" value="logout" />
            <el-option label="生成" value="generate" />
            <el-option label="设置" value="set" />
            <el-option label="绑定" value="bind" />
            <el-option label="解绑" value="unbind" />
            <el-option label="导出" value="export" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="queryParams.status" placeholder="全部状态" clearable style="width: 100px">
            <el-option label="成功" :value="1" />
            <el-option label="失败" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item label="IP地址">
          <el-input v-model="queryParams.ip" placeholder="请输入IP地址" clearable @keyup.enter="handleSearch" style="width: 140px" />
        </el-form-item>
        <el-form-item label="时间范围">
          <el-date-picker
            v-model="dateRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
            @change="handleDateChange"
            style="width: 350px"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch" icon="Search">搜索</el-button>
          <el-button @click="resetQuery" icon="Refresh">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never">
      <div class="table-header">
        <div class="table-title">
          <span>操作日志</span>
          <el-tag type="info" size="small" style="margin-left: 8px">共 {{ total }} 条记录</el-tag>
        </div>
        <div class="table-actions">
          <el-button size="small" @click="getList" icon="Refresh">刷新</el-button>
        </div>
      </div>
      
      <el-table :data="tableData" v-loading="loading" border stripe>
        <el-table-column prop="username" label="操作人" width="120" show-overflow-tooltip />
        <el-table-column label="模块" width="100">
          <template #default="{ row }">
            <el-tag :type="getModuleTagType(row.module)" size="small">{{ getModuleName(row.module) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140">
          <template #default="{ row }">
            <el-tag :type="getActionTagType(row.action)" size="small">{{ getActionName(row.action) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="method" label="请求方式" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="getMethodTagType(row.method)" size="small">{{ row.method }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="url" label="请求地址" min-width="200" show-overflow-tooltip />
        <el-table-column prop="ip" label="IP地址" width="140" />
        <el-table-column label="状态" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'" size="small">
              {{ row.status === 1 ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="create_time" label="操作时间" width="180">
          <template #default="{ row }">{{ formatTime(row.create_time) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="100" align="center" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="showDetail(row)" size="small">查看详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrap">
        <el-pagination
          v-model:current-page="queryParams.page"
          v-model:page-size="queryParams.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="getList"
          @current-change="getList"
        />
      </div>
    </el-card>

    <!-- 详情对话框 -->
    <el-dialog align-center title="操作详情" v-model="detailVisible" width="700px">
      <el-descriptions :column="2" border>
        <el-descriptions-item label="操作人">
          <el-tag type="info" size="small">{{ detail.username }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="模块">
          <el-tag :type="getModuleTagType(detail.module)" size="small">{{ getModuleName(detail.module) }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="操作">
          <el-tag :type="getActionTagType(detail.action)" size="small">{{ getActionName(detail.action) }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="请求方式">
          <el-tag :type="getMethodTagType(detail.method)" size="small">{{ detail.method }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="请求地址" :span="2">
          <div style="max-width: 100%; overflow-x: auto; background: #f5f5f5; padding: 4px 8px; border-radius: 4px; word-break: break-all;">
            {{ detail.url }}
          </div>
        </el-descriptions-item>
        <el-descriptions-item label="IP地址">{{ detail.ip }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="detail.status === 1 ? 'success' : 'danger'" size="small">
            {{ detail.status === 1 ? '成功' : '失败' }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="操作时间" :span="2">{{ formatTime(detail.create_time) }}</el-descriptions-item>
        <el-descriptions-item label="请求耗时" v-if="detail.duration">
          <el-tag :type="detail.duration > 1000 ? 'danger' : detail.duration > 300 ? 'warning' : 'success'" size="small">
            {{ detail.duration }} ms
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="请求参数" :span="2">
          <div style="max-height: 300px; overflow-y: auto; background: #f8f9fa; padding: 12px; border-radius: 4px;">
            <pre style="white-space: pre-wrap; margin: 0; font-size: 12px; line-height: 1.4;">{{ formatParams(detail.params) }}</pre>
          </div>
        </el-descriptions-item>
        <el-descriptions-item label="错误信息" :span="2" v-if="detail.error_msg">
          <el-alert :title="detail.error_msg" type="error" :closable="false" />
        </el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { getOperationLogs } from '@/api/log'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const tableData = ref([])
const total = ref(0)
const detailVisible = ref(false)
const detail = ref({})
const dateRange = ref([])

const queryParams = reactive({ 
  page: 1, 
  pageSize: 10, 
  username: '', 
  module: '', 
  action: '', 
  status: '', 
  ip: '',
  startTime: '',
  endTime: ''
})

// 模块名称映射
const moduleNames = {
  user: '用户管理',
  role: '角色管理', 
  permission: '权限管理',
  hotel: '酒店管理',
  review: '网评管理',
  ai: 'AI管理',
  message: '留言管理',
  announcement: '公告管理',
  setting: '系统设置',
  company: '企业管理',
  auth: '认证模块',
  log: '日志查看'
}

// 操作名称映射
const actionNames = {
  create: '创建',
  update: '更新',
  delete: '删除',
  view: '查看',
  login: '登录',
  logout: '登出',
  generate: '生成',
  set: '设置',
  bind: '绑定',
  unbind: '解绑',
  createPrompt: '创建提示词',
  updatePrompt: '更新提示词',
  deletePrompt: '删除提示词',
  togglePromptStatus: '切换提示词状态',
  generateReply: '生成AI回复',
  saveSettings: '保存设置',
  setDefaultPrompt: '设置默认提示词',
  updateProfile: '更新个人资料',
  changePassword: '修改密码',
  setDefaultHotel: '设置默认酒店',
  statusChange: '状态变更',
  resetPassword: '重置密码',
  assignPermissions: '分配权限',
  bindUsers: '绑定用户',
  unbindUser: '解绑用户',
  upsert: '更新数据',
  export: '导出数据',
  viewLeaderboard: '查看排行榜',
  reply: '回复留言',
  batchUpdate: '批量更新',
  viewLoginLogs: '查看登录日志',
  viewOperationLogs: '查看操作日志'
}

const formatTime = (t) => t ? new Date(t).toLocaleString('zh-CN') : ''

const formatParams = (params) => {
  if (!params) return '无参数'
  try {
    const parsed = JSON.parse(params)
    return JSON.stringify(parsed, null, 2)
  } catch {
    return params
  }
}

const getModuleName = (module) => moduleNames[module] || module
const getActionName = (action) => actionNames[action] || action

const getModuleTagType = (module) => {
  const typeMap = {
    user: 'primary',
    role: 'success', 
    permission: 'warning',
    hotel: 'info',
    review: 'primary',
    ai: 'success',
    message: 'info',
    announcement: 'warning',
    setting: 'danger',
    company: '',
    auth: 'primary',
    log: 'info'
  }
  return typeMap[module] || ''
}

const getActionTagType = (action) => {
  if (action.includes('create') || action.includes('add')) return 'success'
  if (action.includes('update') || action.includes('edit')) return 'warning'
  if (action.includes('delete') || action.includes('remove')) return 'danger'
  if (action.includes('view') || action.includes('get')) return 'info'
  return 'primary'
}

const getMethodTagType = (method) => {
  const typeMap = {
    GET: 'info',
    POST: 'success',
    PUT: 'warning',
    DELETE: 'danger',
    PATCH: 'primary'
  }
  return typeMap[method] || ''
}

const handleDateChange = (dates) => {
  if (dates && dates.length === 2) {
    queryParams.startTime = dates[0]
    queryParams.endTime = dates[1]
  } else {
    queryParams.startTime = ''
    queryParams.endTime = ''
  }
}

const getList = async () => {
  loading.value = true
  try {
    const res = await getOperationLogs(queryParams)
    tableData.value = res.data.list
    total.value = res.data.total
  } catch (error) {
    ElMessage.error('获取操作日志失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => { 
  queryParams.page = 1
  getList() 
}

const resetQuery = () => { 
  Object.assign(queryParams, {
    username: '', 
    module: '', 
    action: '', 
    status: '', 
    ip: '',
    startTime: '',
    endTime: '',
    page: 1
  })
  dateRange.value = []
  getList() 
}



const showDetail = (row) => {
  detail.value = row
  detailVisible.value = true
}

onMounted(() => getList())
</script>
<style scoped>
.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.table-title {
  display: flex;
  align-items: center;
  font-size: 16px;
  font-weight: 500;
}

.table-actions {
  display: flex;
  gap: 8px;
}

/* 响应式样式 */
@media (max-width: 768px) {
  .search-form :deep(.el-form--inline .el-form-item) {
    display: block;
    width: 100%;
    margin-right: 0;
    margin-bottom: 12px;
  }
  
  .search-form :deep(.el-form-item__content) {
    width: 100%;
  }
  
  .search-form :deep(.el-input),
  .search-form :deep(.el-select),
  .search-form :deep(.el-date-editor) {
    width: 100% !important;
  }
  
  .table-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  
  .table-actions {
    width: 100%;
    justify-content: flex-end;
  }
  
  :deep(.el-table) {
    font-size: 12px;
  }
  
  :deep(.el-table .cell) {
    padding: 0 4px;
  }
  
  .pagination-wrap {
    justify-content: center;
  }
  
  :deep(.el-pagination) {
    flex-wrap: wrap;
  }
  
  :deep(.el-dialog) {
    width: 95% !important;
    margin: 10px auto !important;
  }
}
</style>