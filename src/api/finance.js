import request from './request'

// ==================== 收支明细 ====================

export function getIncomeExpenseList(params) {
  return request.get('/finance/income-expense/list', { params })
}

export function getIncomeExpenseStats() {
  return request.get('/finance/income-expense/stats')
}

export function getAllCategories() {
  return request.get('/finance/income-expense/categories')
}

export function createIncomeExpense(data) {
  return request.post('/finance/income-expense', data)
}

export function updateIncomeExpense(id, data) {
  return request.put(`/finance/income-expense/${id}`, data)
}

export function deleteIncomeExpense(id) {
  return request.delete(`/finance/income-expense/${id}`)
}

export function batchReimburse(ids) {
  return request.post('/finance/income-expense/batch-reimburse', { ids })
}

// ==================== 报销管理 ====================

export function getReimbursementList(params) {
  return request.get('/finance/reimbursement/list', { params })
}

export function getReimbursementDetail(id) {
  return request.get(`/finance/reimbursement/${id}`)
}

export function createReimbursement(data) {
  return request.post('/finance/reimbursement', data)
}

export function updateReimbursement(id, data) {
  return request.put(`/finance/reimbursement/${id}`, data)
}

export function deleteReimbursement(id) {
  return request.delete(`/finance/reimbursement/${id}`)
}

export function confirmPayment(id) {
  return request.post(`/finance/reimbursement/${id}/confirm-payment`)
}

// ==================== 文件上传 ====================

export function uploadReceipts(formData) {
  return request.post('/finance/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}
