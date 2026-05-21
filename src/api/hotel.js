import request from './request'

export function getHotelList(params) {
  return request.get('/hotel/list', { params })
}

export function getAllHotels() {
  return request.get('/hotel/all')
}

export function createHotel(data) {
  return request.post('/hotel', data)
}

export function updateHotel(id, data) {
  return request.put(`/hotel/${id}`, data)
}

export function deleteHotel(id) {
  return request.delete(`/hotel/${id}`)
}

export function getHotelUsers(id) {
  return request.get(`/hotel/${id}/users`)
}

export function bindHotelUsers(id, userIds) {
  return request.put(`/hotel/${id}/bind-users`, { userIds })
}

export function unbindHotelUser(hotelId, userId) {
  return request.delete(`/hotel/${hotelId}/unbind-user/${userId}`)
}

export function getHotelRegions(id) {
  return request.get(`/hotel/${id}/regions`)
}

export function saveHotelRegions(id, data) {
  return request.put(`/hotel/${id}/regions`, { data })
}
