import request from './request'

export function getUserList(params) {
  return request.get('/user/list', { params })
}

export function getUserById(id) {
  return request.get(`/user/${id}`)
}

export function createUser(data) {
  return request.post('/user', data)
}

export function updateUser(id, data) {
  return request.put(`/user/${id}`, data)
}

export function deleteUser(id) {
  return request.delete(`/user/${id}`)
}

export function changeUserStatus(id, status) {
  return request.put(`/user/${id}/status`, { status })
}

export function resetUserPassword(id) {
  return request.put(`/user/${id}/reset-password`)
}

export function updateProfile(data) {
  return request.put('/user/profile', data)
}

export function changePassword(data) {
  return request.put('/user/password', data)
}

export function setDefaultHotel(hotelId) {
  return request.put('/user/default-hotel', { hotelId })
}
