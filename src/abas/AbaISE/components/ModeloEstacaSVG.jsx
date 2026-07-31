import React, { useMemo } from 'react';
import { formatarNumero } from '../iseUtils';

function Spring({ x, y, comprimento = 54 }) {
  const pontos = [
    [x, y],
    [x - 8, y],
    [x - 14, y - 6],
    [x - 22, y + 6],
    [x - 30, y - 6],
    [x - 38, y + 6],
    [x - 44, y],
    [x - comprimento, y],
  ];

  return (
    <polyline
      points={pontos.map((ponto) => ponto.join(',')).join(' ')}
      fill="none"
      stroke="#64748b"
      strokeWidth="1.5"
    />
  );
}

export default function ModeloEstacaSVG({ resultado, identificacao }) {
  const nos = resultado?.nos || [];
  const cargas = resultado?.cargas_aplicadas || {};
  const comprimento =
    Number(resultado?.propriedades?.comprimento_m) ||
    Math.max(...nos.map((no) => Number(no.profundidade_m) || 0), 1);

  const pontosDeformada = useMemo(() => {
    if (!nos.length) return '';
    const maxAbs = Math.max(
      ...nos.map((no) => Math.abs(Number(no.deslocamento_x_m) || 0)),
      1e-12
    );

    return nos
      .map((no) => {
        const y = 58 + (Number(no.profundidade_m) / comprimento) * 302;
        const deslocamento = Number(no.deslocamento_x_m) || 0;
        const x = 190 + (deslocamento / maxAbs) * 52;
        return `${x},${y}`;
      })
      .join(' ');
  }, [nos, comprimento]);

  return (
    <div className="rounded border border-slate-300 bg-white p-3">
      <div className="mb-1 flex items-start justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-700">
            Modelo estrutural
          </h3>
          <p className="text-[10px] text-slate-500">{identificacao}</p>
        </div>
        <div className="text-right text-[10px] text-slate-500">
          <div>Estaca: eixo global −Y</div>
          <div>Deformada lateral amplificada</div>
        </div>
      </div>

      <svg
        viewBox="0 0 380 420"
        className="mx-auto w-full max-w-[420px]"
        role="img"
        aria-label="Esquema da estaca, molas, carregamentos e deformada"
      >
        <defs>
          <marker
            id="ise-arrow-blue"
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="4"
            orient="auto"
          >
            <path d="M0,0 L8,4 L0,8 Z" fill="#2563eb" />
          </marker>
          <marker
            id="ise-arrow-red"
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="4"
            orient="auto"
          >
            <path d="M0,0 L8,4 L0,8 Z" fill="#dc2626" />
          </marker>
          <marker
            id="ise-arrow-violet"
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="4"
            orient="auto"
          >
            <path d="M0,0 L8,4 L0,8 Z" fill="#7c3aed" />
          </marker>
        </defs>

        <rect x="28" y="48" width="324" height="318" fill="#f8fafc" />
        <line x1="190" y1="58" x2="190" y2="360" stroke="#0f172a" strokeWidth="7" />

        {nos
          .filter((no) => no.tipo === 'mola')
          .map((no) => {
            const y = 58 + (Number(no.profundidade_m) / comprimento) * 302;
            return (
              <g key={no.no}>
                <Spring x={186} y={y} />
                <line x1="126" y1={y - 10} x2="126" y2={y + 10} stroke="#475569" />
                <text x="118" y={y + 3} textAnchor="end" fontSize="8" fill="#64748b">
                  {formatarNumero(no.rigidez_mola_x_tf_m, 1)}
                </text>
              </g>
            );
          })}

        {nos.map((no) => {
          const y = 58 + (Number(no.profundidade_m) / comprimento) * 302;
          return (
            <g key={`no-${no.no}`}>
              <circle cx="190" cy={y} r="4" fill="#fff" stroke="#0f172a" strokeWidth="1.5" />
              <text x="204" y={y + 3} fontSize="8" fill="#64748b">
                {no.no} · {formatarNumero(no.profundidade_m, 2)} m
              </text>
            </g>
          );
        })}

        <polyline
          points={pontosDeformada}
          fill="none"
          stroke="#059669"
          strokeWidth="2.5"
          strokeDasharray="5 3"
        />

        <line
          x1="190"
          y1="34"
          x2="262"
          y2="34"
          stroke="#2563eb"
          strokeWidth="2"
          markerEnd="url(#ise-arrow-blue)"
        />
        <text x="268" y="38" fontSize="9" fill="#1d4ed8">
          H = {formatarNumero(cargas.horizontal_x_tf, 2)} tf
        </text>

        <line
          x1="174"
          y1="15"
          x2="174"
          y2="50"
          stroke="#dc2626"
          strokeWidth="2"
          markerEnd="url(#ise-arrow-red)"
        />
        <text x="128" y="13" fontSize="9" fill="#b91c1c">
          N = {formatarNumero(cargas.axial_compressao_tf, 2)} tf
        </text>

        <path
          d="M 214 55 A 25 25 0 1 1 209 27"
          fill="none"
          stroke="#7c3aed"
          strokeWidth="2"
          markerEnd="url(#ise-arrow-violet)"
        />
        <text x="234" y="18" fontSize="9" fill="#6d28d9">
          Mz = {formatarNumero(cargas.momento_z_tf_m, 2)} tf·m
        </text>

        <polygon points="190,360 172,386 208,386" fill="#f59e0b" stroke="#92400e" />
        <line x1="162" y1="388" x2="218" y2="388" stroke="#92400e" strokeWidth="2" />
        {[166, 178, 190, 202, 214].map((x) => (
          <line key={x} x1={x} y1="388" x2={x - 7} y2="398" stroke="#92400e" />
        ))}

        <g transform="translate(286 380)">
          <line x1="0" y1="0" x2="34" y2="0" stroke="#dc2626" markerEnd="url(#ise-arrow-red)" />
          <line x1="0" y1="0" x2="0" y2="-34" stroke="#2563eb" markerEnd="url(#ise-arrow-blue)" />
          <text x="39" y="4" fontSize="8" fill="#b91c1c">+X</text>
          <text x="-8" y="-39" fontSize="8" fill="#1d4ed8">+Y</text>
        </g>

        <line x1="38" y1="58" x2="38" y2="360" stroke="#94a3b8" />
        <line x1="34" y1="58" x2="43" y2="58" stroke="#94a3b8" />
        <line x1="34" y1="360" x2="43" y2="360" stroke="#94a3b8" />
        <text
          x="22"
          y="210"
          fontSize="9"
          fill="#64748b"
          textAnchor="middle"
          transform="rotate(-90 22 210)"
        >
          L = {formatarNumero(comprimento, 2)} m
        </text>
      </svg>
    </div>
  );
}
