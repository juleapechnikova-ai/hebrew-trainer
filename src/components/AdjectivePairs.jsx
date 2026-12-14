import { useState, useMemo } from 'react'
import { shuffle, recordWordError } from '../data/helpers'
import adjectivesData from '../data/adjectives.json'

const BATCH_SIZE = 6

function heForPair(adj) {
  const f = adj.forms
  return f.ms || f.fs || f.mp || f.fp || Object.values(f)[0]
}

function errorItem(adj) {
  return {
    lessonId: adj.lessonId,
    ru: adj.ru,
    he: heForPair(adj),
  }
}

export default function AdjectivePairs({ onBack }) {
  const pool = useMemo(() => shuffle([...adjectivesData]), [])
  const [batchIdx, setBatchIdx] = useState(0)

  const batch = useMemo(
    () => pool.slice(batchIdx * BATCH_SIZE, (batchIdx + 1) * BATCH_SIZE),
    [pool, batchIdx]
  )
  const totalBatches = Math.ceil(pool.length / BATCH_SIZE)

  const [leftItems] = useMemo(() => [shuffle(batch.map((it, i) => ({ text: it.ru, idx: i })))], [batch])
  const [rightItems] = useMemo(
    () => [shuffle(batch.map((it, i) => ({ text: heForPair(it), idx: i })))],
    [batch]
  )

  const [selectedLeft, setSelectedLeft] = useState(null)
  const [selectedRight, setSelectedRight] = useState(null)
  const [matched, setMatched] = useState(new Set())
  const [wrongFlash, setWrongFlash] = useState(null)

  function handleLeft(idx) {
    if (matched.has(idx)) return
    setSelectedLeft(idx)
    if (selectedRight !== null) tryMatch(idx, selectedRight)
  }

  function handleRight(idx) {
    if (matched.has(idx)) return
    setSelectedRight(idx)
    if (selectedLeft !== null) tryMatch(selectedLeft, idx)
  }

  function tryMatch(l, r) {
    if (l === r) {
      setMatched(prev => new Set([...prev, l]))
      setSelectedLeft(null)
      setSelectedRight(null)
    } else {
      recordWordError(errorItem(batch[l]))
      recordWordError(errorItem(batch[r]))
      setWrongFlash({ l, r })
      setTimeout(() => {
        setWrongFlash(null)
        setSelectedLeft(null)
        setSelectedRight(null)
      }, 600)
    }
  }

  const allMatched = matched.size === batch.length && batch.length > 0

  function nextBatch() {
    setBatchIdx(b => b + 1)
    setMatched(new Set())
    setSelectedLeft(null)
    setSelectedRight(null)
  }

  if (batchIdx >= totalBatches || !pool.length) {
    return (
      <div>
        <div className="header">
          <button className="back-btn" onClick={onBack}>←</button>
          <h2>Прилагательные — Пары</h2>
        </div>
        <div className="card result-card">
          <div style={{ fontSize: '3rem', marginBottom: 12 }}>🎉</div>
          <p style={{ fontSize: '1.1rem', fontWeight: 600 }}>Все пары найдены!</p>
          <div className="gap-12 mt-16">
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => {
                setBatchIdx(0)
                setMatched(new Set())
              }}
            >
              Начать заново
            </button>
            <button className="btn btn-secondary" type="button" onClick={onBack}>
              К режимам
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="header">
        <button className="back-btn" onClick={onBack}>←</button>
        <h2>Прилагательные — Пары</h2>
      </div>

      <p className="text-secondary text-sm mb-8">
        Соедините русское значение с формой м.р. ед. ч. на иврите (или первой доступной формой в карточке).
      </p>

      <div className="progress-text">
        Набор {batchIdx + 1} / {totalBatches} · Найдено {matched.size} / {batch.length}
      </div>

      <div className="pairs-container">
        {leftItems.map((left, rowIdx) => {
          const right = rightItems[rowIdx]
          let leftCls = 'pair-item'
          if (matched.has(left.idx)) leftCls += ' matched'
          else if (selectedLeft === left.idx) leftCls += ' selected'
          if (wrongFlash?.l === left.idx) leftCls += ' wrong-flash'

          let rightCls = 'pair-item he'
          if (matched.has(right.idx)) rightCls += ' matched'
          else if (selectedRight === right.idx) rightCls += ' selected'
          if (wrongFlash?.r === right.idx) rightCls += ' wrong-flash'

          return (
            <div className="pairs-row" key={rowIdx}>
              <div className={leftCls} onClick={() => handleLeft(left.idx)}>
                {left.text}
              </div>
              <div className={rightCls} onClick={() => handleRight(right.idx)}>
                {right.text}
              </div>
            </div>
          )
        })}
      </div>

      {allMatched && (
        <div className="mt-16">
          <button type="button" className="btn btn-primary" onClick={nextBatch}>
            Следующий набор →
          </button>
        </div>
      )}
    </div>
  )
}
