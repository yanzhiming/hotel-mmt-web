import request from './request'

export function getCosConfig() {
  return request.get('/cos/config')
}

export function getCosAuth(data) {
  return request.post('/cos/auth', data)
}

export function listCosFiles(params) {
  return request.get('/cos/files', { params })
}

export function deleteCosFile(key) {
  return request.delete('/cos/files', { data: { key } })
}
