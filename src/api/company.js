import request from './request'

export function getCompanyList(params) {
  return request.get('/company/list', { params })
}

export function getAllCompanies(params) {
  return request.get('/company/all', { params })
}

export function getCompanyById(id, params) {
  return request.get(`/company/${id}`, { params })
}

export function createCompany(data) {
  return request.post('/company', data)
}

export function updateCompany(id, data) {
  return request.put(`/company/${id}`, data)
}

export function deleteCompany(id, params) {
  return request.delete(`/company/${id}`, { params })
}

export function unbindCompanyHotel(companyId, hotelId) {
  return request.delete(`/company/${companyId}/hotel/${hotelId}`)
}

export function checkCompanyHotelBinding(companyId, hotelId) {
  return request.get(`/company/${companyId}/hotel/${hotelId}/check`)
}

export function getCompanyHotels(companyId) {
  if (!companyId || isNaN(Number(companyId))) {
    return Promise.reject(new Error('无效的企业ID'))
  }
  return request.get(`/company/${companyId}/hotels`)
}

export function exportCompanyCsv(params) {
  return request.get('/company/export', {
    params,
    responseType: 'blob'
  })
}