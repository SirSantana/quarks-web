'use client';

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';

/* ============================================================
   Utilidades
   ============================================================ */

const SHORT_LIMIT = 60; // segundos: <= 60 = video corto
const MONEY_RE = /ingreso|revenue|earn|monetiz/i; // columnas de dinero
const TOTAL_KEY = 'Ingresos totales (suma)'; // columna calculada si hay 2+ columnas de ingresos
const RPM_KEY = 'RPnpm M (USD)'; // columna calculada: ingresos por cada 1.000 de alcance

const nf = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 });
const nfCompact = new Intl.NumberFormat('es', { notation: 'compact', maximumFractionDigits: 1 });
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const usdFine = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

const pad = (n) => String(n).padStart(2, '0');

function detectDelimiter(text) {
  const firstLine = (text.split(/\r?\n/, 1)[0] || '').replace(/"[^"]*"/g, '');
  let best = ',';
  let max = -1;
  for (const d of [',', ';', '\t']) {
    const count = firstLine.split(d).length - 1;
    if (count > max) {
      max = count;
      best = d;
    }
  }
  return best;
}

// Parser CSV completo: soporta comillas, comillas escapadas y saltos de línea dentro de campos
function parseCSV(text, delim) {
  const rows = [];
  let row = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i++;
        } else inQ = false;
      } else cur += c;
    } else if (c === '"') {
      inQ = true;
    } else if (c === delim) {
      row.push(cur);
      cur = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cur);
      cur = '';
      rows.push(row);
      row = [];
    } else cur += c;
  }
  if (cur !== '' || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v.trim() !== ''));
}

function parseNumber(v) {
  if (v === null || v === undefined) return NaN;
  let s = String(v).trim();
  if (s === '') return NaN;
  s = s.replace(/[%$€£\s]/g, '');
  if (!/^-?[\d.,]+$/.test(s)) return NaN;
  const hasComma = s.includes(',');
  const hasDot = s.includes('.');
  if (hasComma && hasDot) {
    if (s.lastIndexOf('.') > s.lastIndexOf(',')) s = s.replace(/,/g, '');
    else s = s.replace(/\./g, '').replace(',', '.');
  } else if (hasComma) {
    s = /^-?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  } else if (hasDot) {
    if (/^-?\d{1,3}(\.\d{3}){2,}$/.test(s)) s = s.replace(/\./g, '');
    else if ((s.match(/\./g) || []).length > 1) return NaN; // p. ej. 25.08.2025 es fecha, no número
  }
  const n = parseFloat(s);
  return Number.isNaN(n) ? NaN : n;
}

// Acepta AAAA-MM-DD[THH:mm[:ss]] y DD/MM/AAAA o MM/DD/AAAA (según `mdy`), con hora opcional (24h o AM/PM)
function parseDate(v, mdy = false) {
  const s = String(v ?? '').trim();
  const T = '(?:[T\\s,]+(\\d{1,2}):(\\d{2})(?::(\\d{2}))?\\s*([AaPp][Mm])?)?';
  const clock = (h, mi, ap) => {
    let hh = +(h || 0);
    if (ap) {
      const pm = /p/i.test(ap);
      if (pm && hh < 12) hh += 12;
      if (!pm && hh === 12) hh = 0;
    }
    return [hh, +(mi || 0)];
  };
  let m = s.match(new RegExp('^(\\d{4})-(\\d{2})-(\\d{2})' + T));
  if (m) {
    const [hh, mm] = clock(m[4], m[5], m[7]);
    return new Date(+m[1], +m[2] - 1, +m[3], hh, mm).getTime();
  }
  m = s.match(new RegExp('^(\\d{1,2})[/.-](\\d{1,2})[/.-](\\d{4})' + T));
  if (m) {
    const a = +m[1];
    const b = +m[2];
    const day = mdy ? b : a;
    const mon = mdy ? a : b;
    if (mon < 1 || mon > 12 || day < 1 || day > 31) return NaN;
    const [hh, mm] = clock(m[4], m[5], m[7]);
    return new Date(+m[3], mon - 1, day, hh, mm).getTime();
  }
  return NaN;
}

function formatDuration(s) {
  if (!Number.isFinite(s)) return '–';
  s = Math.round(s);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

function formatDate(t, withTime = false) {
  const d = new Date(t);
  const base = d.toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' });
  return withTime ? `${base} · ${pad(d.getHours())}:${pad(d.getMinutes())}` : base;
}

function csvEscape(v) {
  const s = String(v ?? '');
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// Datos de ejemplo (se procesan por el mismo pipeline que un CSV real)
function buildSample() {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const topics = ['Receta rápida de', 'Tutorial de', 'Reseña de', 'Cómo hacer', 'Tips para', 'Detrás de cámaras:', 'Reacción a', 'Guía completa de'];
  const subjects = ['arepas', 'café de origen', 'fotografía móvil', 'rutina de ejercicio', 'edición de video', 'finanzas personales', 'viaje a Cartagena', 'productividad', 'cocina saludable', 'setup de escritorio'];
  const rows = [[
    'ID del video', 'Título', 'Fecha de publicación', 'Duración (segundos)', 'Alcance',
    'Visualizaciones', 'Me gusta', 'Comentarios', 'Ingresos aproximados por monetización de contenido',
  ]];
  for (let i = 0; i < 80; i++) {
    const short = rnd() < 0.55;
    const dur = short ? Math.floor(8 + rnd() * 52) : Math.floor(90 + rnd() * 1100);
    const reach = Math.floor(Math.pow(rnd(), 2.2) * (short ? 250000 : 90000) + 500);
    const views = Math.floor(reach * (0.35 + rnd() * 0.45));
    const likes = Math.floor(views * (0.02 + rnd() * 0.08));
    const comments = Math.floor(likes * (0.03 + rnd() * 0.1));
    const rpm = short ? 0.04 + rnd() * 0.08 : 0.8 + rnd() * 2.2;
    const d = new Date(2026, 0, 1 + Math.floor(i * 3.6));
    rows.push([
      `vid_${1000 + i}`,
      `${pick(topics)} ${pick(subjects)}`,
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      String(dur),
      String(reach),
      String(views),
      String(likes),
      String(comments),
      ((views / 1000) * rpm).toFixed(2),
    ]);
  }
  return rows;
}

/* ============================================================
   Iconos y piezas pequeñas
   ============================================================ */

const ICONS = {
  search: ['M21 21l-4.3-4.3', 'M11 18a7 7 0 100-14 7 7 0 000 14z'],
  upload: ['M12 16V4', 'M7 9l5-5 5 5', 'M5 20h14'],
  download: ['M12 4v12', 'M7 11l5 5 5-5', 'M5 20h14'],
  columns: ['M4 5h16v14H4z', 'M9 5v14', 'M15 5v14'],
  x: ['M6 6l12 12', 'M18 6L6 18'],
  up: ['M6 15l6-6 6 6'],
  down: ['M6 9l6 6 6-6'],
  left: ['M15 6l-6 6 6 6'],
  right: ['M9 6l6 6-6 6'],
  file: ['M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z', 'M14 3v5h5'],
  reset: ['M4 4v6h6', 'M20 12a8 8 0 10-3 6.3'],
  chart: ['M4 20V10', 'M10 20V4', 'M16 20v-8', 'M22 20H2'],
  copy: ['M9 9h10v10H9z', 'M5 15V5h10'],
  spark: ['M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z'],
  rows: ['M4 6h16', 'M4 12h16', 'M4 18h16'],
};

function Icon({ name, className = 'w-4 h-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {ICONS[name].map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

function Kpi({ label, value, sub, dark }) {
  return (
    <div
      className={
        dark
          ? 'rounded-2xl bg-slate-900 p-5 text-white shadow-lg shadow-slate-900/10'
          : 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'
      }
    >
      <p className={dark ? 'text-xs font-medium text-slate-400' : 'text-xs font-medium text-slate-500'}>{label}</p>
      <p
        className={
          dark
            ? 'mt-2 text-3xl font-semibold tracking-tight tabular-nums text-emerald-300'
            : 'mt-2 text-3xl font-semibold tracking-tight tabular-nums text-slate-900'
        }
      >
        {value}
      </p>
      {sub && <p className={dark ? 'mt-1 text-xs text-slate-400' : 'mt-1 text-xs text-slate-500'}>{sub}</p>}
    </div>
  );
}

const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';
const labelCls = 'mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500';
const ghostBtn =
  'inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-40 disabled:cursor-not-allowed';
const primaryBtn =
  'inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40';

/* ============================================================
   Página
   ============================================================ */

export default function Page() {
  const [data, setData] = useState([]);
  const [headers, setHeaders] = useState([]);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);

  const [search, setSearch] = useState('');
  const [segment, setSegment] = useState('all'); // all | short | long
  const [numFilter, setNumFilter] = useState({ col: '', min: '', max: '' });
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [sort, setSort] = useState({ key: null, dir: 'desc' });
  const [hidden, setHidden] = useState(() => new Set());
  const [dense, setDense] = useState(false);
  const [pageSize, setPageSize] = useState(50);
  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] = useState(null);
  const [metric, setMetric] = useState('');
  const [showInsights, setShowInsights] = useState(true);
  const [colMenu, setColMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const [overrides, setOverrides] = useState({}); // columnas clave elegidas a mano
  const [dateOrder, setDateOrder] = useState('auto'); // auto | dmy | mdy
  const [cfgOpen, setCfgOpen] = useState(false);
  const [autoHidden, setAutoHidden] = useState(0);

  const fileRef = useRef(null);
  const searchRef = useRef(null);
  const menuRef = useRef(null);
  const cfgRef = useRef(null);
  const dragCounter = useRef(0);

  /* ---------- Carga de datos ---------- */

  const ingest = useCallback((rows, name) => {
    if (!rows || rows.length < 2) {
      setError('El archivo no contiene filas de datos. Revisa que tenga encabezados y al menos una fila.');
      return;
    }
    const seen = {};
    const hdrs = rows[0].map((h, i) => {
      let base = h.trim() || `Columna ${i + 1}`;
      if (seen[base]) {
        seen[base]++;
        base = `${base} (${seen[base]})`;
      } else seen[base] = 1;
      return base;
    });
    const objs = rows.slice(1).map((vals, i) => {
      const o = { _i: i, _s: vals.join(' ').toLowerCase() };
      hdrs.forEach((h, j) => {
        o[h] = (vals[j] ?? '').trim();
      });
      return o;
    });
    // Si hay varias columnas de ingresos, se agrega una columna con la suma por fila
    let finalHdrs = hdrs;
    const moneyIdx = hdrs.map((h, i) => (MONEY_RE.test(h) ? i : -1)).filter((i) => i >= 0);
    if (moneyIdx.length >= 2) {
      const cols = moneyIdx.map((i) => hdrs[i]);
      objs.forEach((o) => {
        let s = 0;
        let any = false;
        cols.forEach((c) => {
          const v = parseNumber(o[c]);
          if (!Number.isNaN(v)) {
            s += v;
            any = true;
          }
        });
        o[TOTAL_KEY] = any ? String(Math.round(s * 1e6) / 1e6) : '';
      });
      finalHdrs = [...hdrs];
      finalHdrs.splice(moneyIdx[moneyIdx.length - 1] + 1, 0, TOTAL_KEY);
    }
    // Columna RPM por fila = ingresos / alcance × 1.000
    const pickCol = (res) => {
      for (const re of res) {
        const h = finalHdrs.find((c) => re.test(c));
        if (h) return h;
      }
      return undefined;
    };
    const revCol = finalHdrs.includes(TOTAL_KEY) ? TOTAL_KEY : pickCol([/monetizaci/i, MONEY_RE]);
    const reachCol = pickCol([/^alcance$/i, /alcance|reach/i]);
    if (revCol && reachCol) {
      objs.forEach((o) => {
        const rv = parseNumber(o[revCol]);
        const rc = parseNumber(o[reachCol]);
        o[RPM_KEY] = !Number.isNaN(rv) && !Number.isNaN(rc) && rc > 0 ? String(Math.round((rv / rc) * 1000 * 1e6) / 1e6) : '';
      });
      finalHdrs = [...finalHdrs];
      finalHdrs.splice(finalHdrs.indexOf(revCol) + 1, 0, RPM_KEY);
    }
    setError('');
    setHeaders(finalHdrs);
    setData(objs);
    setFileName(name);
    setSearch('');
    setSegment('all');
    setNumFilter({ col: '', min: '', max: '' });
    setDateFrom('');
    setDateTo('');
    setSort({ key: null, dir: 'desc' });
    setHidden(new Set());
    setPage(1);
    setMetric('');
    setSelectedId(null);
    setOverrides({});
    setDateOrder('auto');
  }, []);

  const handleFile = useCallback(
    async (file) => {
      if (!file) return;
      if (!/\.(csv|tsv|txt)$/i.test(file.name)) {
        setError('Selecciona un archivo con extensión .csv');
        return;
      }
      try {
        const buf = await file.arrayBuffer();
        let text = new TextDecoder('utf-8').decode(buf);
        if (text.includes('\uFFFD')) text = new TextDecoder('windows-1252').decode(buf);
        text = text.replace(/^\uFEFF/, '');
        ingest(parseCSV(text, detectDelimiter(text)), file.name);
      } catch {
        setError('No se pudo leer el archivo. Intenta exportarlo de nuevo.');
      }
    },
    [ingest]
  );

  const loadSample = () => ingest(buildSample(), 'datos-de-ejemplo.csv');

  /* ---------- Metadatos de columnas ---------- */

  const meta = useMemo(() => {
    const m = {};
    headers.forEach((h) => {
      const vals = data.map((r) => r[h]).filter((v) => v !== '' && v != null);
      const n = vals.length;
      if (!n || /(^|\s)id(\s|$)|identificador/i.test(h)) {
        m[h] = { type: 'text' };
        return;
      }
      const nums = vals.filter((v) => !Number.isNaN(parseNumber(v))).length;
      if (nums / n >= 0.8) {
        m[h] = { type: 'number' };
        return;
      }
      const dates = vals.filter((v) => !Number.isNaN(parseDate(v)) || !Number.isNaN(parseDate(v, true))).length;
      if (dates / n >= 0.8) {
        // ¿Día/Mes o Mes/Día? Se deduce si algún valor tiene un número > 12
        let dayFirst = false;
        let monthFirst = false;
        vals.forEach((v) => {
          const mm = String(v).match(/^(\d{1,2})[/.-](\d{1,2})[/.-]\d{4}/);
          if (mm) {
            if (+mm[1] > 12) dayFirst = true;
            if (+mm[2] > 12) monthFirst = true;
          }
        });
        m[h] = { type: 'date', mdy: monthFirst && !dayFirst };
      } else m[h] = { type: 'text' };
    });
    return m;
  }, [data, headers]);

  const numericCols = useMemo(() => headers.filter((h) => meta[h]?.type === 'number'), [headers, meta]);

  // Detección automática por prioridad de patrones (el primer patrón que coincida gana)
  const autoRoles = useMemo(() => {
    const pick = (patterns, type) => {
      for (const re of patterns) {
        const h = headers.find((c) => re.test(c) && (!type || meta[c]?.type === type));
        if (h) return h;
      }
      return undefined;
    };
    return {
      title:
        pick([/^t[ií]tulo$/i, /^title$/i, /t[ií]tulo|title/i], 'text') ||
        headers.find((c) => meta[c]?.type === 'text' && !/identificador|(^|\s)id(\s|$)|p[aá]gina|page/i.test(c)) ||
        headers[0],
      duration: pick([/duraci[oó]n.*seg|duration/i, /duraci|length/i], 'number'),
      revenue: pick([/^ingresos totales \(suma\)$/i, /monetizaci/i, /ingreso|revenue|earn/i], 'number'),
      reach: pick([/^alcance$/i, /alcance|reach/i, /impresi/i, /reproducciones|visualiz|views/i], 'number'),
      date: pick([/publicaci|publish/i, /fecha|date/i], 'date') || headers.find((c) => meta[c]?.type === 'date'),
    };
  }, [headers, meta]);

  const roles = useMemo(() => {
    const r = { ...autoRoles };
    Object.keys(overrides).forEach((k) => {
      if (overrides[k] === '__none') r[k] = undefined;
      else if (overrides[k] && headers.includes(overrides[k])) r[k] = overrides[k];
    });
    return r;
  }, [autoRoles, overrides, headers]);

  // Formato de fecha (Día/Mes o Mes/Día) por columna
  const mdyMap = useMemo(() => {
    const o = {};
    headers.forEach((h) => {
      if (meta[h]?.type === 'date') o[h] = dateOrder === 'auto' ? !!meta[h].mdy : dateOrder === 'mdy';
    });
    return o;
  }, [headers, meta, dateOrder]);

  // Al cargar: orden inicial inteligente y ocultar columnas vacías o sin variación
  useEffect(() => {
    if (!data.length) return;
    setSort({ key: roles.revenue || roles.reach || null, dir: 'desc' });
    const keep = new Set(Object.values(roles).filter(Boolean));
    const auto = new Set();
    headers.forEach((h) => {
      if (keep.has(h)) return;
      const distinct = new Set();
      for (let i = 0; i < data.length && distinct.size < 2; i++) distinct.add(data[i][h]);
      if (distinct.size <= 1 && (data.length > 1 || data[0][h] === '')) auto.add(h);
    });
    const finalSet = auto.size >= headers.length ? new Set() : auto;
    setHidden(finalSet);
    setAutoHidden(finalSet.size);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const activeMetric =
    metric && numericCols.includes(metric) ? metric : roles.revenue || roles.reach || numericCols[0] || '';

  /* ---------- Filtrado, orden, paginación ---------- */

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const fromT = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const toT = dateTo ? new Date(`${dateTo}T23:59:59`).getTime() : null;
    const nMin = numFilter.col && numFilter.min !== '' && Number.isFinite(parseFloat(numFilter.min)) ? parseFloat(numFilter.min) : null;
    const nMax = numFilter.col && numFilter.max !== '' && Number.isFinite(parseFloat(numFilter.max)) ? parseFloat(numFilter.max) : null;

    return data.filter((r) => {
      if (q && !r._s.includes(q)) return false;
      if (roles.duration && segment !== 'all') {
        const d = parseNumber(r[roles.duration]);
        if (Number.isNaN(d)) return false;
        if (segment === 'short' && d > SHORT_LIMIT) return false;
        if (segment === 'long' && d <= SHORT_LIMIT) return false;
      }
      if (nMin !== null || nMax !== null) {
        const v = parseNumber(r[numFilter.col]);
        if (Number.isNaN(v)) return false;
        if (nMin !== null && v < nMin) return false;
        if (nMax !== null && v > nMax) return false;
      }
      if ((fromT !== null || toT !== null) && roles.date) {
        const t = parseDate(r[roles.date], mdyMap[roles.date]);
        if (Number.isNaN(t)) return false;
        if (fromT !== null && t < fromT) return false;
        if (toT !== null && t > toT) return false;
      }
      return true;
    });
  }, [data, search, segment, numFilter, dateFrom, dateTo, roles, mdyMap]);

  const sorted = useMemo(() => {
    if (!sort.key) return filtered;
    const type = meta[sort.key]?.type;
    const dir = sort.dir === 'asc' ? 1 : -1;
    const val = (r) =>
      type === 'number'
        ? parseNumber(r[sort.key])
        : type === 'date'
        ? parseDate(r[sort.key], mdyMap[sort.key])
        : r[sort.key];
    const isEmpty = (x) => x === '' || x === undefined || (typeof x === 'number' && Number.isNaN(x));
    return [...filtered].sort((a, b) => {
      const x = val(a);
      const y = val(b);
      const xe = isEmpty(x);
      const ye = isEmpty(y);
      if (xe && ye) return 0;
      if (xe) return 1;
      if (ye) return -1;
      if (typeof x === 'number') return (x - y) * dir;
      return String(x).localeCompare(String(y), 'es', { numeric: true, sensitivity: 'base' }) * dir;
    });
  }, [filtered, sort, meta, mdyMap]);

  useEffect(() => {
    setPage(1);
  }, [search, segment, numFilter, dateFrom, dateTo, pageSize, data]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);
  // La columna de título va primero (y queda fija al hacer scroll horizontal)
  const orderedHeaders = useMemo(
    () => (roles.title ? [roles.title, ...headers.filter((h) => h !== roles.title)] : headers),
    [headers, roles.title]
  );
  const visibleHeaders = orderedHeaders.filter((h) => !hidden.has(h));

  const activeFilters =
    (search.trim() ? 1 : 0) +
    (segment !== 'all' ? 1 : 0) +
    (numFilter.col && (numFilter.min !== '' || numFilter.max !== '') ? 1 : 0) +
    (dateFrom || dateTo ? 1 : 0);

  const clearFilters = () => {
    setSearch('');
    setSegment('all');
    setNumFilter({ col: '', min: '', max: '' });
    setDateFrom('');
    setDateTo('');
  };

  const handleSort = (key) => {
    setSort((s) => {
      if (s.key !== key) return { key, dir: meta[key]?.type === 'text' ? 'asc' : 'desc' };
      if (s.dir === 'desc') return { key, dir: 'asc' };
      if (s.dir === 'asc' && meta[key]?.type === 'text') return { key: null, dir: 'desc' };
      return { key, dir: 'desc' };
    });
  };

  /* ---------- Estadísticas ---------- */

  const stats = useMemo(() => {
    const sum = (col) =>
      col
        ? filtered.reduce((a, r) => {
            const v = parseNumber(r[col]);
            return a + (Number.isNaN(v) ? 0 : v);
          }, 0)
        : 0;
    const revenue = sum(roles.revenue);
    const reach = sum(roles.reach);
    let durSum = 0;
    let durN = 0;
    if (roles.duration) {
      filtered.forEach((r) => {
        const v = parseNumber(r[roles.duration]);
        if (!Number.isNaN(v)) {
          durSum += v;
          durN++;
        }
      });
    }
    return { revenue, reach, avgDur: durN ? durSum / durN : NaN, rpm: reach > 0 ? (revenue / reach) * 1000 : NaN };
  }, [filtered, roles]);

  const top = useMemo(() => {
    if (!activeMetric) return [];
    return filtered
      .map((r) => ({ row: r, value: parseNumber(r[activeMetric]) }))
      .filter((x) => !Number.isNaN(x.value))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [filtered, activeMetric]);

  const topMax = top.length ? Math.max(...top.map((t) => t.value), 1e-9) : 1;

  const BUCKETS = [
    { l: '≤ 15 s', max: 15 },
    { l: '16–30 s', max: 30 },
    { l: '31–60 s', max: 60 },
    { l: '1–3 min', max: 180 },
    { l: '3–10 min', max: 600 },
    { l: '> 10 min', max: Infinity },
  ];

  const histogram = useMemo(() => {
    if (!roles.duration) return null;
    const counts = BUCKETS.map(() => 0);
    filtered.forEach((r) => {
      const d = parseNumber(r[roles.duration]);
      if (Number.isNaN(d)) return;
      counts[BUCKETS.findIndex((b) => d <= b.max)]++;
    });
    return counts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered, roles]);

  const seg = useMemo(() => {
    if (!roles.duration) return null;
    const mk = () => ({ n: 0, reach: 0, rev: 0 });
    const s = { short: mk(), long: mk() };
    filtered.forEach((r) => {
      const d = parseNumber(r[roles.duration]);
      if (Number.isNaN(d)) return;
      const t = d <= SHORT_LIMIT ? s.short : s.long;
      t.n++;
      if (roles.reach) {
        const v = parseNumber(r[roles.reach]);
        if (!Number.isNaN(v)) t.reach += v;
      }
      if (roles.revenue) {
        const v = parseNumber(r[roles.revenue]);
        if (!Number.isNaN(v)) t.rev += v;
      }
    });
    return s;
  }, [filtered, roles]);

  /* ---------- Acciones ---------- */

  const exportCSV = () => {
    const lines = [visibleHeaders.map(csvEscape).join(',')];
    sorted.forEach((r) => lines.push(visibleHeaders.map((h) => csvEscape(r[h])).join(',')));
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(fileName || 'datos').replace(/\.[^.]+$/, '')}-filtrado.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const selRow = selectedId !== null ? data[selectedId] : null;
  const selPos = selRow ? sorted.findIndex((r) => r._i === selectedId) : -1;

  const copyRow = async () => {
    if (!selRow) return;
    try {
      await navigator.clipboard.writeText(headers.map((h) => `${h}: ${selRow[h]}`).join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* sin permisos de portapapeles */
    }
  };

  /* ---------- Efectos de teclado / menú ---------- */

  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target && e.target.tagName) || '';
      const typing = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
      if (e.key === 'Escape') {
        setSelectedId(null);
        setColMenu(false);
        setCfgOpen(false);
      } else if (e.key === '/' && !typing && data.length) {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (!typing && selectedId !== null && selPos >= 0) {
        if (e.key === 'ArrowRight' && sorted[selPos + 1]) setSelectedId(sorted[selPos + 1]._i);
        if (e.key === 'ArrowLeft' && sorted[selPos - 1]) setSelectedId(sorted[selPos - 1]._i);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [data.length, selectedId, selPos, sorted]);

  useEffect(() => {
    if (!colMenu && !cfgOpen) return;
    const onDown = (e) => {
      if (colMenu && menuRef.current && !menuRef.current.contains(e.target)) setColMenu(false);
      if (cfgOpen && cfgRef.current && !cfgRef.current.contains(e.target)) setCfgOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [colMenu, cfgOpen]);

  /* ---------- Render de celdas ---------- */

  const renderCell = (h, row) => {
    const raw = row[h];
    if (raw === '' || raw == null) return <span className="text-slate-300">–</span>;
    const type = meta[h]?.type;
    if (h === roles.duration) {
      const n = parseNumber(raw);
      if (Number.isNaN(n)) return raw;
      return (
        <>
          <span className="font-medium text-slate-900">{formatDuration(n)}</span>
          <span className="ml-1.5 text-slate-400">{nf.format(n)} s</span>
        </>
      );
    }
    if (type === 'number') {
      const n = parseNumber(raw);
      if (Number.isNaN(n)) return raw;
      return MONEY_RE.test(h) || h === RPM_KEY ? usdFine.format(n) : nf.format(n);
    }
    if (type === 'date') {
      const t = parseDate(raw, mdyMap[h]);
      return Number.isNaN(t) ? raw : formatDate(t, /\d{1,2}:\d{2}/.test(raw));
    }
    if (/^https?:\/\//i.test(raw)) {
      return (
        <a
          href={raw}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="text-indigo-600 underline decoration-indigo-200 underline-offset-2 hover:decoration-indigo-600"
        >
          {raw}
        </a>
      );
    }
    return raw;
  };

  const fmtMetric = (v) => (MONEY_RE.test(activeMetric) || activeMetric === RPM_KEY ? usdFine.format(v) : nf.format(v));

  // Desglose de ingresos por columna (sobre los registros filtrados)
  const moneySums = numericCols
    .filter((c) => MONEY_RE.test(c) && c !== TOTAL_KEY)
    .map((c) => ({
      c,
      v: filtered.reduce((a, r) => {
        const x = parseNumber(r[c]);
        return a + (Number.isNaN(x) ? 0 : x);
      }, 0),
    }));

  /* ---------- KPIs ---------- */

  const cards = [];
  const used = new Set();
  if (roles.revenue) {
    used.add(roles.revenue);
    const combined = roles.revenue === TOTAL_KEY;
    cards.push(
      <Kpi
        key="rev"
        dark
        label={combined ? 'Ingresos totales' : 'Ingresos estimados'}
        value={usd.format(stats.revenue)}
        sub={
          combined ? (
            <span className="block space-y-0.5">
              {moneySums.map((m) => (
                <span key={m.c} className="flex justify-between gap-3" title={m.c}>
                  <span className="truncate">{m.c.length > 30 ? `${m.c.slice(0, 28)}…` : m.c}</span>
                  <span className="tabular-nums text-slate-200">{usd.format(m.v)}</span>
                </span>
              ))}
            </span>
          ) : (
            roles.revenue
          )
        }
      />
    );
  }
  if (roles.reach) {
    used.add(roles.reach);
    cards.push(<Kpi key="reach" label={`${roles.reach} acumulado`} value={nf.format(stats.reach)} sub={`≈ ${nfCompact.format(stats.reach)} en total`} />);
  }
  if (roles.duration) {
    used.add(roles.duration);
    cards.push(<Kpi key="dur" label="Duración promedio" value={formatDuration(stats.avgDur)} sub="minutos:segundos" />);
  }
  if (roles.revenue && roles.reach) {
    cards.push(<Kpi key="rpm" label="RPM estimado" value={Number.isNaN(stats.rpm) ? '–' : usd.format(stats.rpm)} sub="Ingresos por cada 1.000 de alcance" />);
  }
  numericCols
    .filter((c) => !used.has(c))
    .slice(0, cards.length < 3 ? 3 - cards.length : 0)
    .forEach((c) => {
      const s = filtered.reduce((a, r) => {
        const v = parseNumber(r[c]);
        return a + (Number.isNaN(v) ? 0 : v);
      }, 0);
      cards.push(<Kpi key={c} label={`Total · ${c}`} value={nf.format(s)} />);
    });
  cards.push(
    <Kpi key="count" label="Registros" value={nf.format(filtered.length)} sub={`de ${nf.format(data.length)} en total`} />
  );

  /* ============================================================
     UI
     ============================================================ */

  return (
    <div
      className="min-h-screen bg-slate-50 text-slate-900 antialiased"
      onDragEnter={(e) => {
        e.preventDefault();
        dragCounter.current++;
        setDragging(true);
      }}
      onDragLeave={() => {
        dragCounter.current = Math.max(0, dragCounter.current - 1);
        if (dragCounter.current === 0) setDragging(false);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        dragCounter.current = 0;
        setDragging(false);
        handleFile(e.dataTransfer.files?.[0]);
      }}
    >
      <input
        ref={fileRef}
        type="file"
        accept=".csv,.tsv,.txt,text/csv"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-indigo-600/10 backdrop-blur-sm">
          <div className="rounded-3xl border-2 border-dashed border-indigo-500 bg-white px-10 py-8 text-center shadow-xl">
            <Icon name="upload" className="mx-auto h-8 w-8 text-indigo-600" />
            <p className="mt-3 text-base font-semibold">Suelta tu archivo CSV aquí</p>
          </div>
        </div>
      )}

      {/* ---------- Barra superior ---------- */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
              <Icon name="chart" />
            </div>
            <div>
              <h1 className="text-sm font-semibold leading-tight sm:text-base">Analizador de Métricas</h1>
              <p className="hidden text-xs text-slate-500 sm:block">Filtra, ordena y entiende el rendimiento de tus videos</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {fileName && (
              <span className="hidden max-w-[220px] items-center gap-2 truncate rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-600 md:inline-flex">
                <Icon name="file" className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate font-medium">{fileName}</span>
              </span>
            )}
            {data.length > 0 && (
              <button onClick={exportCSV} className={ghostBtn} title="Exportar los resultados filtrados a CSV">
                <Icon name="download" />
                <span className="hidden sm:inline">Exportar</span>
              </button>
            )}
            <button onClick={() => fileRef.current?.click()} className={primaryBtn}>
              <Icon name="upload" />
              <span>{data.length ? 'Cambiar CSV' : 'Subir CSV'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1500px] space-y-6 px-4 py-6 sm:px-6">
        {error && (
          <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <span>{error}</span>
            <button onClick={() => setError('')} aria-label="Cerrar aviso" className="text-rose-500 hover:text-rose-700">
              <Icon name="x" />
            </button>
          </div>
        )}

        {/* ---------- Estado vacío ---------- */}
        {data.length === 0 && (
          <section className="mx-auto max-w-3xl pt-6 sm:pt-12">
            <div
              onClick={() => fileRef.current?.click()}
              className="cursor-pointer rounded-3xl border-2 border-dashed border-slate-300 bg-white p-10 text-center shadow-sm transition hover:border-indigo-400 hover:bg-indigo-50/30 sm:p-14"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <Icon name="upload" className="h-7 w-7" />
              </div>
              <h2 className="mt-5 text-xl font-semibold tracking-tight">Arrastra tu reporte CSV aquí</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                o haz clic para elegir un archivo. Todo se procesa en tu navegador: tus datos no se suben a ningún servidor.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3" onClick={(e) => e.stopPropagation()}>
                <button onClick={() => fileRef.current?.click()} className={primaryBtn}>
                  <Icon name="file" /> Seleccionar archivo
                </button>
                <button onClick={loadSample} className={ghostBtn}>
                  <Icon name="spark" /> Probar con datos de ejemplo
                </button>
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {[
                ['Detección automática', 'Reconoce columnas de duración, alcance, ingresos y fechas, y el separador (coma o punto y coma).'],
                ['Filtros y análisis', 'Búsqueda, cortos vs. largos, rangos numéricos, fechas, top 5 y distribución de duración.'],
                ['Exporta lo que ves', 'Descarga el resultado filtrado y ordenado, con solo las columnas que elijas.'],
              ].map(([t, d]) => (
                <div key={t} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-sm font-semibold">{t}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">{d}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {data.length > 0 && (
          <>
            {/* ---------- KPIs ---------- */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">Resumen</h2>
                <div className="relative" ref={cfgRef}>
                  <button onClick={() => setCfgOpen((o) => !o)} className={ghostBtn} aria-expanded={cfgOpen}>
                    <Icon name="spark" />
                    <span>Columnas clave</span>
                  </button>
                  {cfgOpen && (
                    <div className="absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
                      <p className="text-xs leading-relaxed text-slate-500">
                        Se detectan automáticamente. Cámbialas si el resumen usa una columna que no es la que quieres.
                      </p>
                      {[
                        ['title', 'Título', headers, false],
                        ['revenue', 'Ingresos', numericCols, true],
                        ['reach', 'Alcance', numericCols, true],
                        ['duration', 'Duración (segundos)', numericCols, true],
                        ['date', 'Fecha de publicación', headers.filter((h) => meta[h]?.type === 'date'), true],
                      ].map(([key, label, options, optional]) => (
                        <div key={key}>
                          <label className={labelCls}>{label}</label>
                          <select
                            value={overrides[key] || ''}
                            onChange={(e) => setOverrides((o) => ({ ...o, [key]: e.target.value }))}
                            className={inputCls}
                          >
                            <option value="">Automática ({autoRoles[key] || 'ninguna'})</option>
                            {optional && <option value="__none">Ninguna</option>}
                            {options.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                      {roles.date && (
                        <div>
                          <label className={labelCls}>Formato de fechas con barras</label>
                          <select value={dateOrder} onChange={(e) => setDateOrder(e.target.value)} className={inputCls}>
                            <option value="auto">Automático</option>
                            <option value="dmy">Día/Mes/Año</option>
                            <option value="mdy">Mes/Día/Año</option>
                          </select>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">{cards}</div>
            </section>

            {/* ---------- Análisis ---------- */}
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">Análisis rápido</h2>
                <button onClick={() => setShowInsights((v) => !v)} className="text-xs font-medium text-indigo-600 hover:text-indigo-500">
                  {showInsights ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>

              {showInsights && (
                <div className="grid gap-4 lg:grid-cols-3">
                  {/* Top 5 */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <h3 className="text-sm font-semibold">Top 5</h3>
                      {numericCols.length > 0 && (
                        <select
                          value={activeMetric}
                          onChange={(e) => setMetric(e.target.value)}
                          aria-label="Métrica del top 5"
                          className="max-w-[170px] truncate rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        >
                          {numericCols.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    {top.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-400">Sin datos numéricos para mostrar.</p>
                    ) : (
                      <div className="space-y-3">
                        {top.map((t, i) => (
                          <button
                            key={t.row._i}
                            onClick={() => setSelectedId(t.row._i)}
                            className="group block w-full text-left"
                          >
                            <div className="flex items-baseline justify-between gap-3 text-xs">
                              <span className="truncate text-slate-700 group-hover:text-indigo-600">
                                <span className="mr-1.5 tabular-nums text-slate-400">{i + 1}</span>
                                {t.row[roles.title] || `Fila ${t.row._i + 1}`}
                              </span>
                              <span className="font-semibold tabular-nums text-slate-900">{fmtMetric(t.value)}</span>
                            </div>
                            <div className="mt-1.5 h-2 rounded-full bg-slate-100">
                              <div
                                className="h-2 rounded-full bg-indigo-600 transition-all"
                                style={{ width: `${Math.max(3, (t.value / topMax) * 100)}%` }}
                              />
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Distribución de duración */}
                  {histogram && (
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <h3 className="mb-4 text-sm font-semibold">Distribución por duración</h3>
                      {(() => {
                        const max = Math.max(...histogram, 1);
                        const total = histogram.reduce((a, b) => a + b, 0) || 1;
                        return (
                          <div className="flex h-40 items-end gap-2">
                            {histogram.map((c, i) => (
                              <div key={BUCKETS[i].l} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                                <span className="text-[11px] font-semibold tabular-nums text-slate-700">{c}</span>
                                <div
                                  title={`${c} videos (${Math.round((c / total) * 100)}%)`}
                                  className={i <= 2 ? 'w-full rounded-t-md bg-slate-900' : 'w-full rounded-t-md bg-indigo-500'}
                                  style={{ height: `${Math.max(c ? 4 : 1, (c / max) * 100)}%` }}
                                />
                                <span className="text-center text-[10px] leading-tight text-slate-500">{BUCKETS[i].l}</span>
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {/* Cortos vs largos */}
                  {seg && (
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <h3 className="mb-4 text-sm font-semibold">Cortos vs. largos</h3>
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          ['Cortos', `≤ ${SHORT_LIMIT} s`, seg.short, 'bg-slate-900 text-white', 'text-slate-400'],
                          ['Largos', `> ${SHORT_LIMIT} s`, seg.long, 'bg-indigo-50 text-slate-900', 'text-slate-500'],
                        ].map(([name, rule, s, cls, sub]) => (
                          <div key={name} className={`rounded-xl p-4 ${cls}`}>
                            <p className="text-xs font-semibold">{name}</p>
                            <p className={`text-[11px] ${sub}`}>{rule}</p>
                            <p className="mt-3 text-2xl font-semibold tabular-nums">{nf.format(s.n)}</p>
                            <p className={`text-[11px] ${sub}`}>videos</p>
                            {roles.reach && (
                              <p className="mt-3 text-xs tabular-nums">
                                <span className="font-semibold">{nfCompact.format(s.n ? s.reach / s.n : 0)}</span>
                                <span className={`ml-1 ${sub}`}>alcance/video</span>
                              </p>
                            )}
                            {roles.revenue && (
                              <p className="mt-1 text-xs tabular-nums">
                                <span className="font-semibold">{usd.format(s.n ? s.rev / s.n : 0)}</span>
                                <span className={`ml-1 ${sub}`}>ingreso/video</span>
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* ---------- Filtros ---------- */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <div>
                  <label className={labelCls} htmlFor="q">
                    Búsqueda
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                      <Icon name="search" />
                    </span>
                    <input
                      id="q"
                      ref={searchRef}
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Título, ID o cualquier valor…"
                      className={`${inputCls} pl-9 pr-9`}
                    />
                    {search ? (
                      <button
                        onClick={() => setSearch('')}
                        aria-label="Limpiar búsqueda"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      >
                        <Icon name="x" />
                      </button>
                    ) : (
                      <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-slate-50 px-1.5 text-[10px] text-slate-400">
                        /
                      </kbd>
                    )}
                  </div>
                </div>

                {roles.duration && (
                  <div>
                    <span className={labelCls}>Tipo de video</span>
                    <div className="inline-flex w-full rounded-lg bg-slate-100 p-1">
                      {[
                        ['all', 'Todos'],
                        ['short', `Cortos ≤${SHORT_LIMIT}s`],
                        ['long', `Largos >${SHORT_LIMIT}s`],
                      ].map(([v, l]) => (
                        <button
                          key={v}
                          onClick={() => setSegment(v)}
                          aria-pressed={segment === v}
                          className={
                            segment === v
                              ? 'flex-1 rounded-md bg-slate-900 px-2 py-1.5 text-xs font-semibold text-white shadow-sm'
                              : 'flex-1 rounded-md px-2 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900'
                          }
                        >
                          {l}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {numericCols.length > 0 && (
                  <div>
                    <span className={labelCls}>Rango numérico</span>
                    <div className="flex gap-2">
                      <select
                        value={numFilter.col}
                        onChange={(e) => setNumFilter({ col: e.target.value, min: '', max: '' })}
                        aria-label="Columna a filtrar"
                        className={`${inputCls} min-w-0 flex-[1.3]`}
                      >
                        <option value="">Columna…</option>
                        {numericCols.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        placeholder="Mín"
                        value={numFilter.min}
                        disabled={!numFilter.col}
                        onChange={(e) => setNumFilter((f) => ({ ...f, min: e.target.value }))}
                        className={`${inputCls} min-w-0 flex-1 disabled:bg-slate-50`}
                      />
                      <input
                        type="number"
                        placeholder="Máx"
                        value={numFilter.max}
                        disabled={!numFilter.col}
                        onChange={(e) => setNumFilter((f) => ({ ...f, max: e.target.value }))}
                        className={`${inputCls} min-w-0 flex-1 disabled:bg-slate-50`}
                      />
                    </div>
                  </div>
                )}

                {roles.date && (
                  <div>
                    <span className={labelCls}>Fecha · {roles.date}</span>
                    <div className="flex gap-2">
                      <input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => setDateFrom(e.target.value)}
                        aria-label="Desde"
                        className={inputCls}
                      />
                      <input
                        type="date"
                        value={dateTo}
                        onChange={(e) => setDateTo(e.target.value)}
                        aria-label="Hasta"
                        className={inputCls}
                      />
                    </div>
                  </div>
                )}
              </div>

              {activeFilters > 0 && (
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <p className="text-xs text-slate-500">
                    {activeFilters} {activeFilters === 1 ? 'filtro activo' : 'filtros activos'} ·{' '}
                    <strong className="text-slate-800">{nf.format(filtered.length)}</strong> resultados
                  </p>
                  <button onClick={clearFilters} className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-500">
                    <Icon name="reset" className="h-3.5 w-3.5" /> Limpiar filtros
                  </button>
                </div>
              )}
            </section>

            {/* ---------- Tabla ---------- */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
                <p className="text-sm text-slate-600">
                  <strong className="text-slate-900">{nf.format(sorted.length)}</strong> de {nf.format(data.length)} registros
                  {sort.key && (
                    <span className="ml-2 text-xs text-slate-400">
                      · ordenado por {sort.key} ({sort.dir === 'asc' ? 'asc.' : 'desc.'})
                    </span>
                  )}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setDense((d) => !d)}
                    className={ghostBtn}
                    aria-pressed={dense}
                    title="Cambiar densidad de filas"
                  >
                    <Icon name="rows" />
                    <span className="hidden sm:inline">{dense ? 'Compacta' : 'Cómoda'}</span>
                  </button>

                  <div className="relative" ref={menuRef}>
                    <button onClick={() => setColMenu((o) => !o)} className={ghostBtn} aria-expanded={colMenu}>
                      <Icon name="columns" />
                      <span className="hidden sm:inline">Columnas</span>
                      {hidden.size > 0 && (
                        <span className="rounded-full bg-indigo-600 px-1.5 text-[10px] font-semibold text-white">
                          {headers.length - hidden.size}/{headers.length}
                        </span>
                      )}
                    </button>
                    {colMenu && (
                      <div className="absolute right-0 z-40 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                        <div className="flex items-center justify-between px-2 pb-2 pt-1">
                          <span className="text-xs font-semibold text-slate-500">Columnas visibles</span>
                          <button
                            onClick={() => setHidden(new Set())}
                            className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                          >
                            Mostrar todas
                          </button>
                        </div>
                        {autoHidden > 0 && (
                          <p className="px-2 pb-2 text-[11px] leading-snug text-slate-400">
                            {autoHidden} {autoHidden === 1 ? 'columna oculta' : 'columnas ocultas'} al cargar por estar vacías o
                            no variar entre filas (siguen visibles en el detalle).
                          </p>
                        )}
                        <div className="max-h-72 overflow-y-auto">
                          {orderedHeaders.map((h) => (
                            <label
                              key={h}
                              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50"
                            >
                              <input
                                type="checkbox"
                                checked={!hidden.has(h)}
                                onChange={() =>
                                  setHidden((prev) => {
                                    const next = new Set(prev);
                                    if (next.has(h)) next.delete(h);
                                    else if (headers.length - next.size > 1) next.add(h);
                                    return next;
                                  })
                                }
                                className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
                              />
                              <span className="truncate">{h}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {sorted.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-16 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <Icon name="search" className="h-6 w-6" />
                  </div>
                  <p className="mt-4 text-sm font-semibold">Sin resultados</p>
                  <p className="mt-1 text-xs text-slate-500">Ningún registro coincide con los filtros actuales.</p>
                  <button onClick={clearFilters} className={`${primaryBtn} mt-5`}>
                    Limpiar filtros
                  </button>
                </div>
              ) : (
                <div className="max-h-[72vh] overflow-auto">
                  <table className="w-full border-separate border-spacing-0 text-left text-sm">
                    <thead>
                      <tr>
                        {visibleHeaders.map((h, ci) => {
                          const isNum = meta[h]?.type === 'number';
                          const active = sort.key === h;
                          return (
                            <th
                              key={h}
                              scope="col"
                              aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                              className={`sticky top-0 border-b border-slate-200 bg-slate-100 p-0 ${
                                ci === 0 ? 'left-0 z-20' : 'z-10'
                              }`}
                            >
                              <button
                                onClick={() => handleSort(h)}
                                className={`flex w-full min-w-[130px] items-center gap-1.5 whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider transition hover:bg-slate-200/70 ${
                                  isNum ? 'justify-end' : 'justify-start'
                                } ${active ? 'text-indigo-700' : 'text-slate-600'}`}
                              >
                                <span>{h}</span>
                                <span className={active ? 'text-indigo-600' : 'text-transparent'}>
                                  <Icon name={active && sort.dir === 'asc' ? 'up' : 'down'} className="h-3 w-3" />
                                </span>
                              </button>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {pageRows.map((row) => (
                        <tr
                          key={row._i}
                          onClick={() => setSelectedId(row._i)}
                          className="group cursor-pointer"
                        >
                          {visibleHeaders.map((h, ci) => {
                            const isNum = meta[h]?.type === 'number';
                            return (
                              <td
                                key={h}
                                title={row[h]}
                                className={`max-w-[360px] truncate whitespace-nowrap border-b border-slate-100 px-4 text-slate-600 transition-colors ${
                                  dense ? 'py-1.5 text-xs' : 'py-3'
                                } ${isNum ? 'text-right tabular-nums' : ''} ${
                                  ci === 0
                                    ? 'sticky left-0 z-[5] bg-white font-medium text-slate-900 group-hover:bg-indigo-50'
                                    : 'bg-white group-hover:bg-indigo-50'
                                }`}
                              >
                                {renderCell(h, row)}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {sorted.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-4 py-3 sm:px-5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>Filas por página</span>
                    <select
                      value={pageSize}
                      onChange={(e) => setPageSize(Number(e.target.value))}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    >
                      {[25, 50, 100, 200].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </div>

                  <p className="text-xs text-slate-500">
                    {nf.format((safePage - 1) * pageSize + 1)}–{nf.format(Math.min(safePage * pageSize, sorted.length))} de{' '}
                    {nf.format(sorted.length)}
                  </p>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setPage(1)}
                      disabled={safePage === 1}
                      className={`${ghostBtn} px-2.5 py-1.5 text-xs`}
                    >
                      Inicio
                    </button>
                    <button
                      onClick={() => setPage(safePage - 1)}
                      disabled={safePage === 1}
                      aria-label="Página anterior"
                      className={`${ghostBtn} px-2 py-1.5`}
                    >
                      <Icon name="left" />
                    </button>
                    <span className="px-2 text-xs tabular-nums text-slate-600">
                      {safePage} / {totalPages}
                    </span>
                    <button
                      onClick={() => setPage(safePage + 1)}
                      disabled={safePage === totalPages}
                      aria-label="Página siguiente"
                      className={`${ghostBtn} px-2 py-1.5`}
                    >
                      <Icon name="right" />
                    </button>
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* ---------- Panel de detalle ---------- */}
      {selRow && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-[2px]" onClick={() => setSelectedId(null)} />
          <aside
            role="dialog"
            aria-label="Detalle del registro"
            className="relative flex h-full w-full flex-col bg-white shadow-2xl sm:w-[460px]"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-900 px-5 py-4 text-white">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Registro {selPos >= 0 ? `${selPos + 1} de ${nf.format(sorted.length)}` : `#${selRow._i + 1}`}
                </p>
                <h3 className="mt-1 text-base font-semibold leading-snug">
                  {selRow[roles.title] || `Fila ${selRow._i + 1}`}
                </h3>
              </div>
              <button
                onClick={() => setSelectedId(null)}
                aria-label="Cerrar detalle"
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <Icon name="x" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-2">
              <dl className="divide-y divide-slate-100">
                {headers.map((h) => (
                  <div key={h} className="py-3">
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{h}</dt>
                    <dd className="mt-1 break-words text-sm text-slate-900">{renderCell(h, selRow)}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
              <div className="flex gap-1.5">
                <button
                  onClick={() => selPos > 0 && setSelectedId(sorted[selPos - 1]._i)}
                  disabled={selPos <= 0}
                  aria-label="Registro anterior"
                  className={`${ghostBtn} px-2.5`}
                >
                  <Icon name="left" />
                </button>
                <button
                  onClick={() => selPos >= 0 && sorted[selPos + 1] && setSelectedId(sorted[selPos + 1]._i)}
                  disabled={selPos < 0 || !sorted[selPos + 1]}
                  aria-label="Registro siguiente"
                  className={`${ghostBtn} px-2.5`}
                >
                  <Icon name="right" />
                </button>
              </div>
              <button onClick={copyRow} className={primaryBtn}>
                <Icon name="copy" />
                {copied ? '¡Copiado!' : 'Copiar datos'}
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}