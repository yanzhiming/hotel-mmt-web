/**
 * IndexedDB 工具 — 用于持久化分析历史记录
 */
const DB_NAME = 'appealHistoryDB'
const STORE_NAME = 'history'
const DB_VERSION = 1

let dbPromise = null

function _open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = (event) => {
      const db = event.target.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' })
        store.createIndex('createdAt', 'createdAt', { unique: false })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

/** 获取 DB 实例（懒初始化 + 复用） */
function getDB() {
  if (!dbPromise) {
    dbPromise = _open()
  }
  return dbPromise
}

/** 添加一条记录 */
export async function addRecord(record) {
  const db = await getDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    store.add(record)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

/** 获取所有记录（按 createdAt 倒序） */
export async function getAllRecords() {
  const db = await getDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const store = tx.objectStore(STORE_NAME)
    const index = store.index('createdAt')
    const request = index.openCursor(null, 'prev') // 倒序
    const results = []
    request.onsuccess = () => {
      const cursor = request.result
      if (cursor) {
        results.push(cursor.value)
        cursor.continue()
      } else {
        resolve(results)
      }
    }
    request.onerror = () => reject(request.error)
  })
}

/** 删除一条记录 */
export async function removeRecord(id) {
  const db = await getDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    store.delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

/** 从 localStorage 迁移数据到 IndexedDB */
export async function migrateFromLocalStorage(key) {
  const raw = localStorage.getItem(key)
  if (!raw) return 0
  let records
  try {
    records = JSON.parse(raw)
  } catch {
    return 0
  }
  if (!Array.isArray(records) || records.length === 0) return 0

  // 补上 createdAt（旧数据可能没有）
  for (const r of records) {
    if (!r.createdAt) {
      r.createdAt = Date.now()
    }
  }

  let count = 0
  for (const r of records) {
    try {
      await addRecord(r)
      count++
    } catch (e) {
      // 主键冲突（已存在），跳过
      if (e.name !== 'ConstraintError') throw e
    }
  }

  // 迁移后清除 localStorage
  localStorage.removeItem(key)
  return count
}
