import { useState, useEffect } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine
} from "recharts";

const API = "https://stock-predictor-backend-ohb8.onrender.com";

const STOCK_COLORS = {
  AAPL: "#34d399", GOOGL: "#60a5fa", TSLA: "#f87171",
  MSFT: "#a78bfa", AMZN: "#fbbf24", NVDA: "#22d3ee", META: "#fb923c"
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "#0d0d1a", border: "1px solid #1e2040",
      borderRadius: 8, padding: "10px 14px",
      fontFamily: "monospace", fontSize: 12
    }}>
      <p style={{ color: "#555", marginBottom: 4 }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color, margin: "2px 0" }}>
          {p.name}: <b>${Number(p.value).toFixed(2)}</b>
        </p>
      ))}
    </div>
  );
};

function MetricCard({ label, value, unit = "", color = "#60a5fa" }) {
  return (
    <div style={{
      background: "#0a0a18", border: "1px solid #1a1a30",
      borderRadius: 10, padding: "14px 16px", flex: 1
    }}>
      <p style={{ fontSize: 9, color: "#334", letterSpacing: "0.14em", marginBottom: 6 }}>{label}</p>
      <p style={{ fontSize: 22, fontWeight: 700, color, fontFamily: "monospace" }}>
        {value}<span style={{ fontSize: 12, color: "#445", marginLeft: 3 }}>{unit}</span>
      </p>
    </div>
  );
}

export default function App() {
  const [stocks, setStocks] = useState([]);
  const [selected, setSelected] = useState("AAPL");
  const [forecastDays, setForecastDays] = useState(14);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [backendOnline, setBackendOnline] = useState(null);

  useEffect(() => {
    fetch(`${API}/`)
      .then(r => r.json())
      .then(() => setBackendOnline(true))
      .catch(() => setBackendOnline(false));

    fetch(`${API}/stocks`)
      .then(r => r.json())
      .then(d => setStocks(d.stocks || []))
      .catch(() => {});
  }, []);

  const runPredict = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`${API}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symbol: selected, forecast_days: forecastDays, lookback: 60 }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Prediction failed");
      }
      const data = await res.json();
      setResult(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const color = STOCK_COLORS[selected] || "#60a5fa";

  const chartData = result ? [
    ...result.historical.slice(-60).map(d => ({ date: d.date.slice(5), actual: d.price })),
    ...result.predictions.map(d => ({ date: d.date.slice(5), predicted: d.predicted })),
  ] : [];

  const lastActual = result?.historical?.at(-1);
  const lastPred = result?.predictions?.at(-1);
  const totalChange = lastActual && lastPred
    ? ((lastPred.predicted - lastActual.price) / lastActual.price * 100).toFixed(2)
    : null;

  return (
    <div style={{
      minHeight: "100vh", background: "#060610",
      color: "#c8d0f0", fontFamily: "'JetBrains Mono', monospace", padding: "0"
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;600;700&family=Space+Grotesk:wght@400;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: #1e2040; border-radius: 2px; }
        .stock-chip { transition: all 0.18s; cursor: pointer; }
        .stock-chip:hover { transform: translateY(-2px); }
        .run-btn { transition: all 0.25s; cursor: pointer; }
        .run-btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 0 28px rgba(96,165,250,0.4); }
        .run-btn:disabled { opacity: 0.5; cursor: not-allowed; }
      `}</style>

      {/* Header */}
      <div style={{
        padding: "18px 32px", borderBottom: "1px solid #0e0e20",
        display: "flex", justifyContent: "space-between", alignItems: "center",
        background: "rgba(255,255,255,0.01)"
      }}>
        <div>
          <h1 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 20, fontWeight: 800, color: "#fff" }}>
            <span style={{ color }}>LSTM</span> Stock Predictor
          </h1>
          <p style={{ fontSize: 9, color: "#334", letterSpacing: "0.15em", marginTop: 2 }}>
            REAL DATA · TENSORFLOW · FASTAPI · YFINANCE
          </p>
        </div>
        <div style={{ display: "flex", gap: 20, fontSize: 10 }}>
          <span>
            Backend:{" "}
            <span style={{ color: backendOnline === null ? "#888" : backendOnline ? "#34d399" : "#f87171" }}>
              {backendOnline === null ? "checking..." : backendOnline ? "● ONLINE" : "● OFFLINE"}
            </span>
          </span>
          <span style={{ color: "#334" }}>Model: <span style={{ color: "#a78bfa" }}>LSTM 3-Layer</span></span>
        </div>
      </div>

      <div style={{ padding: "24px 32px", maxWidth: 1300, margin: "0 auto" }}>

        {/* Stock Selector */}
        <div style={{ marginBottom: 20 }}>
          <p style={{ fontSize: 9, color: "#334", letterSpacing: "0.14em", marginBottom: 10 }}>SELECT TICKER</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {(stocks.length ? stocks : [
              { symbol: "AAPL" }, { symbol: "GOOGL" }, { symbol: "TSLA" },
              { symbol: "MSFT" }, { symbol: "AMZN" }, { symbol: "NVDA" }, { symbol: "META" }
            ]).map(s => {
              const c = STOCK_COLORS[s.symbol] || "#60a5fa";
              const active = selected === s.symbol;
              return (
                <button key={s.symbol} className="stock-chip"
                  onClick={() => { setSelected(s.symbol); setResult(null); setError(null); }}
                  style={{
                    padding: "7px 16px", borderRadius: 6, fontFamily: "monospace", fontSize: 12,
                    border: active ? `1px solid ${c}` : "1px solid #12122a",
                    background: active ? `${c}18` : "#0a0a18",
                    color: active ? c : "#445",
                    fontWeight: active ? 700 : 400,
                    boxShadow: active ? `0 0 14px ${c}28` : "none",
                  }}
                >
                  {s.symbol}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 20 }}>

          {/* Chart Area */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

            {/* Metric Cards */}
            {result && (
              <div style={{ display: "flex", gap: 10 }}>
                <MetricCard label="CURRENT PRICE" value={`$${lastActual?.price?.toFixed(2)}`} color={color} />
                <MetricCard label="PREDICTED (LAST DAY)" value={`$${lastPred?.predicted?.toFixed(2)}`}
                  color={totalChange > 0 ? "#34d399" : "#f87171"} />
                <MetricCard label={`${forecastDays}D CHANGE`}
                  value={totalChange !== null ? `${totalChange > 0 ? "+" : ""}${totalChange}` : "—"}
                  unit="%" color={totalChange > 0 ? "#34d399" : "#f87171"} />
                <MetricCard label="MODEL RMSE" value={`$${result.metrics.rmse}`} color="#a78bfa" />
                <MetricCard label="MAPE" value={result.metrics.mape} unit="%" color="#fbbf24" />
              </div>
            )}

            {/* Chart */}
            <div style={{
              background: "#08081a", border: "1px solid #0e0e22",
              borderRadius: 12, padding: 20, minHeight: 320
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <div>
                  <p style={{ fontSize: 11, color: "#fff", fontWeight: 600 }}>{selected} · Price Chart</p>
                  <p style={{ fontSize: 9, color: "#334", marginTop: 2 }}>
                    {result ? `${result.historical.length} historical days + ${forecastDays}d forecast` : "Run model to see predictions"}
                  </p>
                </div>
                {result && (
                  <div style={{ display: "flex", gap: 14, fontSize: 10 }}>
                    <span style={{ color }}>━ Actual</span>
                    <span style={{ color: "#f87171" }}>┅ Predicted</span>
                  </div>
                )}
              </div>

              {!result && !loading && (
                <div style={{ height: 260, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <p style={{ color: "#223", fontSize: 12 }}>← Configure and run the model to see chart</p>
                </div>
              )}

              {loading && (
                <div style={{ height: 260, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12 }}>
                  <div style={{ fontSize: 28 }}>⚙</div>
                  <p style={{ color: "#445", fontSize: 11 }}>Training LSTM model on real {selected} data...</p>
                  <p style={{ color: "#334", fontSize: 10 }}>Fetching from Yahoo Finance → Scaling → Training → Forecasting</p>
                </div>
              )}

              {result && (
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#0e0e22" />
                    <XAxis dataKey="date" tick={{ fill: "#334", fontSize: 9, fontFamily: "monospace" }} interval={9} />
                    <YAxis tick={{ fill: "#334", fontSize: 9, fontFamily: "monospace" }}
                      tickFormatter={v => `$${v}`} domain={['auto', 'auto']} />
                    <Tooltip content={<CustomTooltip />} />
                    <Line type="monotone" dataKey="actual" stroke={color} strokeWidth={2} dot={false} name="Actual" />
                    <Line type="monotone" dataKey="predicted" stroke="#f87171"
                      strokeWidth={2} strokeDasharray="5 3" dot={{ r: 2, fill: "#f87171" }} name="Predicted" />
                    {lastActual && (
                      <ReferenceLine x={lastActual.date.slice(5)} stroke="#1e1e38" strokeDasharray="4 4"
                        label={{ value: "TODAY", fill: "#334", fontSize: 9 }} />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Forecast Table */}
            {result?.predictions?.length > 0 && (
              <div style={{
                background: "#08081a", border: "1px solid #0e0e22",
                borderRadius: 12, padding: "16px 20px"
              }}>
                <p style={{ fontSize: 9, color: "#334", letterSpacing: "0.14em", marginBottom: 12 }}>DAILY FORECAST</p>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 8 }}>
                  {result.predictions.map((p, i) => {
                    const prev = i === 0 ? lastActual?.price : result.predictions[i - 1].predicted;
                    const chg = prev ? ((p.predicted - prev) / prev * 100) : 0;
                    return (
                      <div key={i} style={{
                        background: "#0a0a1c", border: "1px solid #12122a",
                        borderRadius: 8, padding: "8px 12px"
                      }}>
                        <p style={{ fontSize: 9, color: "#334", marginBottom: 4 }}>+{i + 1}d · {p.date.slice(5)}</p>
                        <p style={{ fontSize: 14, fontWeight: 700, color: "#c8d0f0" }}>${p.predicted.toFixed(2)}</p>
                        <p style={{ fontSize: 10, color: chg >= 0 ? "#34d399" : "#f87171", marginTop: 2 }}>
                          {chg >= 0 ? "▲" : "▼"} {Math.abs(chg).toFixed(2)}%
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

            {/* Config Panel */}
            <div style={{
              background: "#08081a", border: "1px solid #0e0e22",
              borderRadius: 12, padding: "18px"
            }}>
              <p style={{ fontSize: 9, color: "#334", letterSpacing: "0.14em", marginBottom: 16 }}>MODEL CONFIG</p>

              {/* Slider */}
              <div style={{ marginBottom: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <p style={{ fontSize: 10, color: "#778" }}>Forecast Horizon</p>
                  <p style={{ fontSize: 10, color, fontWeight: 700 }}>{forecastDays} days</p>
                </div>
                <input type="range" min={5} max={30} value={forecastDays}
                  onChange={e => setForecastDays(+e.target.value)}
                  style={{ width: "100%", accentColor: color, cursor: "pointer" }} />
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9, color: "#223", marginTop: 4 }}>
                  <span>5d</span><span>30d</span>
                </div>
              </div>

              {/* Architecture */}
              {[
                ["Architecture", "LSTM (3 layers)"],
                ["Layer Units", "128 → 64 → 32"],
                ["Dense Layers", "16 → 1"],
                ["Dropout", "0.2 each layer"],
                ["Optimizer", "Adam"],
                ["Loss Function", "Huber"],
                ["Lookback Window", "60 days"],
                ["Data Source", "Yahoo Finance"],
                ["Training Split", "85% / 15%"],
                ["Max Epochs", "30 (EarlyStopping)"],
              ].map(([k, v]) => (
                <div key={k} style={{
                  display: "flex", justifyContent: "space-between",
                  padding: "5px 0", borderBottom: "1px solid #0e0e22",
                  fontSize: 10
                }}>
                  <span style={{ color: "#445" }}>{k}</span>
                  <span style={{ color: "#889" }}>{v}</span>
                </div>
              ))}

              <button className="run-btn" onClick={runPredict} disabled={loading || !backendOnline}
                style={{
                  width: "100%", marginTop: 16, padding: "12px",
                  background: `linear-gradient(135deg, ${color}cc, #1a1aff)`,
                  border: "none", borderRadius: 8, color: "#fff",
                  fontSize: 12, fontFamily: "monospace", fontWeight: 700,
                  letterSpacing: "0.08em",
                }}>
                {loading ? "⚙ TRAINING..." : "▶ RUN LSTM MODEL"}
              </button>

              {!backendOnline && (
                <p style={{ fontSize: 10, color: "#f87171", marginTop: 10, textAlign: "center" }}>
                  ⚠ Backend offline. Start FastAPI server first.
                </p>
              )}
            </div>

            {/* Model Metrics */}
            {result?.metrics && (
              <div style={{
                background: "#08081a", border: "1px solid #0e0e22",
                borderRadius: 12, padding: "16px 18px"
              }}>
                <p style={{ fontSize: 9, color: "#334", letterSpacing: "0.14em", marginBottom: 12 }}>TRAINING RESULTS</p>
                {[
                  ["RMSE", `$${result.metrics.rmse}`],
                  ["MAE", `$${result.metrics.mae}`],
                  ["MAPE", `${result.metrics.mape}%`],
                  ["Epochs Trained", result.metrics.epochs_trained],
                  ["Final Train Loss", result.metrics.final_loss],
                  ["Final Val Loss", result.metrics.final_val_loss],
                ].map(([k, v]) => (
                  <div key={k} style={{
                    display: "flex", justifyContent: "space-between",
                    padding: "5px 0", borderBottom: "1px solid #0e0e22", fontSize: 10
                  }}>
                    <span style={{ color: "#445" }}>{k}</span>
                    <span style={{ color: "#34d399", fontWeight: 700 }}>{v}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Error */}
            {error && (
              <div style={{
                background: "#1a0810", border: "1px solid #f8717144",
                borderRadius: 10, padding: "14px 16px"
              }}>
                <p style={{ fontSize: 10, color: "#f87171" }}>⚠ Error: {error}</p>
              </div>
            )}
          </div>
        </div>

        <p style={{ textAlign: "center", fontSize: 9, color: "#1a1a2a", marginTop: 24 }}>
          FOR EDUCATIONAL PURPOSES ONLY · NOT FINANCIAL ADVICE
        </p>
      </div>
    </div>
  );
}
