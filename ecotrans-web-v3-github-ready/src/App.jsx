import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  ChevronRight,
  Copy,
  Lock,
  MapPin,
  Plus,
  Truck,
  X,
} from 'lucide-react';

const ROUTES = [
  { origin: 'Santiago', destination: 'Arica', km: 2062 },
  { origin: 'Santiago', destination: 'Iquique', km: 1859 },
  { origin: 'Santiago', destination: 'Calama', km: 1543 },
  { origin: 'Santiago', destination: 'Antofagasta', km: 1365 },
  { origin: 'Santiago', destination: 'Copiapó', km: 807 },
  { origin: 'Santiago', destination: 'La Serena', km: 472 },
];

const RETIRO_COMUNAS = [
  { comuna: 'Quilicura', factor: 1.0 },
  { comuna: 'Renca', factor: 1.03 },
  { comuna: 'Conchalí', factor: 1.04 },
  { comuna: 'Huechuraba', factor: 1.06 },
  { comuna: 'Pudahuel', factor: 1.08 },
  { comuna: 'Independencia', factor: 1.1 },
  { comuna: 'Cerro Navia', factor: 1.11 },
  { comuna: 'Quinta Normal', factor: 1.13 },
  { comuna: 'Estación Central', factor: 1.16 },
  { comuna: 'Recoleta', factor: 1.16 },
  { comuna: 'Santiago Centro', factor: 1.2 },
  { comuna: 'Lo Prado', factor: 1.2 },
  { comuna: 'San Miguel', factor: 1.24 },
  { comuna: 'Maipú', factor: 1.28 },
  { comuna: 'Providencia', factor: 1.3 },
  { comuna: 'Ñuñoa', factor: 1.34 },
  { comuna: 'Las Condes', factor: 1.42 },
  { comuna: 'La Reina', factor: 1.42 },
  { comuna: 'Peñalolén', factor: 1.47 },
  { comuna: 'La Florida', factor: 1.5 },
  { comuna: 'Puente Alto', factor: 1.62 },
  { comuna: 'San Bernardo', factor: 1.62 },
];

const RADIO_URBANO = [
  { comuna: 'Quilicura', factor: 1.0 },
  { comuna: 'Renca', factor: 1.04 },
  { comuna: 'Conchalí', factor: 1.04 },
  { comuna: 'Huechuraba', factor: 1.07 },
  { comuna: 'Pudahuel', factor: 1.08 },
  { comuna: 'Independencia', factor: 1.1 },
  { comuna: 'Recoleta', factor: 1.14 },
  { comuna: 'Santiago Centro', factor: 1.2 },
  { comuna: 'Providencia', factor: 1.24 },
  { comuna: 'Ñuñoa', factor: 1.28 },
  { comuna: 'Maipú', factor: 1.32 },
  { comuna: 'Las Condes', factor: 1.42 },
  { comuna: 'Peñalolén', factor: 1.47 },
  { comuna: 'La Florida', factor: 1.52 },
  { comuna: 'Puente Alto', factor: 1.62 },
  { comuna: 'San Bernardo', factor: 1.62 },
];

const DESCUENTOS = [
  { min: 1, max: 1, pct: 0 },
  { min: 2, max: 3, pct: 3 },
  { min: 4, max: 6, pct: 5 },
  { min: 7, max: 10, pct: 8 },
  { min: 11, max: 999, pct: 12 },
];

const SEGURO_TRAMOS = [
  { min: 0, max: 500000, pct: 0.8 },
  { min: 500001, max: 2000000, pct: 1.0 },
  { min: 2000001, max: 5000000, pct: 1.2 },
  { min: 5000001, max: Infinity, pct: 1.5 },
];

const PARAMS = {
  posicionesMaximas: 22,
  pesoMaximoKg: 26000,
  volumenMaxM3: 84,
  tarifaConsolidadoKm: 3500,
  valorKmFTL: 1900,
  costoKm: 1200,
  iva: 0.19,
  margenConsolidado: 0.4,
  margenFtl: 0.25,
  retiroBaseQuilicura: 90000,
  radioBaseQuilicura: 90000,
};

const KG_POS = PARAMS.pesoMaximoKg / PARAMS.posicionesMaximas;
const M3_POS = PARAMS.volumenMaxM3 / PARAMS.posicionesMaximas;

const DEFAULT_STATE = {
  servicio: 'CONSOLIDADO',
  origen: 'Santiago',
  destino: 'Iquique',
  pesoTotal: 8000,
  volumenTotal: 42,
  pallets: 10,
  retiroActivo: true,
  retiroComuna: 'Quilicura',
  retirosCantidad: 1,
  radioUrbanoActivo: true,
  radioComuna: 'Santiago Centro',
  radiosCantidad: 1,
  formaPago: 'Contado',
  valorDeclarado: 2500000,
};

function fmtCurrency(value) {
  return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(Number.isFinite(value) ? value : 0);
}

function fmtNumber(value, digits = 0) {
  return new Intl.NumberFormat('es-CL', { minimumFractionDigits: 0, maximumFractionDigits: digits }).format(Number.isFinite(value) ? value : 0);
}

function n(value) {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

function getDiscountByQty(qty) {
  return DESCUENTOS.find((d) => qty >= d.min && qty <= d.max)?.pct ?? 0;
}

function getFactorPrice(list, comuna, base) {
  const item = list.find((x) => x.comuna === comuna);
  return item ? Math.round(base * item.factor) : 0;
}

function getSeguroPct(valor) {
  const tramo = SEGURO_TRAMOS.find((x) => valor >= x.min && valor <= x.max);
  return tramo ? tramo.pct / 100 : 0;
}

function buildQuote(state, calc) {
  return [
    `ECOTRANS SPA · COTIZACIÓN ${state.servicio}`,
    `Ruta: ${state.origen} → ${state.destino}`,
    `Distancia: ${fmtNumber(calc.km)} km`,
    `Peso: ${fmtNumber(calc.totalKg)} kg`,
    `Volumen: ${fmtNumber(calc.totalM3, 2)} m³`,
    `Posiciones cobrables: ${fmtNumber(calc.posicionesCobrables)}`,
    `Transporte base: ${fmtCurrency(calc.baseServicio)}`,
    `Retiro local: ${fmtCurrency(calc.retiroTotal)}`,
    `Radio urbano: ${fmtCurrency(calc.radioTotal)}`,
    `Seguro: ${fmtCurrency(calc.seguroMonto)}`,
    `Valor neto: ${fmtCurrency(calc.neto)}`,
    `IVA: ${fmtCurrency(calc.iva)}`,
    `Total: ${fmtCurrency(calc.total)}`,
  ].join('\n');
}

export default function App() {
  const [state, setState] = useState(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('ecotrans-public-v3') : null;
    if (!saved) return DEFAULT_STATE;
    try {
      return { ...DEFAULT_STATE, ...JSON.parse(saved) };
    } catch {
      return DEFAULT_STATE;
    }
  });
  const [previewOpen, setPreviewOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    localStorage.setItem('ecotrans-public-v3', JSON.stringify(state));
  }, [state]);

  const calc = useMemo(() => {
    const route = ROUTES.find((r) => r.origin === state.origen && r.destination === state.destino);
    const km = route?.km ?? 0;
    const totalKg = n(state.pesoTotal);
    const totalM3 = n(state.volumenTotal);
    const posPeso = totalKg > 0 ? Math.ceil(totalKg / KG_POS) : 0;
    const posM3 = totalM3 > 0 ? Math.ceil(totalM3 / M3_POS) : 0;
    const posPallet = n(state.pallets);
    const posicionesCobrables = Math.max(posPeso, posM3, posPallet, 1);

    const valorRampla = state.servicio === 'CONSOLIDADO'
      ? km * PARAMS.tarifaConsolidadoKm
      : km * PARAMS.valorKmFTL;

    const valorPosicion = valorRampla / PARAMS.posicionesMaximas;
    const baseServicio = state.servicio === 'CONSOLIDADO' ? valorPosicion * posicionesCobrables : valorRampla;

    const descuentoRetiroPct = getDiscountByQty(n(state.retirosCantidad));
    const descuentoRadioPct = getDiscountByQty(n(state.radiosCantidad));

    const retiroUnit = getFactorPrice(RETIRO_COMUNAS, state.retiroComuna, PARAMS.retiroBaseQuilicura);
    const retiroBruto = state.retiroActivo ? retiroUnit * Math.max(1, n(state.retirosCantidad)) : 0;
    const retiroTotal = retiroBruto * (1 - descuentoRetiroPct / 100);

    const radioUnit = getFactorPrice(RADIO_URBANO, state.radioComuna, PARAMS.radioBaseQuilicura);
    const radioBruto = state.radioUrbanoActivo ? radioUnit * Math.max(1, n(state.radiosCantidad)) : 0;
    const radioTotal = radioBruto * (1 - descuentoRadioPct / 100);

    const seguroPct = getSeguroPct(n(state.valorDeclarado));
    const seguroMonto = n(state.valorDeclarado) * seguroPct;

    const neto = baseServicio + retiroTotal + radioTotal + seguroMonto;
    const iva = neto * PARAMS.iva;
    const total = neto + iva;

    const costoOperacion = km * PARAMS.costoKm;
    const utilidad = neto - costoOperacion;
    const margen = neto > 0 ? utilidad / neto : 0;
    const margenObjetivo = state.servicio === 'CONSOLIDADO' ? PARAMS.margenConsolidado : PARAMS.margenFtl;

    const criterio = posicionesCobrables === posPeso
      ? 'Cobro por peso'
      : posicionesCobrables === posM3
        ? 'Cobro por m³'
        : 'Cobro por pallets';

    return {
      km,
      totalKg,
      totalM3,
      posPeso,
      posM3,
      posicionesCobrables,
      valorPosicion,
      baseServicio,
      retiroUnit,
      descuentoRetiroPct,
      retiroTotal,
      radioUnit,
      descuentoRadioPct,
      radioTotal,
      seguroPct,
      seguroMonto,
      neto,
      iva,
      total,
      utilidad,
      margen,
      criterio,
      estado: utilidad < 0 ? 'Pierde dinero' : margen < margenObjetivo ? 'Margen bajo' : 'Rentable',
    };
  }, [state]);

  const quoteText = useMemo(() => buildQuote(state, calc), [state, calc]);

  const setField = (field, value) => setState((s) => ({ ...s, [field]: value }));

  const handleCopy = async () => {
    await navigator.clipboard.writeText(quoteText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const statusClass = calc.estado === 'Pierde dinero'
    ? 'status danger'
    : calc.estado === 'Margen bajo'
      ? 'status warning'
      : 'status success';

  return (
    <div className="page-shell">
      <section className="hero-card">
        <div className="hero-bg" />
        <div className="hero-grid">
          <div>
            <div className="topbar">
              <div className="brand-block">
                <img src="/assets/imagotipo.svg" alt="Imagotipo Ecotrans" className="brand-icon" />
                <div>
                  <img src="/assets/logotipo.svg" alt="Ecotrans" className="brand-logo" />
                  <div className="brand-caption">Transporte y logística con control, eficiencia y cumplimiento real</div>
                </div>
              </div>
              <button className="btn btn-primary" onClick={() => setState(DEFAULT_STATE)}>
                <Plus size={18} /> Nuevo cálculo
              </button>
            </div>

            <div className="hero-panel">
              <h1>Cotiza tu carga con respaldo técnico y experiencia en ruta</h1>
              <p className="hero-copy">
                Completa los datos básicos y obtén un valor estimado. El retiro y el radio urbano se calculan
                proporcionalmente según la comuna de Santiago, tomando Quilicura como base.
              </p>
              <div className="chips">
                <span>Empresa familiar</span>
                <span>Más de 50 años de experiencia en ruta</span>
                <span>Criterio técnico y operativo</span>
              </div>

              <div className="form-grid two">
                <Field label="Servicio">
                  <div className="segmented">
                    <button className={state.servicio === 'CONSOLIDADO' ? 'active' : ''} onClick={() => setField('servicio', 'CONSOLIDADO')}>Consolidado</button>
                    <button className={state.servicio === 'FULL TRUCK' ? 'active' : ''} onClick={() => setField('servicio', 'FULL TRUCK')}>Full Truck</button>
                  </div>
                </Field>
                <Field label="Forma de pago">
                  <select value={state.formaPago} onChange={(e) => setField('formaPago', e.target.value)}>
                    <option>Contado</option>
                    <option>Crédito 30 días</option>
                    <option>Crédito 45 días</option>
                  </select>
                </Field>
              </div>

              <div className="form-grid two">
                <Field label="Origen">
                  <select value={state.origen} onChange={(e) => setField('origen', e.target.value)}>
                    <option>Santiago</option>
                  </select>
                </Field>
                <Field label="Destino">
                  <select value={state.destino} onChange={(e) => setField('destino', e.target.value)}>
                    {ROUTES.map((route) => <option key={route.destination}>{route.destination}</option>)}
                  </select>
                </Field>
              </div>

              <div className="form-grid three">
                <Field label="Peso (kg)">
                  <input type="number" value={state.pesoTotal} onChange={(e) => setField('pesoTotal', e.target.value)} />
                </Field>
                <Field label="Volumen (m³)">
                  <input type="number" value={state.volumenTotal} onChange={(e) => setField('volumenTotal', e.target.value)} />
                </Field>
                <Field label="Pallets">
                  <input type="number" value={state.pallets} onChange={(e) => setField('pallets', e.target.value)} />
                </Field>
              </div>

              <div className="service-grid">
                <ServiceBox
                  title="Retiro local"
                  active={state.retiroActivo}
                  onToggle={() => setField('retiroActivo', !state.retiroActivo)}
                  badge={`Base Quilicura ${fmtCurrency(PARAMS.retiroBaseQuilicura)}`}
                >
                  <select value={state.retiroComuna} onChange={(e) => setField('retiroComuna', e.target.value)}>
                    {RETIRO_COMUNAS.map((item) => <option key={item.comuna}>{item.comuna}</option>)}
                  </select>
                  <Quantity value={n(state.retirosCantidad)} onChange={(val) => setField('retirosCantidad', val)} />
                  <div className="helper">Descuento por cantidad: {calc.descuentoRetiroPct}%</div>
                </ServiceBox>

                <ServiceBox
                  title="Radio urbano"
                  active={state.radioUrbanoActivo}
                  onToggle={() => setField('radioUrbanoActivo', !state.radioUrbanoActivo)}
                  badge={`Base Quilicura ${fmtCurrency(PARAMS.radioBaseQuilicura)}`}
                >
                  <select value={state.radioComuna} onChange={(e) => setField('radioComuna', e.target.value)}>
                    {RADIO_URBANO.map((item) => <option key={item.comuna}>{item.comuna}</option>)}
                  </select>
                  <Quantity value={n(state.radiosCantidad)} onChange={(val) => setField('radiosCantidad', val)} />
                  <div className="helper">Descuento por cantidad: {calc.descuentoRadioPct}%</div>
                </ServiceBox>
              </div>

              <Field label="Valor declarado de la carga">
                <input type="number" value={state.valorDeclarado} onChange={(e) => setField('valorDeclarado', e.target.value)} />
              </Field>

              <div className="who-card">
                <div className="who-title"><Calculator size={18} /> ¿Quiénes somos?</div>
                <p>
                  Somos una empresa familiar de transporte con experiencia real en terreno. Unimos trayectoria,
                  conocimiento técnico y más de 50 años de experiencia en ruta para entregar servicios con control,
                  cumplimiento y confianza.
                </p>
              </div>

              <div className="action-row">
                <button className="btn btn-primary" onClick={handleCopy}><Copy size={18} /> {copied ? 'Copiado' : 'Copiar cotización'}</button>
                <button className="btn btn-secondary" onClick={() => setPreviewOpen(true)}>Vista previa</button>
                <button className="text-link"><Lock size={16} /> Ver módulo interno <ChevronRight size={16} /></button>
              </div>
            </div>
          </div>

          <div className="summary-stack">
            <div className="summary-card">
              <h3>Resumen</h3>
              <SummaryRow label="Valor neto" value={fmtCurrency(calc.neto)} strong />
              <div className={statusClass}>{calc.estado} · utilidad {fmtCurrency(calc.utilidad)}</div>
              <SummaryRow label="Transporte base" value={fmtCurrency(calc.baseServicio)} />
              <SummaryRow label="Retiro local" value={fmtCurrency(calc.retiroTotal)} />
              <SummaryRow label="Radio urbano" value={fmtCurrency(calc.radioTotal)} />
              <SummaryRow label={`Seguro ${(calc.seguroPct * 100).toFixed(1)}%`} value={fmtCurrency(calc.seguroMonto)} />
              <SummaryRow label="IVA" value={fmtCurrency(calc.iva)} />
              <SummaryRow label="Total" value={fmtCurrency(calc.total)} strong />
            </div>
            <div className="summary-card compact">
              <h3>Confianza que se siente en la operación</h3>
              <InfoItem text="Empresa familiar con historia real en transporte." />
              <InfoItem text="Experiencia en ruta, criterio técnico y cumplimiento." />
              <InfoItem text="Cotizador claro, rápido y enfocado en control operativo." />
            </div>
          </div>
        </div>
      </section>

      <section className="content-grid">
        <div className="content-card dark">
          <div className="section-head">
            <h2>Servicios y control comercial</h2>
          </div>
          <div className="metrics-grid">
            <MiniMetric icon={<MapPin size={16} />} label="Distancia" value={`${fmtNumber(calc.km)} km`} />
            <MiniMetric icon={<Truck size={16} />} label="Criterio" value={calc.criterio} />
            <MiniMetric icon={<Calculator size={16} />} label="Posiciones" value={fmtNumber(calc.posicionesCobrables)} />
            <MiniMetric icon={<CheckCircle2 size={16} />} label="Margen" value={`${(calc.margen * 100).toFixed(1)}%`} />
          </div>
          <div className="service-list">
            <p><strong>Logística integral:</strong> Coordinación operativa y soporte para desarrollar el proceso logístico de nuestros clientes.</p>
            <p><strong>Servicio de carga:</strong> Transporte de carga general, consolidada, interregional, primera y última milla.</p>
            <p><strong>Cargas especiales:</strong> Apoyo en servicios para maquinaria, sobredimensión, residuos no peligrosos y requerimientos puntuales.</p>
          </div>
        </div>

        <div className="content-card accent">
          <h2>Quiénes somos, misión y visión</h2>
          <p>
            Somos una empresa familiar de transporte con experiencia real en terreno. Unimos trayectoria,
            conocimiento técnico y más de 50 años de experiencia en ruta para asegurar cada servicio.
          </p>
          <p>
            En Ecotrans trabajamos con foco en control, cumplimiento y eficiencia, cuidando cada detalle de la operación.
            Tu carga no solo se transporta: se gestiona con criterio, respaldo y confianza.
          </p>
          <div className="mission-grid">
            <div>
              <h3>Misión</h3>
              <p>Entregar soluciones de transporte y logística seguras y eficientes, combinando experiencia en terreno, criterio técnico y compromiso real con cada operación.</p>
            </div>
            <div>
              <h3>Visión</h3>
              <p>Ser una empresa familiar reconocida por su cumplimiento, eficiencia operativa y confianza en ruta, creciendo de forma sólida como aliado estratégico de nuestros clientes.</p>
            </div>
          </div>
        </div>
      </section>

      {previewOpen && (
        <div className="modal-backdrop" onClick={() => setPreviewOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="modal-brand">ECOTRANS SPA</div>
                <h3>Vista previa de cotización</h3>
              </div>
              <button className="icon-btn" onClick={() => setPreviewOpen(false)}><X size={20} /></button>
            </div>
            <div className="modal-body">
              <PreviewLine label="Servicio" value={state.servicio} />
              <PreviewLine label="Ruta" value={`${state.origen} → ${state.destino}`} />
              <PreviewLine label="Peso" value={`${fmtNumber(calc.totalKg)} kg`} />
              <PreviewLine label="Volumen" value={`${fmtNumber(calc.totalM3, 2)} m³`} />
              <PreviewLine label="Posiciones cobrables" value={fmtNumber(calc.posicionesCobrables)} />
              <PreviewLine label="Transporte base" value={fmtCurrency(calc.baseServicio)} />
              <PreviewLine label="Retiro local" value={fmtCurrency(calc.retiroTotal)} />
              <PreviewLine label="Radio urbano" value={fmtCurrency(calc.radioTotal)} />
              <PreviewLine label="Seguro" value={fmtCurrency(calc.seguroMonto)} />
              <PreviewLine label="Valor neto" value={fmtCurrency(calc.neto)} strong />
              <PreviewLine label="IVA" value={fmtCurrency(calc.iva)} />
              <PreviewLine label="Total" value={fmtCurrency(calc.total)} strong />
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setPreviewOpen(false)}>Cerrar</button>
              <button className="btn btn-primary" onClick={handleCopy}><Copy size={18} /> Copiar cotización</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function ServiceBox({ title, active, onToggle, badge, children }) {
  return (
    <div className="service-box">
      <div className="service-head">
        <label className="toggle-row">
          <input type="checkbox" checked={active} onChange={onToggle} />
          <span>{title}</span>
        </label>
        <span className="pill">{badge}</span>
      </div>
      <div className="service-content">{children}</div>
    </div>
  );
}

function Quantity({ value, onChange }) {
  return (
    <div className="qty-box">
      <button type="button" onClick={() => onChange(Math.max(1, value - 1))}>-</button>
      <span>{value}</span>
      <button type="button" onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}

function SummaryRow({ label, value, strong = false }) {
  return (
    <div className="summary-row">
      <span className={strong ? 'strong' : ''}>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function InfoItem({ text }) {
  return (
    <div className="info-item"><CheckCircle2 size={16} /> <span>{text}</span></div>
  );
}

function MiniMetric({ icon, label, value }) {
  return (
    <div className="mini-metric">
      <div className="mini-head">{icon}<span>{label}</span></div>
      <strong>{value}</strong>
    </div>
  );
}

function PreviewLine({ label, value, strong = false }) {
  return (
    <div className="preview-line">
      <span className={strong ? 'strong' : ''}>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
