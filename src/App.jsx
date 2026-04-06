import { useState } from 'react'
import ScanPage from './pages/ScanPage'
import StockPage from './pages/StockPage'
import FavoritesPage from './pages/FavoritesPage'
import HistoryPage from './pages/HistoryPage'

const tabs = [
  { id: 'scan', label: 'スキャン', icon: '📷' },
  { id: 'stock', label: 'ストック', icon: '📦' },
  { id: 'favorites', label: 'お気に入り', icon: '⭐' },
  { id: 'history', label: '履歴', icon: '📋' },
]

export default function App() {
  const [activeTab, setActiveTab] = useState('scan')
  const [refreshKey, setRefreshKey] = useState(0)
  const [favAlertCount, setFavAlertCount] = useState(0)

  const refresh = () => setRefreshKey(k => k + 1)

  return (
    <div className="min-h-screen bg-orange-50 flex flex-col">
      {/* ヘッダー */}
      <header className="bg-orange-500 text-white px-4 py-3 shadow-md flex-shrink-0">
        <h1 className="text-lg font-bold">🍼 離乳食ストック管理</h1>
      </header>

      {/* ページコンテンツ */}
      <main className="flex-1 overflow-y-auto pb-20">
        {activeTab === 'scan' && <ScanPage onUpdate={refresh} />}
        {activeTab === 'stock' && <StockPage key={refreshKey} onUpdate={refresh} />}
        {activeTab === 'favorites' && (
          <FavoritesPage key={refreshKey} onUpdate={refresh} onAlertCount={setFavAlertCount} />
        )}
        {activeTab === 'history' && <HistoryPage key={refreshKey} />}
      </main>

      {/* ボトムナビゲーション */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex z-10">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 flex flex-col items-center justify-center py-2 text-xs relative
              ${activeTab === tab.id ? 'text-orange-500' : 'text-gray-400'}`}
          >
            <span className="text-2xl">{tab.icon}</span>
            <span className="mt-0.5">{tab.label}</span>
            {tab.id === 'favorites' && favAlertCount > 0 && (
              <span className="absolute top-1 right-1/4 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold leading-none">
                {favAlertCount}
              </span>
            )}
          </button>
        ))}
      </nav>
    </div>
  )
}
