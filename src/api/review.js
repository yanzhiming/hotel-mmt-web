import request from './request'

export function getReviewHotels() {
  return request.get('/review/hotels')
}

export function getReviewData(hotelId, params) {
  return request.get(`/review/data/${hotelId}`, { params })
}

export function upsertReviewData(hotelId, data) {
  return request.put(`/review/data/${hotelId}`, { data })
}


