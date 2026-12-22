import { useCallback, useEffect, useState } from "react"

const operators = { "+": "+", "-": "−", "*": "×", "/": "÷" }
const keys = ["AC", "⌫", "%", "/", "7", "8", "9", "*", "4", "5", "6", "-", "1", "2", "3", "+", "±", "0", ".", "="]

export default function App() {
  const [display, setDisplay] = useState("0")
  const [stored, setStored] = useState(null)
  const [operator, setOperator] = useState(null)
  const [fresh, setFresh] = useState(false)
  const [history, setHistory] = useState([])
  const [error, setError] = useState("")

  const loadHistory = useCallback(async () => {
    try {
      const response = await fetch("/api/history")
      if (response.ok) setHistory(await response.json())
    } catch {
      setHistory([])
    }
  }, [])

  useEffect(() => { loadHistory() }, [loadHistory])

  const runCalculation = useCallback(async (a, b, op) => {
    setError("")
    try {
      const response = await fetch("/api/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ a, b, operator: op }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Calculation failed.")
      setDisplay(String(data.result))
      setStored(null)
      setOperator(null)
      setFresh(true)
      loadHistory()
    } catch (err) {
      setError(err.message || "Could not reach the calculator API.")
    }
  }, [loadHistory])

  const press = useCallback((key) => {
    setError("")
    if (key === "AC") {
      setDisplay("0"); setStored(null); setOperator(null); setFresh(false); return
    }
    if (key === "⌫") {
      if (!fresh) setDisplay((value) => value.length > 1 ? value.slice(0, -1) : "0")
      return
    }
    if (key === "±") {
      setDisplay((value) => value === "0" ? value : String(-Number(value))); return
    }
    if (key === "%") {
      setDisplay((value) => String(Number(value) / 100)); return
    }
    if (key === ".") {
      if (fresh) { setDisplay("0."); setFresh(false) }
      else setDisplay((value) => value.includes(".") ? value : `${value}.`)
      return
    }
    if (key in operators) {
      setStored(Number(display)); setOperator(key); setFresh(true); return
    }
    if (key === "=") {
      if (operator !== null && stored !== null) runCalculation(stored, Number(display), operator)
      return
    }
    if (/^\d$/.test(key)) {
      setDisplay((value) => fresh || value === "0" ? key : value.length < 14 ? `${value}${key}` : value)
      setFresh(false)
    }
  }, [display, fresh, operator, runCalculation, stored])

  useEffect(() => {
    const handleKey = (event) => {
      if (/^\d$/.test(event.key) || ["+", "-", "*", "/", ".", "%"].includes(event.key)) {
        event.preventDefault(); press(event.key)
      } else if (event.key === "Enter" || event.key === "=") {
        event.preventDefault(); press("=")
      } else if (event.key === "Backspace") press("⌫")
      else if (event.key === "Escape") press("AC")
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [press])

  const clearHistory = async () => {
    try {
      const response = await fetch("/api/history", { method: "DELETE" })
      if (!response.ok) throw new Error("Could not clear history.")
      setHistory([]); setError("")
    } catch (err) { setError(err.message) }
  }

  return (
    <main className="page-shell">
      <header className="topbar"><span className="brand-mark">＋</span><span>CALC / 01</span><span className="topbar-note">A little clarity, calculated.</span></header>
      <div className="workspace">
        <section className="calculator card">
          <div className="section-label"><span>STANDARD</span><span className="status-dot" /> READY</div>
          <div className="display" aria-live="polite">
            <div className="expression">{stored !== null && operator ? `${stored} ${operators[operator]}` : "&nbsp;"}</div>
            <output>{display}</output>
          </div>
          {error && <p className="error-message" role="alert">{error}</p>}
          <div className="keypad">
            {keys.map((key) => <button key={key} onClick={() => press(key)} className={`key ${["AC", "⌫", "%"].includes(key) ? "key-muted" : ""} ${key in operators || key === "=" ? "key-accent" : ""} ${key === "=" ? "key-equals" : ""}`} aria-label={key === "⌫" ? "Backspace" : key === "*" ? "Multiply" : key === "/" ? "Divide" : key === "=" ? "Equals" : key}>
              {operators[key] || key}
            </button>)}
          </div>
          <p className="keyboard-hint">KEYBOARD READY <span>·</span> ESC TO CLEAR</p>
        </section>
        <aside className="history card">
          <div className="history-heading"><div><div className="section-label">YOUR RECENT WORK</div><h2>History</h2></div><button className="clear-button" onClick={clearHistory} disabled={!history.length}>CLEAR</button></div>
          {history.length ? <ul>{history.map((item, index) => <li key={item._id || `${item.createdAt}-${index}`}>
            <span className="history-equation">{item.a} {operators[item.operator] || item.operator} {item.b}</span><span className="history-result">{item.result}</span>
          </li>)}</ul> : <div className="empty-history"><span className="empty-icon">∑</span><p>Your calculations will<br />show up here.</p></div>}
          <div className="history-footer">{history.length} / 20 ENTRIES</div>
        </aside>
      </div>
      <footer>MADE FOR THE MOMENT <span>•</span> YOUR HISTORY STAYS LOCAL TO THIS APP</footer>
    </main>
  )
}
