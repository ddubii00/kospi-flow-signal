"use client";

import { useMemo, useState, type ChangeEvent } from "react";
import {
  Activity, ArrowDownRight, ArrowUpRight, BarChart3, Bell, BellRing, Bot,
  Check, ChevronRight, CircleGauge, Clock3, Database, FlaskConical, Gauge,
  History, LayoutDashboard, Menu, Radio, Save, Send, Settings2, ShieldCheck,
  SlidersHorizontal, Upload, X, Zap,
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line,
  LineChart, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart,
  Tooltip, XAxis, YAxis,
} from "recharts";
import { calculateSignal } from "@/lib/quant/calculateSignal";
import { calculatePerformance, modelComparison } from "@/lib/quant/performance";
import { defaultSettings, type DailyRecord, type MarketSnapshot, type SignalResult } from "@/lib/types";

type Performance = ReturnType<typeof calculatePerformance>;
type ModelMetric = ReturnType<typeof modelComparison>[number];
type View = "overview" | "data" | "history" | "performance" | "models" | "settings";

const navItems: { id: View; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "오늘의 신호", icon: LayoutDashboard },
  { id: "data", label: "수동 데이터", icon: Database },
  { id: "history", label: "신호 히스토리", icon: History },
  { id: "performance", label: "성과 분석", icon: BarChart3 },
  { id: "models", label: "모델 비교", icon: FlaskConical },
  { id: "settings", label: "전략 설정", icon: Settings2 },
];

const formatAmount = (value: number) => `${value >= 0 ? "+" : ""}${Math.round(value).toLocaleString("ko-KR")}억`;
const signed = (value: number, digits = 2) => `${value >= 0 ? "+" : ""}${value.toFixed(digits)}`;
const cls = (...values: (string | false | null | undefined)[]) => values.filter(Boolean).join(" ");

export function Dashboard({
  initialRecords,
  initialPerformance,
  initialModels,
}: {
  initialRecords: DailyRecord[];
  initialPerformance: Performance;
  initialModels: ModelMetric[];
}) {
  const [view, setView] = useState<View>("overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [records, setRecords] = useState(initialRecords);
  const [performance, setPerformance] = useState(initialPerformance);
  const [models, setModels] = useState(initialModels);
  const today = records[records.length - 1];
  const [manualResult, setManualResult] = useState<SignalResult | null>(null);

  function navigate(next: View) {
    setView(next);
    setMobileOpen(false);
  }

  function applyImportedRows(imported: DailyRecord[]) {
    const next = [...records, ...imported];
    setRecords(next);
    setPerformance(calculatePerformance(next));
    setModels(modelComparison(next));
  }

  return (
    <div className="app-shell">
      <aside className={cls("sidebar", mobileOpen && "sidebar-open")}>
        <div className="brand">
          <div className="brand-mark"><Activity size={21} strokeWidth={2.3} /></div>
          <div><strong>KOSPI FLOW</strong><span>SIGNAL LAB</span></div>
        </div>
        <button className="close-nav" onClick={() => setMobileOpen(false)} aria-label="메뉴 닫기"><X /></button>
        <div className="live-block">
          <span className="eyebrow"><i className="live-dot" /> MARKET STATUS</span>
          <div><strong>데모 모드</strong><span>합성 데이터 200일</span></div>
        </div>
        <nav>
          <span className="nav-label">WORKSPACE</span>
          {navItems.map((item) => (
            <button key={item.id} className={cls("nav-item", view === item.id && "active")} onClick={() => navigate(item.id)}>
              <item.icon size={18} /><span>{item.label}</span>{view === item.id && <ChevronRight size={15} className="nav-arrow" />}
            </button>
          ))}
        </nav>
        <div className="side-footer">
          <div className="signal-only"><ShieldCheck size={17} /><span><strong>SIGNAL ONLY</strong>실제 주문은 실행하지 않습니다</span></div>
          <p>MODEL v1.0 · ASIA/SEOUL</p>
        </div>
      </aside>

      {mobileOpen && <button className="backdrop" onClick={() => setMobileOpen(false)} aria-label="메뉴 닫기" />}

      <main>
        <header className="topbar">
          <button className="menu-button" onClick={() => setMobileOpen(true)} aria-label="메뉴 열기"><Menu /></button>
          <div><span className="breadcrumb">KOSPI FLOW / </span><strong>{navItems.find((item) => item.id === view)?.label}</strong></div>
          <div className="top-actions">
            <div className="kst"><Clock3 size={15} /> KST <strong>10:10</strong></div>
            <button className="icon-button" aria-label="알림"><Bell size={18} /><i /></button>
            <div className="avatar">KS</div>
          </div>
        </header>

        <div className="page-content">
          {view === "overview" && <Overview record={today} records={records} />}
          {view === "data" && <ManualData record={today} result={manualResult} setResult={setManualResult} onImport={applyImportedRows} />}
          {view === "history" && <HistoryView records={records} />}
          {view === "performance" && <PerformanceView records={records} performance={performance} />}
          {view === "models" && <ModelsView records={records} models={models} />}
          {view === "settings" && <SettingsView />}
        </div>
      </main>
    </div>
  );
}

function Overview({ record, records }: { record: DailyRecord; records: DailyRecord[] }) {
  const { snapshot, signal } = record;
  const positive = signal.score > 0;
  const intraday = useMemo(() => [
    { time: "09:00", kospi: snapshot.kospiOpen, foreign: 0, personal: 0, score: 0 },
    { time: "09:20", kospi: snapshot.kospiOpen * 1.0012, foreign: snapshot.foreignSpotNet * .18, personal: snapshot.personalSpotNet * .20, score: signal.score * .32 },
    { time: "09:40", kospi: snapshot.kospiOpen * 1.0028, foreign: snapshot.foreignSpotNet * .57, personal: snapshot.personalSpotNet * .53, score: signal.score * .71 },
    { time: "10:00", kospi: snapshot.kospiCurrent, foreign: snapshot.foreignSpotNet, personal: snapshot.personalSpotNet, score: signal.score },
    { time: "10:10", kospi: snapshot.kospiCurrent * 1.0007, foreign: snapshot.foreignSpotNet * 1.08, personal: snapshot.personalSpotNet * 1.07, score: signal.score + .3 },
  ], [snapshot, signal.score]);
  const recent = records.slice(-60).map((row) => ({ date: row.snapshot.tradeDate.slice(5), score: row.signal.score, return: row.snapshot.exitReturn ?? 0 }));
  const cards = [
    { label: "외국인 현물", value: formatAmount(snapshot.foreignSpotNet), z: snapshot.zForeignSpot ?? 0, icon: ArrowUpRight },
    { label: "개인 현물", value: formatAmount(snapshot.personalSpotNet), z: snapshot.zPersonal ?? 0, icon: ArrowDownRight },
    { label: "기관 현물", value: formatAmount(snapshot.institutionSpotNet), z: snapshot.zInstitution ?? 0, icon: Activity },
    { label: "외국인 선물", value: `${signed(snapshot.foreignFuturesNet, 0)}계약`, z: snapshot.zForeignFutures ?? 0, icon: Zap },
    { label: "프로그램", value: formatAmount(snapshot.programNet), z: snapshot.zProgram ?? 0, icon: Bot },
    { label: "FLOW SPREAD", value: signed(signal.flowStrength.spread * 100, 3), z: signal.modelScores.model3, icon: Gauge },
    { label: "KOSPI 오전", value: `${signed(signal.features.morningReturn)}%`, z: signal.features.morningReturn, icon: CircleGauge },
    { label: "USD / KRW", value: `${signed(signal.features.usdkrwReturn)}%`, z: -signal.features.usdkrwReturn, icon: Radio },
  ];

  return (
    <>
      <div className="page-heading">
        <div><span className="eyebrow">MONDAY · 2026.08.31</span><h1>오늘의 수급 신호</h1><p>10:00 예비 신호를 10:10 데이터로 재확인한 결과입니다.</p></div>
        <div className="source-pill"><FlaskConical size={15} /> SYNTHETIC DATA</div>
      </div>

      <section className={cls("hero-signal", positive ? "long" : "inverse")}>
        <div className="hero-grid">
          <div className="hero-main">
            <div className="hero-top"><span className="eyebrow"><i className="live-dot" /> 10:10 CONFIRMATION</span><span className="verified"><Check size={14} /> 계산 완료</span></div>
            <div className="signal-lockup">
              <div className="signal-icon">{positive ? <ArrowUpRight /> : <ArrowDownRight />}</div>
              <div><span className="signal-caption">TODAY&apos;S FLOW SIGNAL</span><h2>{signal.grade}</h2><p>{positive ? defaultSettings.longEtfName : defaultSettings.inverseEtfName} · {positive ? defaultSettings.longEtfCode : defaultSettings.inverseEtfCode}</p></div>
            </div>
            {signal.divergence && <div className="divergence">⚠ {signal.divergence}</div>}
            <div className="reason-row">{signal.reasons.slice(0, 3).map((reason) => <span key={reason}><Check size={13} /> {reason}</span>)}</div>
          </div>
          <div className="score-panel">
            <span>COMPOSITE SCORE</span><strong>{signed(signal.score, 1)}</strong>
            <div className="score-track"><i style={{ width: `${Math.min(100, Math.abs(signal.score) / 10 * 100)}%` }} /></div>
            <div className="score-meta"><span>CONFIDENCE <b>{signal.confidence}</b></span><span>ACTION <b>{signal.action}</b></span></div>
          </div>
          <div className="status-panel">
            <StatusLine icon={Check} label="CONFIRMATION" value="CONFIRMED" tone="good" />
            <StatusLine icon={BellRing} label="TELEGRAM" value="DRY RUN" tone="warn" />
            <StatusLine icon={Clock3} label="EXIT PLAN" value="15:10 KST" />
          </div>
        </div>
      </section>

      <div className="section-title"><div><h3>실시간 수급 팩터</h3><p>10:10 KST 스냅샷 · 금액 단위 억원</p></div><span>8 FACTORS</span></div>
      <section className="metric-grid">
        {cards.map((card) => <MetricCard key={card.label} {...card} />)}
      </section>

      <section className="chart-grid">
        <ChartCard title="KOSPI 장중 흐름" subtitle="09:00 → 10:10" badge={`${signed(signal.features.morningReturn)}%`}>
          <ResponsiveContainer width="100%" height={245}>
            <AreaChart data={intraday} margin={{ top: 12, right: 10, left: 0, bottom: 0 }}>
              <defs><linearGradient id="kospiFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f04f3f" stopOpacity={.3}/><stop offset="1" stopColor="#f04f3f" stopOpacity={0}/></linearGradient></defs>
              <CartesianGrid stroke="#e8e7e1" vertical={false} /><XAxis dataKey="time" tickLine={false} axisLine={false} tick={{ fill: "#86857f", fontSize: 11 }} /><YAxis domain={["dataMin - 2", "dataMax + 2"]} hide />
              <Tooltip content={<ChartTooltip />} /><Area type="monotone" dataKey="kospi" stroke="#e74737" strokeWidth={2.4} fill="url(#kospiFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="외국인 vs 개인 누적 수급" subtitle="방향성 대비">
          <ResponsiveContainer width="100%" height={245}>
            <LineChart data={intraday} margin={{ top: 12, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#e8e7e1" vertical={false} /><XAxis dataKey="time" tickLine={false} axisLine={false} tick={{ fill: "#86857f", fontSize: 11 }} /><YAxis hide />
              <Tooltip content={<ChartTooltip />} /><ReferenceLine y={0} stroke="#aaa9a3" /><Line type="monotone" dataKey="foreign" name="외국인" stroke="#147b64" strokeWidth={2.3} dot={false} /><Line type="monotone" dataKey="personal" name="개인" stroke="#e74737" strokeWidth={2.3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="최근 60거래일 신호 점수" subtitle="Rule Based Model V1" wide>
          <ResponsiveContainer width="100%" height={255}>
            <ComposedChart data={recent} margin={{ top: 12, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#e8e7e1" vertical={false} /><XAxis dataKey="date" tickLine={false} axisLine={false} interval={9} tick={{ fill: "#86857f", fontSize: 11 }} /><YAxis domain={[-10, 10]} tickLine={false} axisLine={false} tick={{ fill: "#86857f", fontSize: 11 }} />
              <Tooltip content={<ChartTooltip />} /><ReferenceLine y={0} stroke="#aaa9a3" /><ReferenceLine y={5} stroke="#147b64" strokeDasharray="3 4" /><ReferenceLine y={-5} stroke="#e74737" strokeDasharray="3 4" />
              <Bar dataKey="score" radius={[2, 2, 2, 2]}>{recent.map((row, index) => <Cell key={index} fill={row.score >= 0 ? "#147b64" : "#e74737"} opacity={.82} />)}</Bar>
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>
      </section>
      <p className="disclaimer">본 서비스의 신호는 투자 참고용이며 주문 지시나 수익을 보장하지 않습니다. 현재 화면은 합성 데이터로 생성되었습니다.</p>
    </>
  );
}

function MetricCard({ label, value, z, icon: Icon }: { label: string; value: string; z: number; icon: typeof Activity }) {
  const bullish = z > .15;
  const bearish = z < -.15;
  return <article className="metric-card"><div className="metric-head"><span>{label}</span><Icon size={17} /></div><strong>{value}</strong><div className="metric-foot"><span>Z {signed(z)}</span><b className={cls(bullish && "bullish", bearish && "bearish")}>{bullish ? "BULLISH" : bearish ? "BEARISH" : "NEUTRAL"}</b></div></article>;
}

function StatusLine({ icon: Icon, label, value, tone }: { icon: typeof Check; label: string; value: string; tone?: string }) {
  return <div className="status-line"><span className={tone}><Icon size={15} /></span><div><small>{label}</small><strong>{value}</strong></div></div>;
}

function ChartCard({ title, subtitle, badge, wide, children }: { title: string; subtitle: string; badge?: string; wide?: boolean; children: React.ReactNode }) {
  return <article className={cls("chart-card", wide && "chart-wide")}><div className="chart-head"><div><h3>{title}</h3><p>{subtitle}</p></div>{badge && <span>{badge}</span>}</div>{children}</article>;
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return <div className="chart-tooltip"><strong>{label}</strong>{payload.map((item) => <span key={item.name} style={{ color: item.color }}>{item.name}: {typeof item.value === "number" ? item.value.toFixed(2) : item.value}</span>)}</div>;
}

function ManualData({ record, result, setResult, onImport }: { record: DailyRecord; result: SignalResult | null; setResult: (value: SignalResult | null) => void; onImport: (rows: DailyRecord[]) => void }) {
  const [form, setForm] = useState<MarketSnapshot>({ ...record.snapshot, dataSource: "MANUAL" });
  const [telegram, setTelegram] = useState<string>("");
  const [csvMessage, setCsvMessage] = useState("");
  const fields: { key: keyof MarketSnapshot; label: string; unit: string }[] = [
    { key: "kospiOpen", label: "KOSPI 시가", unit: "pt" }, { key: "kospiCurrent", label: "KOSPI 현재", unit: "pt" },
    { key: "kospiTurnover", label: "거래대금", unit: "억원" }, { key: "foreignSpotNet", label: "외국인 현물", unit: "억원" },
    { key: "personalSpotNet", label: "개인 현물", unit: "억원" }, { key: "institutionSpotNet", label: "기관 현물", unit: "억원" },
    { key: "foreignFuturesNet", label: "외국인 선물", unit: "계약" }, { key: "programNet", label: "프로그램", unit: "억원" },
    { key: "usdkrwOpen", label: "USD/KRW 시가", unit: "원" }, { key: "usdkrwCurrent", label: "USD/KRW 현재", unit: "원" },
    { key: "advancers", label: "상승 종목", unit: "개" }, { key: "decliners", label: "하락 종목", unit: "개" },
  ];
  function update(key: keyof MarketSnapshot, value: string) { setForm((current) => ({ ...current, [key]: Number(value) })); }
  async function sendTelegram() {
    setTelegram("처리 중…");
    const response = await fetch("/api/notifications/telegram/test", { method: "POST" });
    const data = await response.json();
    setTelegram(data.ok ? `완료 · ${data.status}` : data.error ?? "실패");
  }
  function handleCsv(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; if (!file) return;
    const reader = new FileReader(); reader.onload = () => {
      const lines = String(reader.result).trim().split(/\r?\n/); const headers = lines[0].split(",");
      const required = ["tradeDate", "foreignSpotNet", "personalSpotNet", "foreignFuturesNet", "exitReturn"];
      if (!required.every((key) => headers.includes(key))) { setCsvMessage("필수 컬럼이 없습니다. sample CSV를 확인해주세요."); return; }
      const imported = lines.slice(1).map((line) => {
        const values = line.split(","); const row = Object.fromEntries(headers.map((key, i) => [key, values[i]]));
        const snapshot = { ...record.snapshot, tradeDate: row.tradeDate, capturedAt: `${row.tradeDate}T10:00:00+09:00`, foreignSpotNet: Number(row.foreignSpotNet), personalSpotNet: Number(row.personalSpotNet), foreignFuturesNet: Number(row.foreignFuturesNet), exitReturn: Number(row.exitReturn), dataSource: "MANUAL" as const };
        const signal = calculateSignal(snapshot); const strategyReturn = signal.score < 0 ? -Number(row.exitReturn) : signal.score > 0 ? Number(row.exitReturn) : 0;
        return { snapshot, signal, return: strategyReturn, win: strategyReturn > 0 };
      });
      onImport(imported); setCsvMessage(`${imported.length}개 행을 불러와 분석 결과에 반영했습니다.`);
    }; reader.readAsText(file);
  }
  return <>
    <div className="page-heading"><div><span className="eyebrow">MANUAL MODE</span><h1>시장 데이터 입력</h1><p>10:00 또는 10:10 스냅샷을 직접 입력해 즉시 신호를 계산합니다.</p></div><span className="mode-badge"><ShieldCheck size={15}/> 서버 검증</span></div>
    <div className="form-layout">
      <section className="panel"><div className="panel-heading"><div><h3>시장 스냅샷</h3><p>금액은 억원, 선물은 계약수 기준입니다.</p></div><span>ASIA/SEOUL</span></div>
        <div className="input-grid">{fields.map((field) => <label key={field.key}><span>{field.label}</span><div><input type="number" value={String(form[field.key] ?? "")} onChange={(e) => update(field.key, e.target.value)} /><small>{field.unit}</small></div></label>)}</div>
        <div className="z-note"><SlidersHorizontal size={17}/><span>수동 입력에서는 최근 합성 데이터 기준 Z-score를 사용합니다. 실운영에서는 DB의 과거 N거래일만 참조합니다.</span></div>
        <div className="button-row"><button className="primary-button" onClick={() => setResult(calculateSignal(form))}><Zap size={17}/> CALCULATE SIGNAL</button><button className="secondary-button" onClick={sendTelegram}><Send size={16}/> TELEGRAM TEST</button></div>
        {telegram && <p className="action-message">Telegram: {telegram}</p>}
      </section>
      <aside className="result-panel"><span className="eyebrow">CALCULATION RESULT</span>{result ? <><div className={cls("result-icon", result.score < 0 && "red")}>{result.score > 0 ? <ArrowUpRight/> : <ArrowDownRight/>}</div><h2>{result.grade}</h2><strong>{signed(result.score, 1)}</strong><p>{result.action}</p><div className="result-reasons">{result.reasons.map((reason) => <span key={reason}><Check size={13}/>{reason}</span>)}</div></> : <div className="empty-result"><CircleGauge/><p>왼쪽 데이터를 확인한 뒤<br/>신호를 계산하세요.</p></div>}</aside>
    </div>
    <section className="panel csv-panel"><div><Upload/><span><strong>과거 장중 데이터 CSV</strong><small>업로드 즉시 모델 비교·성과 분석에 반영</small></span></div><label className="secondary-button"><Upload size={16}/> CSV 불러오기<input type="file" accept=".csv" onChange={handleCsv} hidden/></label>{csvMessage && <p className="action-message">{csvMessage}</p>}</section>
  </>;
}

function HistoryView({ records }: { records: DailyRecord[] }) {
  return <><div className="page-heading"><div><span className="eyebrow">SIGNAL ARCHIVE</span><h1>신호 히스토리</h1><p>스냅샷 당시 정보만 사용한 예비·확정 신호와 결과입니다.</p></div><span className="mode-badge">{records.length} RECORDS</span></div>
    <section className="panel table-panel"><div className="table-wrap"><table><thead><tr><th>거래일</th><th>신호</th><th>점수</th><th>외국인</th><th>개인</th><th>선물</th><th>오전</th><th>10:10→15:10</th><th>결과</th><th>Telegram</th></tr></thead><tbody>{records.slice().reverse().slice(0, 40).map((row) => <tr key={row.snapshot.tradeDate}><td>{row.snapshot.tradeDate}</td><td><b className={row.signal.score >= 0 ? "text-green" : "text-red"}>{row.signal.grade}</b></td><td>{signed(row.signal.score, 1)}</td><td>{formatAmount(row.snapshot.foreignSpotNet)}</td><td>{formatAmount(row.snapshot.personalSpotNet)}</td><td>{signed(row.snapshot.foreignFuturesNet, 0)}</td><td>{signed(row.signal.features.morningReturn)}%</td><td className={row.return >= 0 ? "text-green" : "text-red"}>{signed(row.return)}%</td><td><span className={cls("result-chip", row.win ? "win" : "loss")}>{row.win ? "WIN" : "LOSS"}</span></td><td><span className="telegram-chip">DRY RUN</span></td></tr>)}</tbody></table></div></section>
  </>;
}

function PerformanceView({ records, performance }: { records: DailyRecord[]; performance: Performance }) {
  const equity = useMemo(() => records.slice(60).reduce<Array<{ date: string; value: number; daily: number }>>((rows, row) => {
    const previous = rows.at(-1)?.value ?? 100;
    rows.push({ date: row.snapshot.tradeDate.slice(5), value: previous * (1 + row.return / 100), daily: row.return });
    return rows;
  }, []), [records]);
  const metrics = [
    ["TOTAL TRADES", performance.totalTrades.toString()], ["WIN RATE", `${performance.winRate.toFixed(1)}%`], ["AVERAGE RETURN", `${signed(performance.averageReturn)}%`],
    ["CUMULATIVE", `${signed(performance.cumulativeReturn)}%`], ["MAX DRAWDOWN", `${performance.maximumDrawdown.toFixed(2)}%`], ["PROFIT FACTOR", performance.profitFactor.toFixed(2)], ["SHARPE", performance.sharpe.toFixed(2)], ["MEDIAN RETURN", `${signed(performance.medianReturn)}%`],
  ];
  return <><div className="page-heading"><div><span className="eyebrow">WALK-FORWARD · OUT OF SAMPLE</span><h1>전략 성과</h1><p>신호 시각부터 15:10까지의 방향 수익률입니다.</p></div><div className="source-pill"><FlaskConical size={15}/> SYNTHETIC DATA</div></div>
    <section className="metric-grid performance-metrics">{metrics.map(([label, value]) => <article className="metric-card" key={label}><div className="metric-head"><span>{label}</span><Activity size={16}/></div><strong>{value}</strong><div className="metric-foot"><span>60D ROLLING</span><b className="bullish">VERIFIED</b></div></article>)}</section>
    <section className="chart-grid"><ChartCard title="누적 전략 지수" subtitle="초기값 100 · 거래비용 제외" wide><ResponsiveContainer width="100%" height={300}><AreaChart data={equity}><defs><linearGradient id="equityFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#147b64" stopOpacity={.28}/><stop offset="1" stopColor="#147b64" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#e8e7e1" vertical={false}/><XAxis dataKey="date" interval={19} tickLine={false} axisLine={false} tick={{fontSize:11,fill:"#86857f"}}/><YAxis tickLine={false} axisLine={false} tick={{fontSize:11,fill:"#86857f"}}/><Tooltip content={<ChartTooltip/>}/><Area dataKey="value" stroke="#147b64" strokeWidth={2.5} fill="url(#equityFill)"/></AreaChart></ResponsiveContainer></ChartCard></section>
    <div className="split-stats"><article className="panel"><span>LONG WIN RATE</span><strong>{performance.longWinRate.toFixed(1)}%</strong><i style={{width:`${performance.longWinRate}%`}}/></article><article className="panel"><span>INVERSE WIN RATE</span><strong>{performance.inverseWinRate.toFixed(1)}%</strong><i style={{width:`${performance.inverseWinRate}%`}}/></article></div>
  </>;
}

function ModelsView({ records, models }: { records: DailyRecord[]; models: ModelMetric[] }) {
  const scatter = records.slice(60).map((row) => ({ score: row.signal.modelScores.model5, return: row.snapshot.exitReturn ?? 0 }));
  return <><div className="page-heading"><div><span className="eyebrow">MODEL LAB · 5 CANDIDATES</span><h1>모델 비교</h1><p>과거→미래 순서의 동일 타깃으로 모든 모델을 비교합니다.</p></div><span className="mode-badge"><ShieldCheck size={15}/> NO LOOK-AHEAD</span></div>
    <section className="model-leader"><div><span>BEST CORRELATION</span><h2>{[...models].sort((a,b)=>b.correlation-a.correlation)[0].name}</h2><p>현재 합성 표본의 선형 상관 기준</p></div><strong>{[...models].sort((a,b)=>b.correlation-a.correlation)[0].correlation.toFixed(3)}</strong></section>
    <section className="panel table-panel"><div className="table-wrap"><table><thead><tr><th>#</th><th>모델</th><th>Pearson</th><th>방향 정확도</th><th>상위 20%</th><th>하위 20%</th><th>Top−Bottom</th></tr></thead><tbody>{models.map((model,index)=><tr key={model.name}><td>0{index+1}</td><td><b>{model.name}</b></td><td>{model.correlation.toFixed(3)}</td><td>{model.directionAccuracy.toFixed(1)}%</td><td className="text-green">{signed(model.topReturn)}%</td><td className="text-red">{signed(model.bottomReturn)}%</td><td><b>{signed(model.spread)}%p</b></td></tr>)}</tbody></table></div></section>
    <section className="chart-grid"><ChartCard title="모델별 방향 정확도" subtitle="Out-of-sample comparison"><ResponsiveContainer width="100%" height={275}><BarChart data={models} layout="vertical" margin={{left:40}}><CartesianGrid stroke="#e8e7e1" horizontal={false}/><XAxis type="number" domain={[0,100]} hide/><YAxis type="category" dataKey="name" width={110} axisLine={false} tickLine={false} tick={{fontSize:11,fill:"#56554f"}}/><Tooltip content={<ChartTooltip/>}/><Bar dataKey="directionAccuracy" fill="#147b64" radius={[0,4,4,0]}/></BarChart></ResponsiveContainer></ChartCard><ChartCard title="Full Model 점수 vs 종가 수익률" subtitle="10:00 → Close"><ResponsiveContainer width="100%" height={275}><ScatterChart><CartesianGrid stroke="#e8e7e1"/><XAxis dataKey="score" type="number" name="score" tick={{fontSize:11}}/><YAxis dataKey="return" type="number" name="return" tick={{fontSize:11}}/><ReferenceLine x={0} stroke="#aaa9a3"/><ReferenceLine y={0} stroke="#aaa9a3"/><Tooltip cursor={{strokeDasharray:"3 3"}}/><Scatter data={scatter} fill="#e74737" opacity={.55}/></ScatterChart></ResponsiveContainer></ChartCard></section>
  </>;
}

function SettingsView() {
  const [settings, setSettings] = useState(defaultSettings); const [telegramEnabled, setTelegramEnabled] = useState(false); const [dryRun, setDryRun] = useState(true); const [saved, setSaved] = useState(false);
  function change<K extends keyof typeof settings>(key: K, value: (typeof settings)[K]) { setSettings((current)=>({...current,[key]:value})); setSaved(false); }
  return <><div className="page-heading"><div><span className="eyebrow">STRATEGY CONTROL</span><h1>전략 설정</h1><p>신호 시간, 임계값, ETF, 알림 정책을 관리합니다.</p></div><button className="primary-button" onClick={()=>setSaved(true)}><Save size={16}/>{saved?"저장됨":"변경사항 저장"}</button></div>
    <div className="settings-grid"><section className="panel"><div className="panel-heading"><div><h3>신호 스케줄</h3><p>모든 시간은 Asia/Seoul 기준</p></div><Clock3/></div><div className="setting-fields"><Select label="SIGNAL TIME" value={settings.signalTime} options={["09:30","10:00","10:30","11:00"]} onChange={(v)=>change("signalTime",v as typeof settings.signalTime)}/><Select label="EXIT TIME" value={settings.exitTime} options={["15:00","15:10","15:20","Close"]} onChange={(v)=>change("exitTime",v as typeof settings.exitTime)}/><NumberSetting label="CONFIRM DELAY" value={settings.confirmationDelayMinutes} suffix="분" onChange={(v)=>change("confirmationDelayMinutes",v)}/><NumberSetting label="ROLLING DAYS" value={settings.rollingDays} suffix="일" onChange={(v)=>change("rollingDays",v)}/></div></section>
      <section className="panel"><div className="panel-heading"><div><h3>점수 임계값</h3><p>Rule Based Signal V1</p></div><Gauge/></div><div className="setting-fields"><NumberSetting label="Z-SCORE THRESHOLD" value={settings.zThreshold} step="0.05" onChange={(v)=>change("zThreshold",v)}/><NumberSetting label="MORNING RETURN" value={settings.morningReturnThreshold} suffix="%" step="0.05" onChange={(v)=>change("morningReturnThreshold",v)}/><NumberSetting label="LONG / INVERSE" value={settings.signalThreshold} onChange={(v)=>change("signalThreshold",v)}/><NumberSetting label="STRONG SIGNAL" value={settings.strongThreshold} onChange={(v)=>change("strongThreshold",v)}/></div></section>
      <section className="panel"><div className="panel-heading"><div><h3>대상 ETF</h3><p>신호에 표시될 국내 ETF</p></div><Activity/></div><div className="setting-fields"><TextSetting label="LONG ETF NAME" value={settings.longEtfName} onChange={(v)=>change("longEtfName",v)}/><TextSetting label="LONG ETF CODE" value={settings.longEtfCode} onChange={(v)=>change("longEtfCode",v)}/><TextSetting label="INVERSE ETF NAME" value={settings.inverseEtfName} onChange={(v)=>change("inverseEtfName",v)}/><TextSetting label="INVERSE ETF CODE" value={settings.inverseEtfCode} onChange={(v)=>change("inverseEtfCode",v)}/></div></section>
      <section className="panel"><div className="panel-heading"><div><h3>Telegram</h3><p>토큰은 서버 환경변수에만 저장</p></div><Send/></div><Toggle label="TELEGRAM ENABLED" detail="확정 신호 자동 발송" value={telegramEnabled} onChange={setTelegramEnabled}/><Toggle label="DRY RUN" detail="실제 발송 없이 로그만 기록" value={dryRun} onChange={setDryRun}/><div className="security-note"><ShieldCheck/><span>BOT TOKEN과 CHAT ID는 화면에 표시되지 않습니다.</span></div></section>
    </div></>;
}

function Select({label,value,options,onChange}:{label:string;value:string;options:string[];onChange:(v:string)=>void}){return <label><span>{label}</span><select value={value} onChange={(e)=>onChange(e.target.value)}>{options.map((o)=><option key={o}>{o}</option>)}</select></label>}
function NumberSetting({label,value,suffix,step="1",onChange}:{label:string;value:number;suffix?:string;step?:string;onChange:(v:number)=>void}){return <label><span>{label}</span><div className="setting-input"><input type="number" step={step} value={value} onChange={(e)=>onChange(Number(e.target.value))}/>{suffix&&<small>{suffix}</small>}</div></label>}
function TextSetting({label,value,onChange}:{label:string;value:string;onChange:(v:string)=>void}){return <label><span>{label}</span><input type="text" value={value} onChange={(e)=>onChange(e.target.value)}/></label>}
function Toggle({label,detail,value,onChange}:{label:string;detail:string;value:boolean;onChange:(v:boolean)=>void}){return <div className="toggle-row"><div><strong>{label}</strong><span>{detail}</span></div><button className={cls("toggle",value&&"on")} onClick={()=>onChange(!value)}><i/></button></div>}
