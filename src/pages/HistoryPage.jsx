import { useState, useEffect } from 'react'
import { getHistory } from '../db'

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('ja-JP', { month: 'long', day: 'numeric', weekday: 'short' })
}

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })
}

export default function HistoryPage() {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getHistory(200).then(data => {
      setHistory(data)
      setLoading(false)
    })
  }, [])

  if (loading) return <div className="p-4 text-center text-gray-400 pt-10">読み込み中...</div>

  if (history.length === 0) {
    return (
      <div className="p-4 text-center mt-10">
        <div className="text-6xl mb-3">📋</div>
        <p className="text-gray-500">履歴がありません</p>
      </div>
    )
  }

  // 日付でグループ化
  const groups = {}
  history.forEach(item => {
    const key = formatDate(item.createdAt)
    if (!groups[key]) groups[key] = []
    groups[key].push(item)
  })

  return (
    <div className="p-4 max-w-md mx-auto">
      {Object.entries(groups).map(([date, items]) => (
        <div key={date} className="mb-5">
          <h2 className="text-sm font-medium text-gray-400 mb-2 sticky top-0 bg-orange-50 py-1">
            {date}
          </h2>
          <div className="flex flex-col gap-2">
            {items.map((item, i) => (
              <div key={i} className="bg-white rounded-xl px-4 py-3 flex items-center gap-3 shadow-sm border border-gray-100">
                <span className="text-xl flex-shrink-0">
                  {item.type === 'add' ? '➕' : '📤'}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{item.productName}</p>
                  <p className="text-xs text-gray-400">
                    {item.type === 'add' ? 'ストック追加' : '消費'} ×{item.quantity}
                  </p>
                </div>
                <span className="text-xs text-gray-400 flex-shrink-0">{formatTime(item.createdAt)}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
