import { useState, useEffect, useRef } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { getProduct, saveProduct, updateStock, lookupBarcode } from '../db'

const SCANNER_ID = 'html5-qrcode-scanner'

export default function ScanPage({ onUpdate }) {
  const [phase, setPhase] = useState('idle') // idle | scanning | action | newProduct | success
  const [scannedBarcode, setScannedBarcode] = useState('')
  const [product, setProduct] = useState(null)
  const [newName, setNewName] = useState('')
  const [newMaker, setNewMaker] = useState('')
  const [lastAction, setLastAction] = useState(null)
  const [error, setError] = useState('')

  const scannerRef = useRef(null)
  const activeRef = useRef(false)

  const stopScanner = () => {
    activeRef.current = false
    if (scannerRef.current) {
      scannerRef.current.stop().catch(() => {})
      scannerRef.current = null
    }
  }

  useEffect(() => {
    if (phase !== 'scanning') return

    let scanner
    activeRef.current = true

    // setTimeout でDOMが確実に描画されてから初期化
    const timer = setTimeout(async () => {
      if (!activeRef.current) return

      scanner = new Html5Qrcode(SCANNER_ID)
      scannerRef.current = scanner

      try {
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 100 } },
          async (decodedText) => {
            if (!activeRef.current) return
            activeRef.current = false

            try { await scanner.stop() } catch {}
            scannerRef.current = null

            if (navigator.vibrate) navigator.vibrate(100)
            setScannedBarcode(decodedText)

            const existing = await getProduct(decodedText)
            if (existing) {
              setProduct(existing)
              setPhase('action')
            } else {
              const info = await lookupBarcode(decodedText)
              setNewName(info?.name || '')
              setNewMaker(info?.maker || '')
              setPhase('newProduct')
            }
          },
          () => {}
        )
      } catch {
        if (activeRef.current) {
          setError('カメラを起動できませんでした。\nカメラの使用を許可してください。')
          setPhase('idle')
        }
      }
    }, 150)

    return () => {
      clearTimeout(timer)
      activeRef.current = false
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {})
        scannerRef.current = null
      }
    }
  }, [phase])

  const handleAction = async (actionType) => {
    await updateStock(scannedBarcode, actionType)
    const updated = await getProduct(scannedBarcode)
    setProduct(updated)
    setLastAction(actionType)
    setPhase('success')
    onUpdate()
  }

  const handleRegisterAndAction = async (actionType) => {
    if (!newName.trim()) {
      setError('商品名を入力してください')
      return
    }
    setError('')
    await saveProduct({ barcode: scannedBarcode, name: newName.trim(), maker: newMaker.trim() })
    const updated = await updateStock(scannedBarcode, actionType)
    setProduct(updated)
    setLastAction(actionType)
    setPhase('success')
    onUpdate()
  }

  const handleReset = () => {
    stopScanner()
    setPhase('idle')
    setScannedBarcode('')
    setProduct(null)
    setNewName('')
    setNewMaker('')
    setLastAction(null)
    setError('')
  }

  return (
    <div className="p-4 max-w-md mx-auto">

      {/* アイドル */}
      {phase === 'idle' && (
        <div className="flex flex-col items-center justify-center gap-5 pt-10">
          {error && (
            <div className="bg-red-100 text-red-700 rounded-xl p-3 text-sm w-full whitespace-pre-line">
              {error}
            </div>
          )}
          <div className="text-7xl">📷</div>
          <p className="text-gray-500 text-center">バーコードをスキャンして<br />ストックを管理しましょう</p>
          <button
            onClick={() => { setError(''); setPhase('scanning') }}
            className="bg-orange-500 text-white px-10 py-4 rounded-full text-lg font-bold shadow-lg active:bg-orange-600"
          >
            スキャン開始
          </button>
        </div>
      )}

      {/* スキャン中 */}
      {phase === 'scanning' && (
        <div>
          <p className="text-center text-gray-500 mb-3 text-sm">バーコードをカメラに向けてください</p>
          <div id={SCANNER_ID} className="w-full rounded-xl overflow-hidden" />
          <button
            onClick={handleReset}
            className="mt-4 w-full bg-gray-100 text-gray-600 py-3 rounded-xl font-medium"
          >
            キャンセル
          </button>
        </div>
      )}

      {/* 既存商品のアクション選択 */}
      {phase === 'action' && product && (
        <div className="flex flex-col gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-orange-100">
            <p className="text-xs text-gray-400 mb-1">バーコード: {scannedBarcode}</p>
            <h2 className="text-lg font-bold text-gray-800">{product.name}</h2>
            {product.maker && <p className="text-sm text-gray-400">{product.maker}</p>}
            <div className="mt-2 flex items-center gap-2">
              <span className="text-sm text-gray-500">現在の在庫:</span>
              <span className="text-2xl font-bold text-orange-500">{product.currentStock}個</span>
            </div>
          </div>

          <button
            onClick={() => handleAction('add')}
            className="bg-green-500 text-white py-4 rounded-xl text-lg font-bold shadow-sm active:bg-green-600"
          >
            ➕ ストックに追加
          </button>
          <button
            onClick={() => handleAction('consume')}
            className="bg-orange-500 text-white py-4 rounded-xl text-lg font-bold shadow-sm active:bg-orange-600"
          >
            ✅ 使った（消費）
          </button>
          <button onClick={handleReset} className="bg-gray-100 text-gray-600 py-3 rounded-xl">
            キャンセル
          </button>
        </div>
      )}

      {/* 新商品登録 */}
      {phase === 'newProduct' && (
        <div className="flex flex-col gap-4">
          <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
            <p className="text-sm font-medium text-orange-700">新しい商品です</p>
            <p className="text-xs text-gray-400 mt-0.5">バーコード: {scannedBarcode}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              商品名 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={newName}
              onChange={e => { setNewName(e.target.value); setError('') }}
              placeholder="例: 和光堂 豆腐とほうれん草"
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-orange-300"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">メーカー（任意）</label>
            <input
              type="text"
              value={newMaker}
              onChange={e => setNewMaker(e.target.value)}
              placeholder="例: 和光堂"
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-orange-300"
            />
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button
            onClick={() => handleRegisterAndAction('add')}
            className="bg-green-500 text-white py-4 rounded-xl text-lg font-bold shadow-sm active:bg-green-600"
          >
            ➕ 登録してストックに追加
          </button>
          <button
            onClick={() => handleRegisterAndAction('consume')}
            className="bg-orange-500 text-white py-4 rounded-xl text-lg font-bold shadow-sm active:bg-orange-600"
          >
            ✅ 登録して消費として記録
          </button>
          <button onClick={handleReset} className="bg-gray-100 text-gray-600 py-3 rounded-xl">
            キャンセル
          </button>
        </div>
      )}

      {/* 完了 */}
      {phase === 'success' && product && (
        <div className="flex flex-col items-center gap-5 pt-10">
          <div className="text-7xl">{lastAction === 'add' ? '✅' : '📤'}</div>
          <h2 className="text-xl font-bold text-gray-800">
            {lastAction === 'add' ? 'ストックに追加しました！' : '消費を記録しました！'}
          </h2>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-orange-100 w-full text-center">
            <p className="font-medium text-gray-800">{product.name}</p>
            <p className="text-sm text-gray-400 mt-1">
              現在の在庫: <span className="font-bold text-orange-500 text-lg">{product.currentStock}個</span>
            </p>
            {product.isFavorite && product.currentStock === 0 && (
              <p className="text-red-500 text-sm font-medium mt-2">⭐ お気に入りの在庫がなくなりました</p>
            )}
          </div>
          <button
            onClick={handleReset}
            className="bg-orange-500 text-white px-10 py-4 rounded-full text-lg font-bold shadow-lg active:bg-orange-600"
          >
            続けてスキャン
          </button>
        </div>
      )}

    </div>
  )
}
