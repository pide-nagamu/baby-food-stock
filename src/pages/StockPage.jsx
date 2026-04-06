import { useState, useEffect } from 'react'
import { getAllProducts, updateStock, toggleFavorite, deleteProduct } from '../db'

export default function StockPage({ onUpdate }) {
  const [products, setProducts] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const load = async () => {
    const all = await getAllProducts()
    all.sort((a, b) => a.name.localeCompare(b.name, 'ja'))
    setProducts(all)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const handleToggleFavorite = async (barcode) => {
    await toggleFavorite(barcode)
    load()
    onUpdate()
  }

  const handleStockChange = async (barcode, type) => {
    await updateStock(barcode, type)
    load()
    onUpdate()
  }

  const handleDelete = async (barcode, name) => {
    if (window.confirm(`「${name}」を削除しますか？`)) {
      await deleteProduct(barcode)
      load()
      onUpdate()
    }
  }

  const filtered = products.filter(p =>
    p.name.includes(search) || p.maker.includes(search)
  )

  if (loading) return <div className="p-4 text-center text-gray-400 pt-10">読み込み中...</div>

  return (
    <div className="p-4 max-w-md mx-auto">
      <div className="mb-4">
        <input
          type="search"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="商品名で検索..."
          className="w-full border border-gray-200 rounded-xl px-4 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-orange-300"
        />
      </div>

      {filtered.length === 0 && (
        <div className="text-center text-gray-400 mt-10">
          <div className="text-5xl mb-3">📦</div>
          {products.length === 0
            ? <p>まだ商品がありません<br />スキャンして追加しましょう！</p>
            : <p>検索結果がありません</p>
          }
        </div>
      )}

      <div className="flex flex-col gap-3">
        {filtered.map(product => (
          <div
            key={product.barcode}
            className={`bg-white rounded-xl p-4 shadow-sm border ${
              product.currentStock === 0 ? 'border-red-200' : 'border-gray-100'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <h3 className="font-medium text-gray-800 leading-tight">{product.name}</h3>
                {product.maker && <p className="text-xs text-gray-400 mt-0.5">{product.maker}</p>}
              </div>
              <button
                onClick={() => handleToggleFavorite(product.barcode)}
                className="text-2xl flex-shrink-0 leading-none"
                aria-label={product.isFavorite ? 'お気に入り解除' : 'お気に入り登録'}
              >
                {product.isFavorite ? '⭐' : '☆'}
              </button>
            </div>

            <div className="flex items-center justify-between mt-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleStockChange(product.barcode, 'consume')}
                  disabled={product.currentStock === 0}
                  className="w-10 h-10 bg-gray-100 rounded-full text-xl font-bold text-gray-600 flex items-center justify-center active:bg-gray-200 disabled:opacity-30"
                >
                  −
                </button>
                <span className={`w-10 text-center font-bold text-xl ${
                  product.currentStock === 0 ? 'text-red-500' :
                  product.currentStock <= product.minStock ? 'text-yellow-600' : 'text-gray-800'
                }`}>
                  {product.currentStock}
                </span>
                <button
                  onClick={() => handleStockChange(product.barcode, 'add')}
                  className="w-10 h-10 bg-orange-500 rounded-full text-xl font-bold text-white flex items-center justify-center active:bg-orange-600"
                >
                  ＋
                </button>
              </div>

              <div className="flex items-center gap-2">
                {product.currentStock === 0 && (
                  <span className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded-full font-medium">在庫なし</span>
                )}
                {product.currentStock > 0 && product.currentStock <= product.minStock && (
                  <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full font-medium">残り少ない</span>
                )}
                <button
                  onClick={() => handleDelete(product.barcode, product.name)}
                  className="text-gray-300 text-lg active:text-gray-500 ml-1"
                  aria-label="削除"
                >
                  🗑
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
