import request from './request'

export function getLoginLogs(params) {
  return request.get('/log/login', { params })
}

export function getOperationLogs(params) {
  return request.get('/log/operation', { params })
}

export function deleteOperationLogs(ids) {
  return request.delete('/log/operation', { data: { ids } })
}
