import { useState, useEffect } from 'react'
import { getAllProducts, updateStock, toggleFavorite } from '../db'

function ProductCard({ product, highlight, onStockChange, onToggleFavorite }) {
  return (
    <div className={`rounded-xl p-4 shadow-sm border ${
      highlight === 'danger' ? 'bg-red-50 border-red-200' :
      highlight === 'warning' ? 'bg-yellow-50 border-yellow-200' :
      'bg-white border-gray-100'
    }`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-gray-800 leading-tight">{product.name}</h3>
          {product.maker && <p className="text-xs text-gray-400 mt-0.5">{product.maker}</p>}
        </div>
        <button
          onClick={() => onToggleFavorite(product.barcode)}
          className="text-2xl flex-shrink-0"
          aria-label="お気に入り解除"
        >
          ⭐
        </button>
      </div>

      <div className="flex items-center justify-between mt-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => onStockChange(product.barcode, 'consume')}
            disabled={product.currentStock === 0}
            className="w-10 h-10 bg-white rounded-full text-xl font-bold text-gray-600 border border-gray-200 flex items-center justify-center active:bg-gray-100 disabled:opacity-30"
          >
            −
          </button>
          <span className={`w-10 text-center font-bold text-xl ${
            highlight === 'danger' ? 'text-red-600' :
            highlight === 'warning' ? 'text-yellow-600' : 'text-gray-800'
          }`}>
            {product.currentStock}
          </span>
          <button
            onClick={() => onStockChange(product.barcode, 'add')}
            className="w-10 h-10 bg-orange-500 rounded-full text-xl font-bold text-white flex items-center justify-center active:bg-orange-600"
          >
            ＋
          </button>
        </div>

        {highlight === 'danger' && (
          <span className="bg-red-500 text-white text-sm px-3 py-1 rounded-full font-bold">在庫なし！</span>
        )}
        {highlight === 'warning' && (
          <span className="bg-yellow-500 text-white text-sm px-3 py-1 rounded-full font-bold">残り少ない</span>
        )}
      </div>
    </div>
  )
}

export default function FavoritesPage({ onUpdate, onAlertCount }) {
  const [favorites, setFavorites] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    const all = await getAllProducts()
    const favs = all.filter(p => p.isFavorite)
    favs.sort((a, b) => {
      if (a.currentStock === 0 && b.currentStock > 0) return -1
      if (a.currentStock > 0 && b.currentStock === 0) return 1
      const aLow = a.currentStock <= a.minStock
      const bLow = b.currentStock <= b.minStock
      if (aLow && !bLow) return -1
      if (!aLow && bLow) return 1
      return a.name.localeCompare(b.name, 'ja')
    })
    setFavorites(favs)
    onAlertCount(favs.filter(p => p.currentStock === 0).length)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const handleStockChange = async (barcode, type) => {
    await updateStock(barcode, type)
    load()
    onUpdate()
  }

  const handleToggleFavorite = async (barcode) => {
    await toggleFavorite(barcode)
    load()
    onUpdate()
  }

  if (loading) return <div className="p-4 text-center text-gray-400 pt-10">読み込み中...</div>

  if (favorites.length === 0) {
    return (
      <div className="p-4 text-center mt-10">
        <div className="text-6xl mb-3">⭐</div>
        <p className="text-gray-500 font-medium">お気に入りがありません</p>
        <p className="text-sm text-gray-400 mt-2">
          ストック一覧で ☆ をタップして<br />お気に入りに追加できます
        </p>
      </div>
    )
  }

  const outOfStock = favorites.filter(p => p.currentStock === 0)
  const lowStock = favorites.filter(p => p.currentStock > 0 && p.currentStock <= p.minStock)
  const normal = favorites.filter(p => p.currentStock > p.minStock)

  return (
    <div className="p-4 max-w-md mx-auto flex flex-col gap-5">

      {/* 在庫切れアラート */}
      {outOfStock.length > 0 && (
        <section>
          <div className="bg-red-500 text-white rounded-xl p-4 mb-3 flex items-center gap-3">
            <span className="text-3xl">🚨</span>
            <div>
              <p className="font-bold text-base">在庫切れのお気に入り</p>
              <p className="text-sm opacity-90">{outOfStock.length}品が在庫なしです — 補充が必要です</p>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            {outOfStock.map(p => (
              <ProductCard key={p.barcode} product={p} highlight="danger"
                onStockChange={handleStockChange} onToggleFavorite={handleToggleFavorite} />
            ))}
          </div>
        </section>
      )}

      {/* 残り少ない警告 */}
      {lowStock.length > 0 && (
        <section>
          <div className="bg-yellow-400 text-yellow-900 rounded-xl p-4 mb-3 flex items-center gap-3">
            <span className="text-3xl">⚠️</span>
            <div>
              <p className="font-bold text-base">残り少ないお気に入り</p>
              <p className="text-sm opacity-80">{lowStock.length}品の在庫が少なくなっています</p>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            {lowStock.map(p => (
              <ProductCard key={p.barcode} product={p} highlight="warning"
                onStockChange={handleStockChange} onToggleFavorite={handleToggleFavorite} />
            ))}
          </div>
        </section>
      )}

      {/* 在庫あり */}
      {normal.length > 0 && (
        <section>
          {(outOfStock.length > 0 || lowStock.length > 0) && (
            <p className="text-sm font-medium text-gray-400 mb-2">在庫あり</p>
          )}
          <div className="flex flex-col gap-3">
            {normal.map(p => (
              <ProductCard key={p.barcode} product={p} highlight="normal"
                onStockChange={handleStockChange} onToggleFavorite={handleToggleFavorite} />
            ))}
          </div>
        </section>
      )}

    </div>
  )
}
