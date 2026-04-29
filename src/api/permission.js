import request from './request'

export function getPermissionList() {
  return request.get('/permission/list')
}

export function getPermissionFlat() {
  return request.get('/permission/flat')
}

export function createPermission(data) {
  return request.post('/permission', data)
}

export function updatePermission(id, data) {
  return request.put(`/permission/${id}`, data)
}

export function deletePermission(id) {
  return request.delete(`/permission/${id}`)
}
