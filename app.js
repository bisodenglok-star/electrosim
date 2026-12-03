const SVG_NS = ['http:/', '/www.w3.org', '/2000/svg'].join('');
let nodes = JSON.parse(localStorage.getItem('custom_nodes_v2')) || [];
let wires = JSON.parse(localStorage.getItem('custom_wires_v2')) || [];
let selectedId = null, wireMode = false, wireStart = null, dragging = null;

// DATABASE LOKAL KOMPONEN MESIN LAS & ELEKTRONIKA UMUM
const PART_DB = {
  '7812': { logic: 'reg_linear', inN: 24, outN: 12, desc: 'IC Regulator Tegangan Positif +12V (1A). Pin 1: IN (+15V..35V), Pin 2: GND (0V), Pin 3: OUT (+12V).' },
  '7815': { logic: 'reg_linear', inN: 24, outN: 15, desc: 'IC Regulator Tegangan Positif +15V (1A). Pin 1: IN, Pin 2: GND, Pin 3: OUT (+15V).' },
  '7805': { logic: 'reg_linear', inN: 12, outN: 5, desc: 'IC Regulator Tegangan Positif +5V (1A). Pin 1: IN, Pin 2: GND, Pin 3: OUT (+5V).' },
  'CA3140': { logic: 'opamp_pwm', inN: 12, outN: 4.5, desc: 'BiMOS Operational Amplifier (Op-Amp). Dipakai sebagai komparator Current Control pengatur ampere mesin las.' },
  'SG3525': { logic: 'opamp_pwm', inN: 12, outN: 5.8, desc: 'IC PWM Controller. Pin 15: VCC (+12V/15V), Pin 10: Shutdown (aktif >0.7V), Pin 11 & 14: Output Pulsa A/B.' },
  '4017': { logic: 'opamp_pwm', inN: 12, outN: 5.8, desc: 'IC Decade Counter / Pembagi Pulsa pada blok Module Unit mesin las.' },
  'MCR100-6': { logic: 'switch_fet', inN: 0, outN: 0, desc: 'SCR Sensitive Gate (0.8A, 400V). Berfungsi mengunci (latch) jalur proteksi OC/Overheat jika Gate > 0.7V.' },
  '8050': { logic: 'switch_fet', inN: 5.8, outN: 11.2, desc: 'Transistor NPN (1.5A). Dipakai pada penguat Totem-Pole driver maupun osilator SMPS.' },
  '8550': { logic: 'switch_fet', inN: 5.8, outN: 11.2, desc: 'Transistor PNP (1.5A). Pasangan komplementer 8050 pada penguat Totem-Pole sebelum MOSFET driver.' },
  'IRF9Z24': { logic: 'switch_fet', inN: 11.2, outN: 12, desc: 'MOSFET P-Channel (60V, 12A). Penguat pulsa sisi atas (High-Side) penggerak Trafo GDT.' },
  'IRFZ24': { logic: 'switch_fet', inN: 11.2, outN: 12, desc: 'MOSFET N-Channel (60V, 17A). Penguat pulsa sisi bawah (Low-Side) penggerak Trafo GDT.' },
  'K2611': { logic: 'switch_fet', inN: 310, outN: 65, desc: 'MOSFET N-Channel Tegangan Tinggi (900V, 9A). Komponen switching utama inverter (Final).' },
  'IRF840': { logic: 'switch_fet', inN: 310, outN: 65, desc: 'MOSFET N-Channel (500V, 8A). Komponen switching utama pada blok Final inverter.' },
  'PC817': { logic: 'smps_trafo', inN: 24, outN: 2.5, desc: 'Optocoupler isolasi optik. Mengirim sinyal umpan balik tegangan dari sekunder ke primer SMPS.' },
  'TL431': { logic: 'zener_clamp', inN: 24, outN: 2.5, desc: 'Programmable Shunt Regulator (Referensi presisi 2.5V pada Pin Ref) untuk kendali feedback SMPS.' },
  '4148': { logic: 'rectifier', inN: 15, outN: 14.3, desc: 'Dioda Switching Cepat 1N4148 (100V, 200mA). Umumnya dipakai di jalur sinyal, proteksi, dan pelepasan muatan Gate.' }
};

function saveState() {
  localStorage.setItem('custom_nodes_v2', JSON.stringify(nodes));
  localStorage.setItem('custom_wires_v2', JSON.stringify(wires));
}

function el(tag, attrs) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  return n;
}
async function lookupPartNumber() {
  const n = nodes.find(x => x.id === selectedId);
  if (!n) return;
  const raw = document.getElementById('edPartType').value.trim().toUpperCase();
  if (!raw) return alert('Ketik dulu tipe komponennya (misal: 7812, CA3140, K2611)');

  const btn = document.getElementById('btnLookup');
  btn.textContent = '⏳ Mencari...';

  // 1. Cek Database Lokal dulu (cocok sebagian atau penuh, misal LM7812 -> 7812)
  const dbKey = Object.keys(PART_DB).find(k => raw.includes(k));
  if (dbKey) {
    const item = PART_DB[dbKey];
    n.partType = raw; n.logic = item.logic;
    n.inNorm = item.inN; n.outNorm = item.outN;
    n.inReal = item.inN; n.outReal = item.outN;
    n.dbInfo = `[Database Lokal — ${dbKey}] ${item.desc}`;
    btn.textContent = '🌐 Cek Fungsi';
    saveState(); selectNode(n.id);
    return;
  }

  // 2. Jika tidak ada di database lokal, cari otomatis di internet via Wikipedia API
  try {
    const q = encodeURIComponent(raw + ' electronics component');
    const res = await fetch(`https://wikipedia.org{q}&format=json&origin=*`);
    const data = await res.json();
    if (data.query && data.query.search && data.query.search.length > 0) {
      const top = data.query.search[0];
      const cleanSnippet = top.snippet.replace(/<[^>]*>?/gm, '');
      n.dbInfo = `[Hasil Internet: ${top.title}] ${cleanSnippet}...`;
    } else {
      n.dbInfo = `[Info Internet] Tipe "${raw}" belum ditemukan ringkasannya otomatis. Silakan sesuaikan Logika Fungsi dan Baku IN/OUT secara manual.`;
    }
  } catch (err) {
    n.dbInfo = `[Mode Offline] Tidak terhubung internet untuk mencari "${raw}".`;
  }

  btn.textContent = '🌐 Cek Fungsi';
  saveState(); selectNode(n.id);
}

function evaluateLogic(n) {
  const vin = n.inReal, vout = n.outReal, target = n.outNorm;
  const tol = Math.max(1.0, target * 0.12);

  if (n.logic === 'power_src') {
    if (vout <= 5) return { st: 'DANGER', title: 'Sumber Daya Mati / Sekring Putus (0V)', msg: `Tidak ada tegangan keluar dari sumber daya (${vout}V). Cek kabel PLN, sakelar utama, atau sekring.` };
    if (vout < target - tol) return { st: 'WARN', title: `Tegangan Sumber Drop (${vout}V < ${target}V)`, msg: `Suplai sumber daya turun dari standar ${target}V.` };
    return { st: 'OK', title: 'Sumber Daya Aktif Normal', msg: `Menyuplai tegangan ${vout}V ke rangkaian.` };
  }
  if (n.logic === 'reg_linear') {
    if (vin < target + 2 && vout < target - 1)
      return { st: 'WARN', title: 'Dropout Voltage (IN Kurang)', msg: `Regulator ${n.partType || n.name} butuh IN min ${(target + 2.5).toFixed(1)}V untuk ${target}V. Karena IN real ${vin}V, OUT ikut turun ke ${vout}V.` };
    if (Math.abs(vout - vin) <= 1.5 && vin > target + 3)
      return { st: 'DANGER', title: 'Regulator Bypass / Floating GND!', msg: `OUT (${vout}V) sama dengan IN (${vin}V)! Penyebab: 1) Pin IN-OUT ${n.partType || n.name} SHORT, atau 2) Pin GND putus/retak solderan.` };
    if (vin >= target + 2.5 && vout <= 1)
      return { st: 'DANGER', title: 'Regulator Putus / Beban Short', msg: `IN masuk (${vin}V) tapi OUT ${vout}V. Cek komponen mati atau jalur beban setelahnya short ke GND.` };
  }
  if (n.logic === 'rectifier') {
    if (vin >= 50 && vout < vin * 1.15 && vout > 5)
      return { st: 'WARN', title: 'Penyearah Pincang / Elko Kering', msg: `${vin}V AC seharusnya menjadi ~${(vin * 1.41).toFixed(0)}V DC. Terukur ${vout}V berarti 1 dioda putus atau elko kering.` };
    if (vin >= 10 && vout <= 1)
      return { st: 'DANGER', title: 'Dioda Putus / Jalur Beban Short', msg: `Tegangan masuk ${vin}V tapi keluar ${vout}V.` };
  }
  if (n.logic === 'filter_cap' && vout < vin * 0.85)
    return { st: 'WARN', title: 'Kapasitor Kering (High ESR)', msg: `Tegangan jatuh dari ${vin}V ke ${vout}V.` };
  if (n.logic === 'smps_trafo') {
    if (vin >= 50 && vout > target + 3)
      return { st: 'DANGER', title: 'Feedback SMPS Putus (Over-Voltage)', msg: `OUT melonjak ke ${vout}V (normal ${target}V). Jalur feedback (Zener/Opto/TL431) terputus.` };
    if (vin >= 50 && vout <= 1)
      return { st: 'DANGER', title: 'SMPS Gagal Start / Beban Short', msg: `IN ${vin}V ada, tapi OUT ${vout}V. Cek resistor startup, transistor switching, atau beban short.` };
  }
  if (n.logic === 'res_series' && vin > 2 && vout <= 0.2)
    return { st: 'DANGER', title: 'Resistor Putus (Open) / Beban Short', msg: `IN ${vin}V tidak tembus ke OUT (${vout}V).` };
  if (n.logic === 'switch_fet' && vin >= 3 && vout <= 0.5 && target > 2)
    return { st: 'DANGER', title: `${n.partType || 'Transistor/MOSFET'} Gagal Menghantar`, msg: `Sinyal kendali/suplai masuk (${vin}V) tapi OUT ${vout}V.` };
  if (n.logic === 'zener_clamp' && vout > target + 1.5)
    return { st: 'DANGER', title: 'Zener / Pembatas Bocor (Over-Voltage)', msg: `Tegangan tembus ke ${vout}V melewati batas (${target}V).` };
  if (n.logic === 'opamp_pwm' && (vout > target + tol || vout < target - tol))
    return { st: 'DANGER', title: `Sinyal Output ${n.partType || 'IC'} Menyimpang (${vout}V)`, msg: `Dengan IN ${vin}V, output seharusnya sekitar ${target}V.` };

  if (vout > target + tol) return { st: 'DANGER', title: `Tegangan Berlebih (${vout}V > ${target}V)`, msg: `OUT real melebihi batas baku (${target}V).` };
  if (vout < target - tol) return { st: 'WARN', title: `Tegangan Drop (${vout}V < ${target}V)`, msg: `OUT real turun di bawah standar (${target}V).` };
  return { st: 'OK', title: 'Komponen Bekerja Normal', msg: `IN (${vin}V) -> OUT (${vout}V) sesuai logika fungsi (${target}V).` };
}

const DEFAULT_PRESET = {
  source:     { name: 'PLN / VCC', part: 'AC 220V', val: '220V', logic: 'power_src', inN: 220, outN: 220 },
  resistor:   { name: 'R1', part: '', val: '10K', logic: 'res_series', inN: 12, outN: 6 },
  cap:        { name: 'C1', part: '', val: '1000uF', logic: 'filter_cap', inN: 24, outN: 24 },
  diode:      { name: 'D1', part: '4148', val: '', logic: 'rectifier', inN: 15, outN: 14.3 },
  transistor: { name: 'Q1', part: '8050', val: '', logic: 'switch_fet', inN: 5.8, outN: 11.2 },
  ic:         { name: 'U1', part: '7812', val: '', logic: 'reg_linear', inN: 24, outN: 12 },
  trafo:      { name: 'T1', part: 'SMPS', val: '', logic: 'smps_trafo', inN: 310, outN: 24 },
  gnd:        { name: 'GND', part: '', val: '0V', logic: 'pass_wire', inN: 0, outN: 0 }
};

function addNode(type) {
  const p = DEFAULT_PRESET[type];
  const id = 'N_' + Date.now();
  const dbInfo = p.part && PART_DB[p.part] ? `[Database Lokal — ${p.part}] ${PART_DB[p.part].desc}` : '';
  nodes.push({
    id, type, name: p.name, partType: p.part, val: p.val, logic: p.logic, dbInfo,
    x: 160 + (nodes.length % 5) * 95, y: 150 + (nodes.length % 2) * 85, rot: 0,
    inNorm: p.inN, outNorm: p.outN, inReal: p.inN, outReal: p.outN
  });
  saveState(); selectNode(id);
}

function getSymbolSVG(type, col) {
  if (type === 'source') return `<circle cx="0" cy="0" r="18" fill="#090d16" stroke="#fbbf24" stroke-width="2.2"/><path d="M-8,0 Q-4,-8 0,0 T8,0" fill="none" stroke="#fbbf24" stroke-width="2"/><line x1="18" y1="0" x2="26" y2="0" stroke="#fbbf24" stroke-width="2"/>`;
  if (type === 'resistor') return `<rect x="-26" y="-10" width="52" height="20" fill="#090d16"/><polyline points="-26,0 -18,0 -14,-8 -7,8 0,-8 7,8 14,-8 18,0 26,0" fill="none" stroke="${col}" stroke-width="2.2"/>`;
  if (type === 'cap') return `<rect x="-14" y="-12" width="28" height="24" fill="#090d16"/><line x1="-24" y1="0" x2="-4" y2="0" stroke="${col}" stroke-width="2"/><line x1="-4" y1="-11" x2="-4" y2="11" stroke="#34d399" stroke-width="2.5"/><line x1="4" y1="-11" x2="4" y2="11" stroke="#34d399" stroke-width="2.5"/><line x1="4" y1="0" x2="24" y2="0" stroke="${col}" stroke-width="2"/>`;
  if (type === 'diode') return `<line x1="-24" y1="0" x2="24" y2="0" stroke="${col}" stroke-width="2"/><polygon points="-8,-9 -8,9 9,0" fill="#a855f7"/><line x1="9" y1="-9" x2="9" y2="9" stroke="#e9d5ff" stroke-width="2"/>`;
  if (type === 'transistor') return `<circle cx="0" cy="0" r="18" fill="#090d16" stroke="${col}" stroke-width="1.6"/><line x1="-6" y1="-10" x2="-6" y2="10" stroke="${col}" stroke-width="2.5"/><line x1="-20" y1="0" x2="-6" y2="0" stroke="${col}" stroke-width="2"/><line x1="-6" y1="-5" x2="10" y2="-14" stroke="${col}" stroke-width="2"/><line x1="-6" y1="5" x2="10" y2="14" stroke="${col}" stroke-width="2"/>`;
  if (type === 'trafo') return `<path d="M-8,-12 Q-2,-6 -8,0 Q-2,6 -8,12 M8,-12 Q2,-6 8,0 Q2,6 8,12" fill="none" stroke="#fbbf24" stroke-width="2"/><line x1="-2" y1="-12" x2="-2" y2="12" stroke="#94a3b8" stroke-width="1.5"/><line x1="2" y1="-12" x2="2" y2="12" stroke="#94a3b8" stroke-width="1.5"/>`;
  if (type === 'gnd') return `<line x1="0" y1="-14" x2="0" y2="0" stroke="${col}" stroke-width="2"/><line x1="-14" y1="0" x2="14" y2="0" stroke="#e2e8f0" stroke-width="2.2"/><line x1="-9" y1="5" x2="9" y2="5" stroke="#e2e8f0" stroke-width="2"/><line x1="-4" y1="10" x2="4" y2="10" stroke="#e2e8f0" stroke-width="2"/>`;
  return `<rect x="-20" y="-12" width="40" height="24" rx="4" fill="#090d16" stroke="${col}" stroke-width="2"/><line x1="-26" y1="0" x2="-20" y2="0" stroke="${col}" stroke-width="2"/><line x1="20" y1="0" x2="26" y2="0" stroke="${col}" stroke-width="2"/>`;
}

function render() {
  const wiresL = document.getElementById('wiresLayer');
  const compsL = document.getElementById('componentsLayer');
  wiresL.innerHTML = ''; compsL.innerHTML = '';

  wires.forEach(w => {
    const a = nodes.find(x => x.id === w.from), b = nodes.find(x => x.id === w.to);
    if (!a || !b) return;
    const ev = evaluateLogic(a);
    const midX = (a.x + b.x) / 2;
    const d = `M ${a.x} ${a.y} L ${midX} ${a.y} L ${midX} ${b.y} L ${b.x} ${b.y}`;
    wiresL.appendChild(el('path', { d, fill: 'none', stroke: ev.st === 'OK' ? '#38bdf8' : '#ef4444', 'stroke-width': 2 }));
  });

  nodes.forEach(n => {
    const ev = evaluateLogic(n);
    const isSel = selectedId === n.id;
    const col = ev.st === 'DANGER' ? '#ef4444' : (ev.st === 'WARN' ? '#f59e0b' : (isSel ? '#fbbf24' : '#38bdf8'));
    const g = el('g', { transform: `translate(${n.x}, ${n.y})`, style: 'cursor:move' });

    if (isSel || ev.st !== 'OK') {
      g.appendChild(el('rect', { x: -34, y: -24, width: 68, height: 48, rx: 8, fill: ev.st !== 'OK' ? 'rgba(239,68,68,0.15)' : 'rgba(251,191,36,0.1)', stroke: col, 'stroke-dasharray': '3 2' }));
    }

    const sym = el('g', { transform: `rotate(${n.rot})` });
    sym.innerHTML = getSymbolSVG(n.type, col);
    g.appendChild(sym);

    const lbl = el('text', { x: 0, y: -28, 'text-anchor': 'middle', fill: '#f8fafc', 'font-size': 10, 'font-weight': 'bold' });
    const subTag = n.partType || n.val;
    lbl.textContent = subTag ? `${n.name} [${subTag}]` : n.name;
    g.appendChild(lbl);

    if (n.type !== 'gnd') {
      const io = el('text', { x: 0, y: 34, 'text-anchor': 'middle', fill: ev.st === 'OK' ? '#34d399' : '#fca5a5', 'font-size': 9, 'font-weight': 'bold' });
      io.textContent = n.type === 'source' ? `OUT: ${n.outReal}V` : `IN:${n.inReal}V → OUT:${n.outReal}V`;
      g.appendChild(io);
    }

    g.onpointerdown = (e) => {
      e.stopPropagation();
      if (wireMode) {
        if (!wireStart) wireStart = n.id;
        else if (wireStart !== n.id) {
          const a = nodes.find(x => x.id === wireStart), b = n;
          if (a && b) {
            const aIsSrc = a.type === 'source' || (b.type !== 'source' && a.outNorm >= b.inNorm);
            const src = aIsSrc ? a : b, dst = aIsSrc ? b : a;
            dst.inNorm = src.outNorm; dst.inReal = src.outReal;
            if (['filter_cap', 'res_series', 'pass_wire'].includes(dst.logic)) { dst.outNorm = src.outNorm; dst.outReal = src.outReal; }
            wires.push({ from: src.id, to: dst.id });
            wireStart = null; toggleWireMode(); saveState(); selectNode(dst.id);
          }
        }
        return;
      }
      selectNode(n.id);
      dragging = { id: n.id, ox: e.clientX, oy: e.clientY, sx: n.x, sy: n.y };
    };
    compsL.appendChild(g);
  });
}
const svg = document.getElementById('schematicSvg');
function applyViewBox() { svg.setAttribute('viewBox', `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`); }
applyViewBox();

function zoomCanvas(factor) {
  const cx = viewBox.x + viewBox.w / 2, cy = viewBox.y + viewBox.h / 2;
  viewBox.w = Math.max(400, Math.min(2800, viewBox.w * factor));
  viewBox.h = Math.max(220, Math.min(1600, viewBox.h * factor));
  viewBox.x = cx - viewBox.w / 2; viewBox.y = cy - viewBox.h / 2;
  applyViewBox();
}
function resetZoom() { viewBox = { x: 0, y: 0, w: 1200, h: 680 }; applyViewBox(); }
function togglePanMode() { panMode = !panMode; document.getElementById('btnPan').classList.toggle('btn-active', panMode); }

svg.onpointerdown = (e) => { if (panMode) panning = { ox: e.clientX, oy: e.clientY, vx: viewBox.x, vy: viewBox.y }; };
svg.onpointermove = (e) => {
  const r = svg.getBoundingClientRect();
  if (panning && panMode) {
    viewBox.x = panning.vx - (e.clientX - panning.ox) * (viewBox.w / r.width);
    viewBox.y = panning.vy - (e.clientY - panning.oy) * (viewBox.h / r.height);
    applyViewBox(); return;
  }
  if (!dragging) return;
  const n = nodes.find(x => x.id === dragging.id);
  if (n) {
    n.x = Math.round((dragging.sx + (e.clientX - dragging.ox) * (viewBox.w / r.width)) / 12) * 12;
    n.y = Math.round((dragging.sy + (e.clientY - dragging.oy) * (viewBox.h / r.height)) / 12) * 12;
    render();
  }
};
svg.onpointerup = () => { panning = null; if (dragging) { dragging = null; saveState(); } };

function selectNode(id) {
  selectedId = id;
  const n = nodes.find(x => x.id === id);
  document.getElementById('inspectorEmpty').style.display = n ? 'none' : 'block';
  document.getElementById('inspectorPanel').style.display = n ? 'block' : 'none';
  document.getElementById('dbInfoBox').style.display = (n && n.dbInfo) ? 'block' : 'none';
  if (!n) { render(); return; }
  document.getElementById('edPartType').value = n.partType || '';
  document.getElementById('edName').value = n.name;
  document.getElementById('edVal').value = n.val;
  document.getElementById('edLogic').value = n.logic;
  document.getElementById('edInNorm').value = n.inNorm;
  document.getElementById('edOutNorm').value = n.outNorm;
  document.getElementById('inReal').value = n.inReal;
  document.getElementById('outReal').value = n.outReal;
  if (n.dbInfo) document.getElementById('dbInfoText').textContent = n.dbInfo;
  const ev = evaluateLogic(n);
  const box = document.getElementById('diagBox');
  box.className = ev.st === 'DANGER' ? 'res-box res-danger' : (ev.st === 'WARN' ? 'res-box res-warn' : 'res-box res-ok');
  box.innerHTML = `<b>${ev.st === 'DANGER' ? '🚨' : (ev.st === 'WARN' ? '⚠️' : '✅')} ${ev.title}</b><br/><br/>${ev.msg}`;
  render();
}

function updateNode() { const n = nodes.find(x => x.id === selectedId); if (!n) return; n.partType = document.getElementById('edPartType').value.toUpperCase(); n.name = document.getElementById('edName').value; n.val = document.getElementById('edVal').value; n.logic = document.getElementById('edLogic').value; n.inNorm = parseFloat(document.getElementById('edInNorm').value) || 0; n.outNorm = parseFloat(document.getElementById('edOutNorm').value) || 0; saveState(); selectNode(n.id); }
function simulateReal() { const n = nodes.find(x => x.id === selectedId); if (!n) return; n.inReal = parseFloat(document.getElementById('inReal').value) || 0; n.outReal = parseFloat(document.getElementById('outReal').value) || 0; wires.filter(w => w.from === n.id).forEach(w => { const next = nodes.find(x => x.id === w.to); if (next) next.inReal = n.outReal; }); saveState(); selectNode(n.id); }
function rotateNode() { const n = nodes.find(x => x.id === selectedId); if (n) { n.rot = (n.rot + 90) % 360; saveState(); render(); } }
function deleteNode() { nodes = nodes.filter(x => x.id !== selectedId); wires = wires.filter(w => w.from !== selectedId && w.to !== selectedId); selectedId = null; saveState(); selectNode(null); }
function toggleWireMode() { wireMode = !wireMode; wireStart = null; document.getElementById('btnWire').classList.toggle('btn-active', wireMode); }
function undoWire() { wires.pop(); saveState(); render(); }
function clearCanvas() { if (confirm('Kosongkan seluruh kanvas?')) { nodes = []; wires = []; selectedId = null; saveState(); selectNode(null); } }
function exportJSON() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ nodes, wires }, null, 2)], { type: 'application/json' })); a.download = 'skema-saya.json'; a.click(); }
function importJSON(e) { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = (ev) => { const d = JSON.parse(ev.target.result); nodes = d.nodes || []; wires = d.wires || []; saveState(); selectNode(nodes[0]?.id || null); }; r.readAsText(f); }

render();
