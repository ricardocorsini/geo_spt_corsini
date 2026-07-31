import React, { useId } from 'react';
import { formatarNumero } from '../iseUtils';

const PILHA_X = 302;
const Y_TOPO = 92;
const Y_PONTA = 472;
const PAREDE_X = 116;

function coordenadaY(profundidade, comprimento) {
  return Y_TOPO + (Number(profundidade) / comprimento) * (Y_PONTA - Y_TOPO);
}

function caminhoMola(y) {
  return [
    `M ${PAREDE_X} ${y}`,
    `L 158 ${y}`,
    `L 166 ${y - 7}`,
    `L 178 ${y + 7}`,
    `L 190 ${y - 7}`,
    `L 202 ${y + 7}`,
    `L 214 ${y - 7}`,
    `L 226 ${y + 7}`,
    `L 234 ${y}`,
    `L ${PILHA_X - 8} ${y}`,
  ].join(' ');
}

function Selo({ x, y, children, cor = 'slate' }) {
  const cores = {
    slate: ['#f1f5f9', '#475569'],
    blue: ['#eff6ff', '#1d4ed8'],
    amber: ['#fffbeb', '#92400e'],
  };
  const [fundo, texto] = cores[cor] || cores.slate;

  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="0" y="0" width="116" height="21" rx="3" fill={fundo} />
      <text x="58" y="14" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={texto}>
        {children}
      </text>
    </g>
  );
}

function ApoioVertical({ patternId }) {
  return (
    <g aria-label="Apoio que restringe somente o deslocamento vertical">
      <polygon
        points={`${PILHA_X},${Y_PONTA + 3} ${PILHA_X - 20},${Y_PONTA + 31} ${PILHA_X + 20},${Y_PONTA + 31}`}
        fill="#ffffff"
        stroke="#0f172a"
        strokeWidth="1.6"
      />
      <circle cx={PILHA_X - 10} cy={Y_PONTA + 37} r="4" fill="#fff" stroke="#0f172a" strokeWidth="1.4" />
      <circle cx={PILHA_X + 10} cy={Y_PONTA + 37} r="4" fill="#fff" stroke="#0f172a" strokeWidth="1.4" />
      <line x1={PILHA_X - 30} y1={Y_PONTA + 43} x2={PILHA_X + 30} y2={Y_PONTA + 43} stroke="#0f172a" strokeWidth="1.6" />
      <rect
        x={PILHA_X - 30}
        y={Y_PONTA + 43}
        width="60"
        height="11"
        fill={`url(#${patternId})`}
      />
    </g>
  );
}

export default function ModeloEstacaSVG({
  resultado,
  identificacao,
  cotaInicioEstaca,
}) {
  const idBase = useId().replace(/:/g, '');
  const ids = {
    setaCarga: `${idBase}-seta-carga`,
    setaCota: `${idBase}-seta-cota`,
    solo: `${idBase}-solo`,
    apoio: `${idBase}-apoio`,
    sombra: `${idBase}-sombra`,
  };
  const nos = resultado?.nos || [];
  const cargas = resultado?.cargas_aplicadas || {};
  const comprimento =
    Number(resultado?.propriedades?.comprimento_m) ||
    Math.max(...nos.map((no) => Number(no.profundidade_m) || 0), 1);
  const apoio = resultado?.modelo?.apoio_ponta || {};
  const noPonta = nos[nos.length - 1];
  const cotaInicio = Number(cotaInicioEstaca);
  const possuiCotaInicio = Number.isFinite(cotaInicio);

  // `Number(null)` resulta em zero. A verificação explícita evita desenhar
  // uma mola fictícia no topo livre quando a API devolve rigidez nula.
  const nosComMola = nos.filter((no) => {
    const rigidez = no.rigidez_mola_x_tf_m;
    return rigidez !== null && rigidez !== undefined && Number(rigidez) > 0;
  });

  return (
    <section className="overflow-hidden rounded-lg border border-slate-300 border-t-4 border-t-blue-700 bg-white shadow-md ring-1 ring-slate-100">
      <header className="flex flex-col gap-2 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-blue-50 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-slate-800">Modelo estrutural</h3>
            <span className="rounded-full bg-blue-700 px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.12em] text-white">
              Visualização principal
            </span>
            <span className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.12em] text-slate-500">
              Modelo numérico 2D
            </span>
          </div>
          <p className="mt-0.5 text-[10px] text-slate-500">{identificacao}</p>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-right font-mono text-[9px] text-slate-500">
          <span>Eixo:</span><strong className="text-slate-700">global −Y</strong>
          <span>Não linearidade:</span><strong className="text-slate-700">não</strong>
          <span>Vínculo lateral:</span><strong className="text-blue-700">molas em DX</strong>
        </div>
      </header>

      <div className="bg-white p-3 sm:p-5">
        <svg
          viewBox="0 0 540 650"
          className="mx-auto block h-auto w-full"
          style={{ maxWidth: '980px' }}
          role="img"
          aria-label="Modelo técnico da estaca, molas horizontais, cargas e apoio vertical na ponta"
        >
          <defs>
            <marker id={ids.setaCarga} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#b91c1c" />
            </marker>
            <marker id={ids.setaCota} markerWidth="7" markerHeight="7" refX="3.5" refY="3.5" orient="auto-start-reverse">
              <path d="M0,0 L7,3.5 L0,7 Z" fill="#64748b" />
            </marker>
            <pattern id={ids.solo} width="18" height="18" patternUnits="userSpaceOnUse">
              <path d="M0 6 H18 M3 14 H11" stroke="#cbd5e1" strokeWidth="0.7" />
              <circle cx="14" cy="14" r="0.9" fill="#94a3b8" />
            </pattern>
            <pattern id={ids.apoio} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="8" stroke="#64748b" strokeWidth="1" />
            </pattern>
            <filter id={ids.sombra} x="-40%" y="-20%" width="180%" height="140%">
              <feDropShadow dx="0" dy="1" stdDeviation="1.6" floodColor="#0f172a" floodOpacity="0.18" />
            </filter>
          </defs>

          <rect x="60" y="72" width="420" height="418" rx="2" fill="#f8fafc" stroke="#cbd5e1" />
          <rect x="69" y={Y_TOPO} width="396" height={Y_PONTA - Y_TOPO} fill={`url(#${ids.solo})`} opacity="0.78" />
          <line x1="69" y1={Y_TOPO} x2="465" y2={Y_TOPO} stroke="#334155" strokeWidth="1.4" />
          <text x="74" y={Y_TOPO - 7} fontSize="8.5" fontWeight="700" fill="#475569">
            COTA DE INÍCIO DA ESTACA
            {possuiCotaInicio && ` = ${formatarNumero(cotaInicio, 2)} m`}
          </text>

          <line x1={PAREDE_X} y1={Y_TOPO + 16} x2={PAREDE_X} y2={Y_PONTA} stroke="#475569" strokeWidth="2.2" />
          {Array.from({ length: 23 }, (_, indice) => Y_TOPO + 15 + indice * 17)
            .filter((y) => y < Y_PONTA + 1)
            .map((y) => (
              <line key={y} x1={PAREDE_X - 9} y1={y + 7} x2={PAREDE_X} y2={y} stroke="#94a3b8" strokeWidth="1" />
            ))}
          <text x={PAREDE_X - 14} y={Y_TOPO + 9} textAnchor="end" fontSize="8" fill="#64748b">WINKLER</text>

          <g filter={`url(#${ids.sombra})`}>
            <rect x={PILHA_X - 9} y={Y_TOPO} width="18" height={Y_PONTA - Y_TOPO} fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.6" />
            <line x1={PILHA_X} y1={Y_TOPO} x2={PILHA_X} y2={Y_PONTA} stroke="#64748b" strokeWidth="0.8" strokeDasharray="7 4" />
          </g>

          {nosComMola.map((no) => {
            const y = coordenadaY(no.profundidade_m, comprimento);
            const ponta = no.tipo === 'ponta';
            return (
              <g key={`mola-${no.no}`}>
                <path d={caminhoMola(y)} fill="none" stroke={ponta ? '#b45309' : '#475569'} strokeWidth={ponta ? 1.9 : 1.45} />
                <rect x="128" y={y - 11} width="59" height="13" rx="2" fill="#fff" opacity="0.9" />
                <text x="132" y={y - 2} fontSize="7.5" fontFamily="ui-monospace, monospace" fill={ponta ? '#92400e' : '#475569'}>
                  {ponta ? 'Kx,p' : 'Kx'}={formatarNumero(no.rigidez_mola_x_tf_m, 0)}
                </text>
              </g>
            );
          })}

          {nos.map((no) => {
            const y = coordenadaY(no.profundidade_m, comprimento);
            const ponta = no.tipo === 'ponta';
            const profundidade = Number(no.profundidade_m) || 0;
            const cotaNo = possuiCotaInicio ? cotaInicio - profundidade : null;
            return (
              <g key={`no-${no.no}`}>
                <circle cx={PILHA_X} cy={y} r={ponta ? 4.5 : 3.7} fill="#fff" stroke={ponta ? '#b45309' : '#0f172a'} strokeWidth="1.5" />
                <line x1={PILHA_X + 11} y1={y} x2={PILHA_X + 20} y2={y} stroke="#94a3b8" />
                <text x={PILHA_X + 24} y={y + 3} fontSize="8" fontFamily="ui-monospace, monospace" fill="#475569">
                  {no.no} · z={formatarNumero(profundidade, 2)} m
                  {possuiCotaInicio && ` · cota=${formatarNumero(cotaNo, 2)} m`}
                </text>
              </g>
            );
          })}

          <g aria-label="Carregamentos aplicados no topo">
            <line x1={PILHA_X - 2} y1="55" x2={PILHA_X + 86} y2="55" stroke="#b91c1c" strokeWidth="2.1" markerEnd={`url(#${ids.setaCarga})`} />
            <text x={PILHA_X + 91} y="59" fontSize="9" fontWeight="700" fill="#991b1b">
              H = {formatarNumero(cargas.horizontal_x_tf, 2)} tf
            </text>
            <line x1={PILHA_X - 25} y1="43" x2={PILHA_X - 25} y2={Y_TOPO - 4} stroke="#b91c1c" strokeWidth="2.1" markerEnd={`url(#${ids.setaCarga})`} />
            <text x={PILHA_X - 35} y="39" textAnchor="end" fontSize="9" fontWeight="700" fill="#991b1b">
              N = {formatarNumero(cargas.axial_compressao_tf, 2)} tf
            </text>
            <path d={`M ${PILHA_X + 22} ${Y_TOPO - 5} A 28 28 0 1 1 ${PILHA_X + 16} 49`} fill="none" stroke="#b91c1c" strokeWidth="2" markerEnd={`url(#${ids.setaCarga})`} />
            <text x={PILHA_X + 29} y="34" fontSize="9" fontWeight="700" fill="#991b1b">
              Mz = {formatarNumero(cargas.momento_z_tf_m, 2)} tf·m
            </text>
          </g>

          <ApoioVertical patternId={ids.apoio} />
          <line x1={PILHA_X + 25} y1={Y_PONTA + 68} x2="414" y2={Y_PONTA + 68} stroke="#b45309" strokeWidth="1" />
          <text x="418" y={Y_PONTA + 66} fontSize="8" fontWeight="700" fill="#92400e">DY IMPEDIDO</text>
          <text x="418" y={Y_PONTA + 78} fontSize="8" fill="#92400e">DX livre + Kx,ponta</text>
          <text x="418" y={Y_PONTA + 90} fontSize="8" fill="#64748b">RZ livre</text>

          <line x1="84" y1={Y_TOPO} x2="84" y2={Y_PONTA} stroke="#64748b" strokeWidth="0.9" markerStart={`url(#${ids.setaCota})`} markerEnd={`url(#${ids.setaCota})`} />
          <line x1="80" y1={Y_TOPO} x2="98" y2={Y_TOPO} stroke="#64748b" />
          <line x1="80" y1={Y_PONTA} x2="98" y2={Y_PONTA} stroke="#64748b" />
          <rect x="65" y="262" width="38" height="42" fill="#f8fafc" />
          <text x="84" y="279" textAnchor="middle" fontSize="8" fill="#475569">L</text>
          <text x="84" y="292" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#334155">{formatarNumero(comprimento, 2)} m</text>

          <Selo x="374" y="107" cor="blue">TOPO LIVRE</Selo>
          <Selo x="374" y="136">MOLAS EM DX</Selo>
          <Selo x="374" y="165" cor="amber">APOIO SÓ EM DY</Selo>

          <g transform="translate(418 416)">
            <line x1="0" y1="0" x2="34" y2="0" stroke="#0f172a" strokeWidth="1.2" markerEnd={`url(#${ids.setaCota})`} />
            <line x1="0" y1="0" x2="0" y2="-34" stroke="#0f172a" strokeWidth="1.2" markerEnd={`url(#${ids.setaCota})`} />
            <text x="39" y="4" fontSize="8" fontWeight="700" fill="#334155">+X</text>
            <text x="-9" y="-39" fontSize="8" fontWeight="700" fill="#334155">+Y</text>
          </g>

          <text x="69" y="590" fontSize="7.5" fill="#64748b">
            Condição de ponta: {apoio.DY || 'DY impedido'} · {apoio.DX || 'DX com mola'} · Kx,p = {formatarNumero(noPonta?.rigidez_mola_x_tf_m, 2)} tf/m
          </text>

          <g transform="translate(76 622)">
            <line x1="0" y1="0" x2="26" y2="0" stroke="#0f172a" strokeWidth="5" />
            <text x="34" y="3" fontSize="8" fill="#475569">eixo da estaca</text>
            <path d="M 151 0 L 160 -6 L 169 6 L 178 0" fill="none" stroke="#475569" strokeWidth="1.4" />
            <text x="186" y="3" fontSize="8" fill="#475569">mola horizontal</text>
          </g>
        </svg>
      </div>
    </section>
  );
}
