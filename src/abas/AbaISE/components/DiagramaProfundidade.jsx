import React, { useMemo, useState } from 'react';
import { formatarNumero } from '../iseUtils';

const LARGURA = 360;
const EIXO_X = 180;
const AMPLITUDE_DIAGRAMA = 96;
const MARGEM = { topo: 45, direita: 27, base: 42, esquerda: 44 };

function passoAgradavel(valorBruto) {
  if (!Number.isFinite(valorBruto) || valorBruto <= 0) return 1;

  const potencia = 10 ** Math.floor(Math.log10(valorBruto));
  const normalizado = valorBruto / potencia;
  const base =
    normalizado <= 1
      ? 1
      : normalizado <= 2
        ? 2
        : normalizado <= 2.5
          ? 2.5
          : normalizado <= 5
            ? 5
            : 10;

  return base * potencia;
}

function criarTicksProfundidade(maxProfundidade) {
  if (maxProfundidade <= 0) return [0];

  const passo = passoAgradavel(maxProfundidade / 7);
  const ticks = [];

  for (let valor = 0; valor <= maxProfundidade + 1e-9; valor += passo) {
    ticks.push(Number(valor.toFixed(10)));
  }

  if (Math.abs(ticks[ticks.length - 1] - maxProfundidade) > 1e-8) {
    ticks.push(maxProfundidade);
  }

  return ticks;
}

function sinalDoValor(valor, tolerancia) {
  if (valor > tolerancia) return 1;
  if (valor < -tolerancia) return -1;
  return 0;
}

function pontoDeCruzamento(a, b) {
  const denominador = b.valorPlotado - a.valorPlotado;
  const fracao = denominador === 0 ? 0 : -a.valorPlotado / denominador;

  return {
    ...a,
    indice: `${a.indice}-${b.indice}-zero`,
    profundidade:
      a.profundidade + (b.profundidade - a.profundidade) * fracao,
    valorPlotado: 0,
  };
}

function criarFaixasPorSinal(dados, tolerancia) {
  const faixas = [];

  for (let indice = 0; indice < dados.length - 1; indice += 1) {
    const a = dados[indice];
    const b = dados[indice + 1];
    const sinalA = sinalDoValor(a.valorPlotado, tolerancia);
    const sinalB = sinalDoValor(b.valorPlotado, tolerancia);

    if (sinalA !== 0 && sinalB !== 0 && sinalA !== sinalB) {
      const zero = pontoDeCruzamento(a, b);
      faixas.push({ a, b: zero, sinal: sinalA });
      faixas.push({ a: zero, b, sinal: sinalB });
      continue;
    }

    faixas.push({
      a,
      b,
      sinal: sinalA || sinalB || 1,
    });
  }

  return faixas;
}

function selecionarRotulos(dados, tolerancia) {
  const indices = new Set([0, dados.length - 1]);
  let maiorPositivo = null;
  let menorNegativo = null;

  dados.forEach((ponto) => {
    if (
      ponto.valorPlotado > tolerancia &&
      (!maiorPositivo || ponto.valorPlotado > maiorPositivo.valorPlotado)
    ) {
      maiorPositivo = ponto;
    }

    if (
      ponto.valorPlotado < -tolerancia &&
      (!menorNegativo || ponto.valorPlotado < menorNegativo.valorPlotado)
    ) {
      menorNegativo = ponto;
    }
  });

  if (maiorPositivo) indices.add(maiorPositivo.indice);
  if (menorNegativo) indices.add(menorNegativo.indice);

  return dados.filter(
    (ponto) =>
      indices.has(ponto.indice) &&
      Math.abs(ponto.valorPlotado) > tolerancia
  );
}

export default function DiagramaProfundidade({
  titulo,
  subtitulo,
  pontos = [],
  unidade,
  corPositiva = '#dc2626',
  corNegativa = '#2563eb',
  escalaValor = 1,
}) {
  const [pontoAtivo, setPontoAtivo] = useState(null);

  const dados = useMemo(
    () =>
      pontos
        .map((ponto, indice) => ({
          ...ponto,
          indice,
          profundidade: Number(ponto.profundidade_m),
          valorPlotado: Number(ponto.valor) * escalaValor,
        }))
        .filter(
          (ponto) =>
            Number.isFinite(ponto.profundidade) &&
            Number.isFinite(ponto.valorPlotado)
        ),
    [pontos, escalaValor]
  );

  if (dados.length === 0) {
    return (
      <div className="overflow-hidden rounded border border-slate-300 bg-white">
        <div className="border-b border-slate-200 px-3 py-2.5">
          <h3 className="text-sm font-bold text-slate-700">{titulo}</h3>
        </div>
        <div className="flex h-80 items-center justify-center text-xs text-slate-400">
          Sem dados para o diagrama.
        </div>
      </div>
    );
  }

  const maxProfundidade = Math.max(
    ...dados.map((ponto) => ponto.profundidade),
    1
  );
  const maxAbsReal = Math.max(
    ...dados.map((ponto) => Math.abs(ponto.valorPlotado)),
    0
  );
  const maxAbsEscala = maxAbsReal > 1e-12 ? maxAbsReal : 1;
  const tolerancia = Math.max(maxAbsReal, 1) * 1e-10;
  const altura = Math.min(
    780,
    Math.max(500, 130 + maxProfundidade * 42)
  );
  const alturaPlot = altura - MARGEM.topo - MARGEM.base;

  const x = (valor) =>
    EIXO_X + (valor / maxAbsEscala) * AMPLITUDE_DIAGRAMA;
  const y = (profundidade) =>
    MARGEM.topo + (profundidade / maxProfundidade) * alturaPlot;
  const corDoSinal = (sinal) =>
    sinal >= 0 ? corPositiva : corNegativa;

  const ticksProfundidade = criarTicksProfundidade(maxProfundidade);
  const faixas = criarFaixasPorSinal(dados, tolerancia);
  const passoOrdenadas = Math.max(1, Math.ceil(dados.length / 22));
  const pontosRotulados = selecionarRotulos(dados, tolerancia);
  const maximo = dados.reduce((atual, ponto) =>
    Math.abs(ponto.valorPlotado) > Math.abs(atual.valorPlotado)
      ? ponto
      : atual
  );
  const profundidadesNos = [
    ...new Set(
      dados
        .filter((ponto) => ponto.lado !== 'interno')
        .map((ponto) => ponto.profundidade)
    ),
  ];

  const tooltipX = pontoAtivo
    ? Math.min(
        Math.max(
          x(pontoAtivo.valorPlotado) > EIXO_X
            ? x(pontoAtivo.valorPlotado) - 174
            : x(pontoAtivo.valorPlotado) + 12,
          6
        ),
        LARGURA - 172
      )
    : 0;
  const tooltipY = pontoAtivo
    ? Math.min(
        Math.max(y(pontoAtivo.profundidade) - 58, 5),
        altura - 59
      )
    : 0;

  return (
    <article className="overflow-hidden rounded border border-slate-300 bg-white shadow-sm">
      <div className="min-h-[96px] border-b border-slate-200 px-3 py-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-slate-800">
              {titulo}
            </h3>
            {subtitulo && (
              <p className="mt-0.5 text-[10px] leading-tight text-slate-500">
                {subtitulo}
              </p>
            )}
          </div>

          <div className="shrink-0 text-right">
            <div className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
              Máximo absoluto
            </div>
            <div className="font-mono text-xs font-bold text-slate-800">
              {formatarNumero(maximo.valorPlotado, 4)}{' '}
              <span className="font-sans text-[9px] font-medium text-slate-500">
                {unidade}
              </span>
            </div>
            <div className="text-[9px] text-slate-400">
              z = {formatarNumero(maximo.profundidade, 2)} m
            </div>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-3 text-[9px] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <span
              className="h-2 w-2 rounded-sm"
              style={{ backgroundColor: corPositiva }}
            />
            positivo
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="h-2 w-2 rounded-sm"
              style={{ backgroundColor: corNegativa }}
            />
            negativo
          </span>
          <span className="ml-auto rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-600">
            {unidade}
          </span>
        </div>
      </div>

      <div className="bg-gradient-to-b from-slate-50/80 to-white p-1.5">
        <svg
          viewBox={`0 0 ${LARGURA} ${altura}`}
          className="mx-auto block w-full max-w-[380px]"
          role="img"
          aria-label={`${titulo} ao longo da profundidade`}
        >
          <rect
            x={MARGEM.esquerda}
            y={MARGEM.topo}
            width={LARGURA - MARGEM.esquerda - MARGEM.direita}
            height={alturaPlot}
            fill="#ffffff"
            stroke="#e2e8f0"
          />

          {ticksProfundidade.map((tick, indice) => (
            <g key={`prof-${indice}-${tick}`}>
              <line
                x1={MARGEM.esquerda}
                x2={LARGURA - MARGEM.direita}
                y1={y(tick)}
                y2={y(tick)}
                stroke="#e2e8f0"
                strokeDasharray="3 4"
              />
              <line
                x1={MARGEM.esquerda - 4}
                x2={MARGEM.esquerda}
                y1={y(tick)}
                y2={y(tick)}
                stroke="#64748b"
              />
              <text
                x={MARGEM.esquerda - 8}
                y={y(tick) + 3.5}
                textAnchor="end"
                fontSize="9"
                fill="#64748b"
              >
                {formatarNumero(tick, 2)}
              </text>
            </g>
          ))}

          <text
            x={MARGEM.esquerda - 8}
            y={MARGEM.topo - 13}
            textAnchor="end"
            fontSize="8"
            fontWeight="600"
            fill="#475569"
          >
            z (m)
          </text>

          <g aria-hidden="true">
            <line
              x1={EIXO_X - 44}
              x2={EIXO_X + 44}
              y1={MARGEM.topo - 18}
              y2={MARGEM.topo - 18}
              stroke="#94a3b8"
            />
            <polygon
              points={`${EIXO_X - 44},${MARGEM.topo - 18} ${
                EIXO_X - 37
              },${MARGEM.topo - 22} ${EIXO_X - 37},${MARGEM.topo - 14}`}
              fill="#94a3b8"
            />
            <polygon
              points={`${EIXO_X + 44},${MARGEM.topo - 18} ${
                EIXO_X + 37
              },${MARGEM.topo - 22} ${EIXO_X + 37},${MARGEM.topo - 14}`}
              fill="#94a3b8"
            />
            <text
              x={EIXO_X - 51}
              y={MARGEM.topo - 14}
              textAnchor="end"
              fontSize="10"
              fontWeight="700"
              fill={corNegativa}
            >
              −
            </text>
            <text
              x={EIXO_X + 51}
              y={MARGEM.topo - 14}
              fontSize="10"
              fontWeight="700"
              fill={corPositiva}
            >
              +
            </text>
          </g>

          {faixas.map((faixa, indice) => {
            const caminho = [
              `M ${EIXO_X} ${y(faixa.a.profundidade)}`,
              `L ${x(faixa.a.valorPlotado)} ${y(faixa.a.profundidade)}`,
              `L ${x(faixa.b.valorPlotado)} ${y(faixa.b.profundidade)}`,
              `L ${EIXO_X} ${y(faixa.b.profundidade)}`,
              'Z',
            ].join(' ');

            return (
              <path
                key={`faixa-${indice}`}
                d={caminho}
                fill={corDoSinal(faixa.sinal)}
                opacity="0.16"
              />
            );
          })}

          {dados.map((ponto, indice) => {
            const deveMostrar =
              indice === 0 ||
              indice === dados.length - 1 ||
              indice % passoOrdenadas === 0 ||
              ponto.lado !== 'interno';

            if (!deveMostrar) return null;

            return (
              <line
                key={`ordenada-${ponto.indice}`}
                x1={EIXO_X}
                x2={x(ponto.valorPlotado)}
                y1={y(ponto.profundidade)}
                y2={y(ponto.profundidade)}
                stroke={corDoSinal(
                  sinalDoValor(ponto.valorPlotado, tolerancia)
                )}
                strokeWidth="0.8"
                opacity="0.58"
              />
            );
          })}

          {faixas.map((faixa, indice) => (
            <line
              key={`curva-${indice}`}
              x1={x(faixa.a.valorPlotado)}
              x2={x(faixa.b.valorPlotado)}
              y1={y(faixa.a.profundidade)}
              y2={y(faixa.b.profundidade)}
              stroke={corDoSinal(faixa.sinal)}
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}

          <line
            x1={EIXO_X}
            x2={EIXO_X}
            y1={MARGEM.topo}
            y2={altura - MARGEM.base}
            stroke="#1e293b"
            strokeWidth="2.2"
          />

          {profundidadesNos.map((profundidade) => (
            <circle
              key={`no-${profundidade}`}
              cx={EIXO_X}
              cy={y(profundidade)}
              r="2.5"
              fill="#ffffff"
              stroke="#1e293b"
              strokeWidth="1.2"
            />
          ))}

          {pontosRotulados.map((ponto) => {
            const paraDireita = ponto.valorPlotado >= 0;
            return (
              <g key={`rotulo-${ponto.indice}`} pointerEvents="none">
                <circle
                  cx={x(ponto.valorPlotado)}
                  cy={y(ponto.profundidade)}
                  r="2.8"
                  fill={corDoSinal(
                    sinalDoValor(ponto.valorPlotado, tolerancia)
                  )}
                  stroke="#ffffff"
                  strokeWidth="1"
                />
                <text
                  x={x(ponto.valorPlotado) + (paraDireita ? 6 : -6)}
                  y={y(ponto.profundidade) - 4}
                  textAnchor={paraDireita ? 'start' : 'end'}
                  fontSize="8.5"
                  fontWeight="700"
                  fill={corDoSinal(
                    sinalDoValor(ponto.valorPlotado, tolerancia)
                  )}
                  stroke="#ffffff"
                  strokeWidth="2.6"
                  paintOrder="stroke"
                >
                  {formatarNumero(ponto.valorPlotado, 3)}
                </text>
              </g>
            );
          })}

          {dados.map((ponto) => (
            <circle
              key={`hit-${ponto.elemento}-${ponto.indice}`}
              cx={x(ponto.valorPlotado)}
              cy={y(ponto.profundidade)}
              r="7"
              fill="transparent"
              className="cursor-crosshair"
              onPointerEnter={() => setPontoAtivo(ponto)}
              onPointerLeave={() => setPontoAtivo(null)}
              onPointerDown={() => setPontoAtivo(ponto)}
            >
              <title>
                {`z=${formatarNumero(ponto.profundidade, 3)} m; ` +
                  `${formatarNumero(ponto.valorPlotado, 5)} ${unidade}`}
              </title>
            </circle>
          ))}

          {pontoAtivo && (
            <g pointerEvents="none">
              <line
                x1={EIXO_X}
                x2={x(pontoAtivo.valorPlotado)}
                y1={y(pontoAtivo.profundidade)}
                y2={y(pontoAtivo.profundidade)}
                stroke="#0f172a"
                strokeDasharray="2 2"
              />
              <circle
                cx={x(pontoAtivo.valorPlotado)}
                cy={y(pontoAtivo.profundidade)}
                r="4"
                fill={corDoSinal(
                  sinalDoValor(pontoAtivo.valorPlotado, tolerancia)
                )}
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <rect
                x={tooltipX}
                y={tooltipY}
                width="166"
                height="52"
                rx="4"
                fill="#0f172a"
                opacity="0.96"
              />
              <text
                x={tooltipX + 9}
                y={tooltipY + 17}
                fontSize="10"
                fontWeight="700"
                fill="#ffffff"
              >
                {formatarNumero(pontoAtivo.valorPlotado, 5)} {unidade}
              </text>
              <text
                x={tooltipX + 9}
                y={tooltipY + 32}
                fontSize="9"
                fill="#cbd5e1"
              >
                z = {formatarNumero(pontoAtivo.profundidade, 3)} m
              </text>
              <text
                x={tooltipX + 9}
                y={tooltipY + 45}
                fontSize="8"
                fill="#94a3b8"
              >
                {pontoAtivo.elemento} · {pontoAtivo.lado}
              </text>
            </g>
          )}

          <g aria-hidden="true">
            <line
              x1={EIXO_X - AMPLITUDE_DIAGRAMA}
              x2={EIXO_X + AMPLITUDE_DIAGRAMA}
              y1={altura - MARGEM.base + 13}
              y2={altura - MARGEM.base + 13}
              stroke="#cbd5e1"
            />
            <line
              x1={EIXO_X - AMPLITUDE_DIAGRAMA}
              x2={EIXO_X - AMPLITUDE_DIAGRAMA}
              y1={altura - MARGEM.base + 9}
              y2={altura - MARGEM.base + 17}
              stroke="#94a3b8"
            />
            <line
              x1={EIXO_X}
              x2={EIXO_X}
              y1={altura - MARGEM.base + 9}
              y2={altura - MARGEM.base + 17}
              stroke="#64748b"
            />
            <line
              x1={EIXO_X + AMPLITUDE_DIAGRAMA}
              x2={EIXO_X + AMPLITUDE_DIAGRAMA}
              y1={altura - MARGEM.base + 9}
              y2={altura - MARGEM.base + 17}
              stroke="#94a3b8"
            />
            <text
              x={EIXO_X - AMPLITUDE_DIAGRAMA}
              y={altura - 8}
              textAnchor="middle"
              fontSize="8"
              fill="#64748b"
            >
              {maxAbsReal > 1e-12
                ? `−${formatarNumero(maxAbsReal, 2)}`
                : '0'}
            </text>
            <text
              x={EIXO_X}
              y={altura - 8}
              textAnchor="middle"
              fontSize="8"
              fontWeight="700"
              fill="#475569"
            >
              0
            </text>
            <text
              x={EIXO_X + AMPLITUDE_DIAGRAMA}
              y={altura - 8}
              textAnchor="middle"
              fontSize="8"
              fill="#64748b"
            >
              {maxAbsReal > 1e-12
                ? `+${formatarNumero(maxAbsReal, 2)}`
                : '0'}
            </text>
          </g>
        </svg>
      </div>
    </article>
  );
}
