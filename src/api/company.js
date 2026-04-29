import request from './request'

export function getCompanyList(params) {
  return request.get('/company/list', { params })
}

export function getAllCompanies(params) {
  return request.get('/company/all', { params })
}

export function getCompanyById(id) {
  return request.get(`/company/${id}`)
}

export function createCompany(data) {
  return request.post('/company', data)
}

export function updateCompany(id, data) {
  return request.put(`/company/${id}`, data)
}

export function deleteCompany(id) {
  return request.delete(`/company/${id}`)
}

export function checkCompanyHotelBinding(companyId, hotelId) {
  return request.get(`/company/${companyId}/hotel/${hotelId}/check`)
}
