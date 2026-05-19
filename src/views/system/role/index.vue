<template>
  <div class="app-container">
    <!-- 搜索 -->
    <el-card shadow="never" class="search-form">
      <el-form :model="queryParams" inline>
        <el-form-item label="角色名称">
          <el-input v-model="queryParams.roleName" placeholder="请输入角色名称" clearable @keyup.enter="handleSearch" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="queryParams.status" placeholder="全部" clearable style="width: 100px">
            <el-option label="启用" :value="1" />
            <el-option label="禁用" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch" icon="Search">搜索</el-button>
          <el-button @click="resetQuery" icon="Refresh">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 工具栏 -->
    <div class="toolbar">
      <el-button type="primary" icon="Plus" @click="handleAdd" v-permission="'system:role:add'">新增角色</el-button>
    </div>

    <!-- 表格 -->
    <el-card shadow="never">
      <el-table :data="tableData" v-loading="loading" border stripe>
        <el-table-column prop="role_name" label="角色名称" width="150" />
        <el-table-column prop="role_key" label="角色标识" width="150" />
        <el-table-column prop="sort" label="排序" width="80" align="center" />
        <el-table-column label="状态" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'" size="small">
              {{ row.status === 1 ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注" min-width="180" />
        <el-table-column prop="create_time" label="创建时间" width="170">
          <template #default="{ row }">{{ formatTime(row.create_time) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="260" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleEdit(row)" v-permission="'system:role:edit'">编辑</el-button>
            <el-button link type="primary" @click="handleAssign(row)" v-permission="'system:role:assign'">分配权限</el-button>
            <el-button link type="danger" @click="handleDelete(row)" v-permission="'system:role:delete'">删除</el-button>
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
        <el-form-item label="角色名称" prop="roleName">
          <el-input v-model="form.roleName" placeholder="请输入角色名称" />
        </el-form-item>
        <el-form-item label="角色标识" prop="roleKey">
          <el-input v-model="form.roleKey" placeholder="如: editor, viewer" :disabled="!!form.id" />
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number v-model="form.sort" :min="0" :max="9999" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio :value="1">启用</el-radio>
            <el-radio :value="0">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="3" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitLoading">确定</el-button>
      </template>
    </el-dialog>

    <!-- 分配权限对话框 -->
    <el-dialog align-center title="分配权限" v-model="assignVisible" width="480px" destroy-on-close>
      <el-tree
        ref="treeRef"
        :data="permTree"
        :props="{ children: 'children', label: 'name' }"
        show-checkbox
        node-key="id"
        default-expand-all
        :check-strictly="false"
      />
      <template #footer>
        <el-button @click="assignVisible = false">取消</el-button>
        <el-button type="primary" @click="handleAssignSubmit" :loading="assignLoading">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, nextTick } from 'vue'
import { getRoleList, createRole, updateRole, deleteRole, getRolePermissions, assignRolePermissions } from '@/api/role'
import { getPermissionList } from '@/api/permission'
import { ElMessage, ElMessageBox } from 'element-plus'

const loading = ref(false)
const submitLoading = ref(false)
const assignLoading = ref(false)
const tableData = ref([])
const total = ref(0)
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formRef = ref(null)
const assignVisible = ref(false)
const treeRef = ref(null)
const permTree = ref([])
const currentRoleId = ref(null)

const queryParams = reactive({ page: 1, pageSize: 10, roleName: '', status: '' })

const form = reactive({ id: null, roleName: '', roleKey: '', sort: 0, status: 1, remark: '' })

const formRules = {
  roleName: [{ required: true, message: '请输入角色名称', trigger: 'blur' }],
  roleKey: [{ required: true, message: '请输入角色标识', trigger: 'blur' }]
}

const formatTime = (t) => t ? new Date(t).toLocaleString('zh-CN') : ''

const getList = async () => {
  loading.value = true
  try {
    const res = await getRoleList(queryParams)
    tableData.value = res.data.list
    total.value = res.data.total
  } finally {
    loading.value = false
  }
}

const handleSearch = () => { queryParams.page = 1; getList() }
const resetQuery = () => { queryParams.roleName = ''; queryParams.status = ''; queryParams.page = 1; getList() }

const resetForm = () => { form.id = null; form.roleName = ''; form.roleKey = ''; form.sort = 0; form.status = 1; form.remark = '' }

const handleAdd = () => { resetForm(); dialogTitle.value = '新增角色'; dialogVisible.value = true }

const handleEdit = (row) => {
  resetForm()
  dialogTitle.value = '编辑角色'
  form.id = row.id
  form.roleName = row.role_name
  form.roleKey = row.role_key
  form.sort = row.sort
  form.status = row.status
  form.remark = row.remark
  dialogVisible.value = true
}

const handleSubmit = async () => {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  submitLoading.value = true
  try {
    if (form.id) {
      await updateRole(form.id, form)
      ElMessage.success('更新成功')
    } else {
      await createRole(form)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    getList()
  } finally {
    submitLoading.value = false
  }
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm(`确定删除角色 "${row.role_name}" 吗？`, '提示', { type: 'warning' })
  await deleteRole(row.id)
  ElMessage.success('删除成功')
  getList()
}

// 获取所有叶子节点 ID（用于正确回显 tree 选中状态）
const getLeafIds = (tree, checkedIds) => {
  const leafIds = []
  const walk = (nodes) => {
    for (const node of nodes) {
      if (node.children && node.children.length > 0) {
        walk(node.children)
      } else {
        if (checkedIds.includes(node.id)) {
          leafIds.push(node.id)
        }
      }
    }
  }
  walk(tree)
  return leafIds
}

const handleAssign = async (row) => {
  currentRoleId.value = row.id
  try {
    const [permRes, rolePermRes] = await Promise.all([
      getPermissionList(),
      getRolePermissions(row.id)
    ])
    permTree.value = permRes.data
    assignVisible.value = true
    await nextTick()
    // 只选中叶子节点，避免父节点自动全选子节点
    const leafIds = getLeafIds(permRes.data, rolePermRes.data)
    treeRef.value?.setCheckedKeys(leafIds)
  } catch (e) { /* ignore */ }
}

const handleAssignSubmit = async () => {
  assignLoading.value = true
  try {
    const checked = treeRef.value.getCheckedKeys()
    const halfChecked = treeRef.value.getHalfCheckedKeys()
    const permissionIds = [...checked, ...halfChecked]
    await assignRolePermissions(currentRoleId.value, permissionIds)
    ElMessage.success('权限分配成功')
    assignVisible.value = false
  } finally {
    assignLoading.value = false
  }
}

onMounted(() => getList())
</script>
