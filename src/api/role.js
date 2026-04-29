import request from './request'

export function getRoleList(params) {
  return request.get('/role/list', { params })
}

export function getAllRoles() {
  return request.get('/role/all')
}

export function createRole(data) {
  return request.post('/role', data)
}

export function updateRole(id, data) {
  return request.put(`/role/${id}`, data)
}

export function deleteRole(id) {
  return request.delete(`/role/${id}`)
}

export function getRolePermissions(id) {
  return request.get(`/role/${id}/permissions`)
}

export function assignRolePermissions(id, permissionIds) {
  return request.put(`/role/${id}/permissions`, { permissionIds })
}
