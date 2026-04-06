import { openDB } from 'idb'

const DB_NAME = 'baby-food-stock'
const DB_VERSION = 1

function getDB() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('products')) {
        const store = db.createObjectStore('products', { keyPath: 'barcode' })
        store.createIndex('isFavorite', 'isFavorite')
      }
      if (!db.objectStoreNames.contains('history')) {
        const store = db.createObjectStore('history', { keyPath: 'id', autoIncrement: true })
        store.createIndex('createdAt', 'createdAt')
      }
    },
  })
}

export async function getProduct(barcode) {
  const db = await getDB()
  return db.get('products', barcode)
}

export async function saveProduct(product) {
  const db = await getDB()
  const now = new Date().toISOString()
  const existing = await db.get('products', product.barcode)
  const updated = {
    barcode: product.barcode,
    name: product.name || '',
    maker: product.maker || '',
    isFavorite: product.isFavorite ?? existing?.isFavorite ?? false,
    minStock: product.minStock ?? existing?.minStock ?? 2,
    currentStock: product.currentStock ?? existing?.currentStock ?? 0,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  }
  await db.put('products', updated)
  return updated
}

export async function getAllProducts() {
  const db = await getDB()
  return db.getAll('products')
}

export async function updateStock(barcode, type, quantity = 1) {
  const db = await getDB()
  const product = await db.get('products', barcode)
  if (!product) throw new Error('Product not found')

  const delta = type === 'add' ? quantity : -quantity
  product.currentStock = Math.max(0, product.currentStock + delta)
  product.updatedAt = new Date().toISOString()

  await db.put('products', product)
  await db.add('history', {
    barcode,
    productName: product.name,
    type,
    quantity,
    createdAt: new Date().toISOString(),
  })

  return product
}

export async function toggleFavorite(barcode) {
  const db = await getDB()
  const product = await db.get('products', barcode)
  if (!product) return
  product.isFavorite = !product.isFavorite
  product.updatedAt = new Date().toISOString()
  await db.put('products', product)
  return product
}

export async function getHistory(limit = 200) {
  const db = await getDB()
  const all = await db.getAll('history')
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit)
}

export async function deleteProduct(barcode) {
  const db = await getDB()
  await db.delete('products', barcode)
}

async function fetchWithTimeout(url, ms = 4000) {
  const controller = new AbortController()
  const id = setTimeout(() => controller.abort(), ms)
  try {
    const res = await fetch(url, { signal: controller.signal })
    clearTimeout(id)
    return res
  } catch (e) {
    clearTimeout(id)
    throw e
  }
}

const RAKUTEN_APP_ID = 'c2c0e622-f3ae-4c6f-8993-368c3561247a'

export async function lookupBarcode(barcode) {
  // 1. 楽天商品検索（日本製品に最も強い）
  try {
    const res = await fetchWithTimeout(
      `https://app.rakuten.co.jp/services/api/IchibaItem/Search/20170706?format=json&keyword=${barcode}&applicationId=${RAKUTEN_APP_ID}&hits=1`
    )
    const data = await res.json()
    if (data.Items?.length > 0) {
      const item = data.Items[0].Item
      return {
        name: item.itemName || '',
        maker: '',
      }
    }
  } catch {
    // タイムアウト・ネットワークエラーは次へ
  }

  // 2. Open Food Facts（日本語名優先）
  try {
    const res = await fetchWithTimeout(
      `https://world.openfoodfacts.org/api/v2/product/${barcode}?fields=product_name,product_name_ja,brands`
    )
    const data = await res.json()
    if (data.status === 1 && data.product) {
      const name = data.product.product_name_ja || data.product.product_name || ''
      if (name) {
        return { name, maker: data.product.brands || '' }
      }
    }
  } catch {
    // タイムアウト・ネットワークエラーは次へ
  }

  // 3. UPCitemdb（登録不要・無料100回/日）
  try {
    const res = await fetchWithTimeout(
      `https://api.upcitemdb.com/prod/trial/lookup?upc=${barcode}`
    )
    const data = await res.json()
    if (data.code === 'OK' && data.items?.length > 0) {
      const item = data.items[0]
      return {
        name: item.title || '',
        maker: item.brand || '',
      }
    }
  } catch {
    // タイムアウト・ネットワークエラーは無視
  }

  return null
}
