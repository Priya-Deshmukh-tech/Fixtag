"use client";

import { useEffect, useMemo, useState } from "react";
import ReceiptOcr from "@/components/ReceiptOcr";
import { QRCodeSVG } from "qrcode.react";
import {
  Activity, AirVent, ArrowDownRight, ArrowUpRight, Bell, Check, ChevronDown,
  ChevronRight, CircleHelp, Clock3, FileText, Filter, Refrigerator, Gauge, Home,
  LayoutDashboard, Menu, MoreHorizontal, Plus, Search, Settings, ShieldCheck,
  Smartphone, Sparkles, WashingMachine, Wrench, X, Zap
} from "lucide-react";

type Appliance = {
  id: string; name: string; category: string; brand: string; model: string;
  serial: string; room: string; warranty: string; warrantyEnd: string;
  lastService: string; status: "Healthy" | "Needs attention" | "Warranty expired";
  color: string; icon: string; purchaseDate?: string; receiptName?: string; receiptText?: string; history: { date: string; title: string; detail: string; who: string }[];
};

const initial: Appliance[] = [
  {
    id: "FT-8K2P9Q", name: "Living room AC", category: "Air Conditioner", brand: "Daikin", model: "FTKM50U", serial: "DKN-2048-771", room: "Living room", warranty: "Active", warrantyEnd: "18 Aug 2027", lastService: "12 Nov 2026", status: "Healthy", color: "mint", icon: "❄️",
    history: [{ date: "12 Nov 2026", title: "Routine servicing", detail: "Filter cleaned and cooling checked.", who: "Technician verified" }, { date: "03 May 2026", title: "Installation", detail: "Initial installation and setup.", who: "Owner reported" }]
  },
  {
    id: "FT-4M7R2A", name: "Family refrigerator", category: "Refrigerator", brand: "LG", model: "GL-T292RPZL", serial: "LG-8821-340", room: "Kitchen", warranty: "Active", warrantyEnd: "04 Mar 2028", lastService: "21 Sep 2026", status: "Healthy", color: "blue", icon: "🧊",
    history: [{ date: "21 Sep 2026", title: "Door gasket replaced", detail: "Replaced the refrigerator door gasket.", who: "Technician verified" }]
  },
  {
    id: "FT-1N6B5C", name: "Washing machine", category: "Washing Machine", brand: "Samsung", model: "WW80T504DAB", serial: "SM-9941-201", room: "Utility area", warranty: "Expired", warrantyEnd: "10 Jan 2026", lastService: "—", status: "Warranty expired", color: "lavender", icon: "🫧",
    history: [{ date: "10 Jan 2026", title: "Warranty ended", detail: "Warranty end date entered by owner; not manufacturer-verified.", who: "Owner reported" }]
  },
  {
    id: "FT-6D3H8W", name: "Kitchen water purifier", category: "Water Purifier", brand: "Kent", model: "Grand Plus", serial: "KT-3018-882", room: "Kitchen", warranty: "Unknown", warrantyEnd: "Not added", lastService: "—", status: "Needs attention", color: "peach", icon: "💧",
    history: []
  }
];

const nav = [
  { label: "Overview", icon: LayoutDashboard }, { label: "My appliances", icon: Home },
  { label: "Service history", icon: Activity }, { label: "Warranty tracker", icon: ShieldCheck }
];

export default function HomePage() {
  const [items, setItems] = useState<Appliance[]>(initial);
  const [active, setActive] = useState("Overview");
  const [selected, setSelected] = useState<string | null>(null);
  const [modal, setModal] = useState<"add" | "service" | "qr" | "settings" | "notifications" | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(true);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [form, setForm] = useState({ name: "", category: "Air Conditioner", brand: "", model: "", serial: "", room: "", purchaseDate: "", warrantyEnd: "" });
  const [demoReceiptFile, setDemoReceiptFile] = useState<File | null>(null);
  const [demoReceiptText, setDemoReceiptText] = useState("");
  const [origin, setOrigin] = useState("");
  const [service, setService] = useState({ title: "", detail: "", date: "", who: "Technician" });
  const [qrItem, setQrItem] = useState<Appliance | null>(null);

  useEffect(() => { setOrigin(window.location.origin); try { const saved = localStorage.getItem("fixtag-demo-appliances"); if (saved) setItems(JSON.parse(saved)); } catch { } }, []);
  // Set date only after hydration so server and browser render identical HTML.
  useEffect(() => { const now = new Date(); const localDate = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-"); setService(s => ({ ...s, date: localDate })); }, []);
  useEffect(() => { try { localStorage.setItem("fixtag-demo-appliances", JSON.stringify(items)); } catch { } }, [items]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(""), 2800); return () => clearTimeout(t); } }, [toast]);

  const filtered = useMemo(() => items.filter(x => [x.name, x.brand, x.model, x.room].join(" ").toLowerCase().includes(search.toLowerCase())), [items, search]);
  const current = items.find(x => x.id === selected) || null;
  const activeWarranty = items.filter(x => x.warranty === "Active").length;
  const needs = items.filter(x => x.status !== "Healthy").length;

  function addAppliance(e: React.FormEvent) {
    e.preventDefault();
    const id = "FT-" + Math.random().toString(36).slice(2, 8).toUpperCase();
    const today = new Date().toISOString().slice(0, 10);
    const warrantyActive = !!form.warrantyEnd && form.warrantyEnd >= today;
    const warrantyExpired = !!form.warrantyEnd && form.warrantyEnd < today;
    const warrantyEnd = form.warrantyEnd ? new Date(form.warrantyEnd + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "Not added";
    const x: Appliance = { ...form, id, name: form.name || `${form.brand} appliance`, brand: form.brand || "Brand not added", model: form.model || "Not added", serial: form.serial || "Not added", room: form.room || "Not specified", warranty: warrantyActive ? "Active" : warrantyExpired ? "Expired" : "Unknown", warrantyEnd, lastService: "—", status: warrantyExpired ? "Warranty expired" : "Needs attention", color: "mint", icon: form.category === "Refrigerator" ? "🧊" : form.category === "Washing Machine" ? "🫧" : "❄️", purchaseDate: form.purchaseDate, receiptName: demoReceiptFile?.name, receiptText: demoReceiptText, history: [] };
    setItems(p => [x, ...p]); setModal(null); setForm({ name: "", category: "Air Conditioner", brand: "", model: "", serial: "", room: "", purchaseDate: "", warrantyEnd: "" }); setDemoReceiptFile(null); setDemoReceiptText(""); setSelected(id); setActive("My appliances"); setToast("Appliance added to your demo workspace. Receipt data is saved locally only.");
  }
  function addService(e: React.FormEvent) {
    e.preventDefault(); if (!current) return;
    const d = new Date(service.date + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    setItems(p => p.map(x => x.id === current.id ? { ...x, lastService: d, history: [{ date: d, title: service.title, detail: service.detail, who: service.who === "Technician" ? "Technician verified (demo)" : "Owner reported" }, ...x.history] } : x));
    setModal(null); setService({ title: "", detail: "", date: [new Date().getFullYear(), String(new Date().getMonth() + 1).padStart(2, "0"), String(new Date().getDate()).padStart(2, "0")].join("-"), who: "Technician" }); setToast("Service entry added (demo only).");
  }
  const openQr = (x: Appliance) => { setQrItem(x); setModal("qr"); };

  return <main className="app-shell">
    <aside className={`sidebar ${mobileNav ? "show" : ""}`}>
      <div className="brand"><div className="brand-mark"><Zap size={21} fill="currentColor" /></div><div><b>fixtag</b><span>APPLIANCE PASSPORT</span></div></div>
      <div className="workspace-label">WORKSPACE</div>
      <div className="nav-list">{nav.map(n => <button key={n.label} className={`nav-item ${active === n.label ? "active" : ""}`} onClick={() => { setActive(n.label); setSelected(null); setMobileNav(false) }}><n.icon size={18} /><span>{n.label}</span>{n.label === "My appliances" && <small>{items.length}</small>}</button>)}</div>
      <div className="sidebar-card"><div className="mini-icon"><Sparkles size={16} /></div><b>Your home, in one place.</b><p>Keep bills, warranties and repairs connected to every appliance.</p><span className="demo-tag">DEMO WORKSPACE</span></div>
      <div className="side-bottom"><button className="nav-item" onClick={() => setModal("settings")}><Settings size={18} />Settings</button><button className="nav-item" onClick={() => setToast("Help: add an appliance, attach its receipt, then use View QR to open its public passport.")}><CircleHelp size={18} />Help & support</button><div className="profile"><div className="avatar">A</div><div><b>Ankita</b><span>Demo account · No signup</span></div><MoreHorizontal size={18} /></div></div>
    </aside>
    <section className="main-area">
      <header className="topbar"><button className="mobile-menu" onClick={() => setMobileNav(!mobileNav)}><Menu /></button><div className="crumb">Workspace <ChevronRight size={14} /> <b>{selected ? "Appliance details" : active}</b></div><div className="top-actions"><span className="demo-pill"><span /> Demo account · No signup required</span><a href="/demo-lab" className="text-btn">QR demo</a><a href="/login" className="text-btn">Sign in / Create account</a><button className="icon-btn" aria-label="Notifications" title="Notifications" onClick={() => { setModal("notifications"); setUnreadNotifications(false); }}><Bell size={18} />{unreadNotifications && <i />}</button><div className="avatar small">A</div></div></header>
      <div className="content">
        {current ? <div className="detail-view">
          <button className="back-link" onClick={() => setSelected(null)}>← Back to appliances</button>
          <div className="detail-head"><div className={`appliance-art ${current.color}`}><span>{current.icon}</span></div><div className="detail-title"><div className="eyebrow">APPLIANCE RECORD · {current.id}</div><h1>{current.name}</h1><p>{current.brand} · {current.model} · {current.room}</p><Status status={current.status} /></div><div className="detail-actions"><button className="secondary-btn" onClick={() => openQr(current)}> <Smartphone size={16} /> View QR</button><button className="primary-btn" onClick={() => setModal("service")}><Plus size={16} /> Add service</button></div></div>
          <div className="detail-grid"><div className="panel"><div className="panel-head"><div><h3>Appliance information</h3><p>Core details linked to this appliance</p></div><span className="soft-chip">Owner view</span></div><div className="info-grid"><Info label="Brand" value={current.brand} /><Info label="Model number" value={current.model} /><Info label="Serial number" value={current.serial} /><Info label="Category" value={current.category} /><Info label="Location" value={current.room} /><Info label="FixTag ID" value={current.id} /></div></div><div className="panel warranty-panel"><div className="panel-head"><div><h3>Warranty overview</h3><p>Based on details entered by owner</p></div><ShieldCheck size={20} color="#16877a" /></div><div className="warranty-status">{current.warranty === "Active" ? "✓" : current.warranty === "Expired" ? "!" : "?"} <b>{current.warranty}</b></div><div className="muted-line">Warranty end date: <b>{current.warrantyEnd}</b></div><div className="notice"><ShieldCheck size={15} /> Warranty information is not manufacturer-verified.</div></div></div>
          {current.receiptName && <div className="panel" style={{ marginTop: 16 }}><h3>Receipt attached · demo only</h3><p>{current.receiptName}</p>{current.receiptText && <details><summary>Review saved OCR text</summary><pre style={{ whiteSpace: "pre-wrap", fontSize: 12 }}>{current.receiptText}</pre></details>}<p className="muted-line">This demo stores receipt name and extracted text in this browser. Sign in to save the original document privately in your real FixTag account.</p></div>}
          <div className="panel history-panel"><div className="panel-head"><div><h3>Service timeline</h3><p>A record of maintenance and repairs</p></div><button className="text-btn" onClick={() => setModal("service")}><Plus size={15} /> Add entry</button></div>{current.history.length ? <div className="timeline">{current.history.map((h, i) => <div className="timeline-row" key={i}><div className="timeline-dot"><Wrench size={14} /></div><div className="timeline-copy"><div className="timeline-top"><b>{h.title}</b><span>{h.date}</span></div><p>{h.detail}</p><small>{h.who}</small></div></div>)}</div> : <div className="empty-state"><div>🧰</div><b>No service records yet</b><p>Add the first repair or maintenance entry.</p></div>}</div>
        </div> : <>
          <div className="welcome-row"><div><div className="eyebrow">YOUR HOME OVERVIEW</div><h1>{active === "Overview" ? "Your home, all accounted for." : active}</h1><p className="subtitle">{active === "Overview" ? "A clearer view of every appliance, document and service record." : "Manage the details that keep your appliances running smoothly."}</p></div><button className="primary-btn" onClick={() => setModal("add")}><Plus size={17} /> Add appliance</button></div>
          {active === "Overview" && <><div className="hero-banner"><div className="hero-copy"><span className="hero-kicker"><Sparkles size={14} /> THE FIXTAG WAY</span><h2>Every appliance has a story.<br /><em>FixTag remembers it.</em></h2><p>One scan connects the appliance to the details you always end up searching for.</p><button className="hero-btn" onClick={() => setActive("My appliances")}>Explore your appliances <ArrowUpRight size={16} /></button></div><div className="hero-visual"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="phone-card"><div className="phone-top"><span>fixtag</span><span className="phone-dot" /></div><div className="phone-emoji">❄️</div><b>Living room AC</b><small>Daikin · FTKM50U</small><div className="phone-warranty"><ShieldCheck size={13} /> Warranty active</div><div className="phone-lines"><i /><i /><i /></div></div><div className="scan-bubble"><div className="scan-qr"><QRCodeSVG value={`${origin || "http://localhost:3000"}/r/demo-daikin-ac`} size={54} /></div><span>SCAN TO OPEN</span></div></div></div>
            <div className="stats-grid"><Stat icon={<Home />} label="Tracked appliances" value={items.length.toString()} note="Across your home" tone="mint" /><Stat icon={<ShieldCheck />} label="Active warranties" value={activeWarranty.toString()} note="Based on saved dates" tone="blue" /><Stat icon={<Wrench />} label="Service records" value={items.reduce((a, x) => a + x.history.length, 0).toString()} note="Owner + technician entries" tone="purple" /><Stat icon={<Activity />} label="Needs attention" value={needs.toString()} note="Review missing details" tone="peach" /></div></>}
          <div className="section-heading"><div><h2>{active === "Overview" ? "Your appliances" : active === "Warranty tracker" ? "Warranty tracker" : active === "Service history" ? "Recent service activity" : "Your appliances"}</h2><p>{active === "Overview" ? "A quick snapshot of the things that keep home running." : "Search and open a record to see its details."}</p></div><button className="view-all" onClick={() => setActive("My appliances")}>View all <ChevronRight size={15} /></button></div>
          <div className="toolbar"><div className="searchbox"><Search size={17} /><input placeholder="Search appliances, brands or rooms..." value={search} onChange={e => setSearch(e.target.value)} /></div><button className="filter-btn"><Filter size={16} /> Filter <ChevronDown size={14} /></button></div>
          <div className="appliance-grid">{filtered.filter(x => active !== "Warranty tracker" || x.warranty !== "Unknown").filter(x => active !== "Service history" || x.history.length > 0).map(x => <ApplianceCard key={x.id} item={x} onOpen={() => setSelected(x.id)} onQr={() => openQr(x)} />)}
            <button className="add-card" onClick={() => setModal("add")}><div className="add-circle"><Plus size={21} /></div><b>Add another appliance</b><span>Start a new digital record</span></button></div>
          <div className="bottom-note"><ShieldCheck size={16} /> <span>This is the sample demo workspace. Sign in to create cloud-backed customer records and privately store original receipts.</span></div>
        </>}
      </div>
      <footer>© 2026 FixTag · A digital service passport for every appliance <span>Built for a more informed home.</span></footer>
    </section>

    {modal && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModal(null) }}><div className="modal">
      <div className="modal-head"><div><div className="eyebrow">{modal === "add" ? "NEW RECORD" : modal === "service" ? "SERVICE HISTORY" : modal === "settings" ? "PREFERENCES" : modal === "notifications" ? "UPDATES" : "YOUR FIXTAG QR"}</div><h2>{modal === "add" ? "Add an appliance" : modal === "service" ? "Add a service entry" : modal === "settings" ? "Workspace settings" : modal === "notifications" ? "Notifications" : "Scan to open this record"}</h2></div><button className="icon-btn" onClick={() => setModal(null)}><X size={19} /></button></div>
      {modal === "add" && <form onSubmit={addAppliance} className="form-grid"><label>Appliance name<input required placeholder="e.g. Bedroom AC" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label><label>Category<select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}><option>Air Conditioner</option><option>Refrigerator</option><option>Washing Machine</option><option>Water Purifier</option><option>Geyser</option><option>Microwave</option><option>Television</option><option>Other</option></select></label><label>Brand<input required placeholder="e.g. LG" value={form.brand} onChange={e => setForm({ ...form, brand: e.target.value })} /></label><label>Model number<input placeholder="Model number" value={form.model} onChange={e => setForm({ ...form, model: e.target.value })} /></label><label>Serial number<input placeholder="Model/serial number" value={form.serial} onChange={e => setForm({ ...form, serial: e.target.value })} /></label><label>Room / location<input placeholder="e.g. Kitchen" value={form.room} onChange={e => setForm({ ...form, room: e.target.value })} /></label><label>Purchase date<input type="date" value={form.purchaseDate} onChange={e => setForm({ ...form, purchaseDate: e.target.value })} /></label><label>Warranty end date<input type="date" value={form.warrantyEnd} onChange={e => setForm({ ...form, warrantyEnd: e.target.value })} /></label><div className="full"><ReceiptOcr onFileSelected={setDemoReceiptFile} onExtract={setDemoReceiptText} /><p className="muted-line">Demo mode saves receipt text and file name in this browser only. The real signed-in workspace uploads the original document to private Supabase storage.</p><div style={{ display: "flex", gap: 12, flexWrap: "wrap", fontSize: 12 }}><a href="/demo-assets/sample-daikin-invoice.png" download>Download fictional Daikin receipt</a><a href="/demo-assets/sample-lg-washing-machine-invoice.png" download>Download fictional LG receipt</a><a href="/demo-assets/sample-daikin-ac.png" download>Download sample AC image</a><a href="/demo-assets/sample-washing-machine.png" download>Download sample washing-machine image</a></div></div><div className="form-foot"><span>Public QR shows appliance label + warranty remaining only.</span><button className="primary-btn"><Plus size={16} /> Create record</button></div></form>}
      {modal === "service" && <form onSubmit={addService} className="form-grid"><label className="full">What was done?<input required placeholder="e.g. Annual servicing" value={service.title} onChange={e => setService({ ...service, title: e.target.value })} /></label><label className="full">Repair / maintenance notes<textarea required rows={3} placeholder="Describe the issue and work performed..." value={service.detail} onChange={e => setService({ ...service, detail: e.target.value })} /></label><label>Service date<input type="date" required value={service.date} onChange={e => setService({ ...service, date: e.target.value })} /></label><label>Entry type<select value={service.who} onChange={e => setService({ ...service, who: e.target.value })}><option>Technician</option><option>Owner</option></select></label><div className="form-foot"><span>Demo entries are saved in this browser only.</span><button className="primary-btn">Save entry</button></div></form>}
      {modal === "settings" && <div className="settings-content">
        <div className="settings-row"><div><b>Demo profile</b><p>Ankita · Demo account (local browser data)</p></div><span className="soft-chip">Demo</span></div>
        <div className="settings-row"><div><b>Notifications</b><p>Show reminders for warranty and missing appliance details.</p></div><label className="switch-label"><input type="checkbox" checked={notificationsEnabled} onChange={e => setNotificationsEnabled(e.target.checked)} /> {notificationsEnabled ? "On" : "Off"}</label></div>
        <div className="settings-row"><div><b>Privacy</b><p>Demo records stay in this browser. Real customer receipts are stored privately when signed in.</p></div><ShieldCheck size={20} color="#16877a" /></div>
        <div className="settings-row"><div><b>Reset demo workspace</b><p>Restore the original sample appliances and clear locally added demo records.</p></div><button className="secondary-btn" onClick={() => { localStorage.removeItem("fixtag-demo-appliances"); setItems(initial); setSelected(null); setActive("Overview"); setModal(null); setToast("Demo workspace reset."); }}>Reset</button></div>
      </div>}
      {modal === "notifications" && <div className="notifications-content">
        {!notificationsEnabled ? <div className="empty-state"><Bell size={28} /><b>Notifications are turned off</b><p>Turn them on in Settings to see reminders here.</p></div> : <>{items.filter(x => x.warranty === "Unknown" || x.status !== "Healthy").length === 0 ? <div className="empty-state"><Check size={28} /><b>You're all caught up</b><p>No appliance reminders right now.</p></div> : items.filter(x => x.warranty === "Unknown" || x.status !== "Healthy").map(x => <div className="notification-row" key={x.id}><div className="notification-icon"><Bell size={16} /></div><div><b>{x.warranty === "Unknown" ? "Warranty details missing" : "Appliance needs attention"}</b><p>{x.name} · {x.warranty === "Unknown" ? "Add a warranty end date to track remaining coverage." : "Review this appliance record for missing or expired details."}</p><button className="text-btn" onClick={() => { setModal(null); setSelected(x.id); setActive("My appliances"); }}>View appliance</button></div></div>)}</>}
      </div>}
      {modal === "qr" && qrItem && <div className="qr-modal-content"><div className="qr-code-wrap"><QRCodeSVG value={makeDemoQrUrl(qrItem, origin || "http://localhost:3000")} size={190} level="H" /></div><h3>{qrItem.name}</h3><p>{qrItem.brand} · {qrItem.model}</p><div className="qr-id">{qrItem.id}</div><div className="notice"><CircleHelp size={15} /> Classroom demo QR. This opens a fictional public appliance record; do not print it as a customer sticker.</div><button className="secondary-btn wide" onClick={() => { navigator.clipboard?.writeText(makeDemoQrUrl(qrItem, origin || window.location.origin)); setToast("Demo QR URL copied.") }}>Copy demo QR URL</button><a className="text-btn" href={makeDemoQrUrl(qrItem, origin || "http://localhost:3000")} target="_blank" rel="noreferrer">Open public demo page</a></div>}
    </div></div>}
    {toast && <div className="toast"><Check size={17} />{toast}</div>}
  </main>;
}

function makeDemoQrUrl(item: Appliance, base: string) { const url = new URL("/demo-record", base); url.searchParams.set("name", item.name); url.searchParams.set("category", item.category); if (item.warrantyEnd && item.warrantyEnd !== "Not added") { const date = new Date(item.warrantyEnd); const end = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()); const now = new Date(); const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()); url.searchParams.set("remainingDays", String(Math.ceil((end - today) / 86400000))); } return url.toString(); }
function Status({ status }: { status: Appliance["status"] }) { return <span className={`status ${status === "Healthy" ? "healthy" : status === "Needs attention" ? "attention" : "expired"}`}><i />{status}</span> }
function Info({ label, value }: { label: string, value: string }) { return <div className="info-item"><span>{label}</span><b>{value || "Not added"}</b></div> }
function Stat({ icon, label, value, note, tone }: { icon: React.ReactNode, label: string, value: string, note: string, tone: string }) { return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></div> }
function ApplianceCard({ item, onOpen, onQr }: { item: Appliance, onOpen: () => void, onQr: () => void }) { return <div className="appliance-card"><div className="card-main" role="button" tabIndex={0} onClick={onOpen} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(); } }}><div className={`appliance-art ${item.color}`}><span>{item.icon}</span><div className="art-spark">✦</div></div><div className="card-content"><div className="card-title-row"><div><h3>{item.name}</h3><p>{item.brand} · {item.model}</p></div><button type="button" className="more-btn" aria-label={`Show QR for ${item.name}`} onClick={e => { e.stopPropagation(); onQr() }}><MoreHorizontal size={19} /></button></div><Status status={item.status} /><div className="card-meta"><span><Home size={13} />{item.room}</span><span><Clock3 size={13} />Last service: {item.lastService}</span></div></div></div><div className="card-footer"><span><ShieldCheck size={14} /> Warranty: <b>{item.warranty}</b></span><button type="button" onClick={onQr}><Smartphone size={14} /> View QR</button></div></div> }
