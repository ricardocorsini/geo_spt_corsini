import React from 'react';
import { inputCls } from '../iseUtils';

function CampoNumero({
  label,
  value,
  onChange,
  step = 'any',
  placeholder,
  min,
  max,
  ajuda,
}) {
  return (
    <div>
      <label className="text-xs text-slate-600 block mb-0.5">{label}</label>
      <input
        type="number"
        step={step}
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${inputCls} w-full`}
      />
      {ajuda && <div className="mt-0.5 text-[10px] text-slate-400">{ajuda}</div>}
    </div>
  );
}

function TituloSecao({ numero, titulo, descricao }) {
  return (
    <div className="mb-3">
      <div className="flex items-center gap-2">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
          {numero}
        </span>
        <h3 className="text-sm font-bold text-slate-700">{titulo}</h3>
      </div>
      {descricao && (
        <p className="ml-7 mt-0.5 text-[11px] text-slate-500">{descricao}</p>
      )}
    </div>
  );
}

export default function CamposEntradaISE({
  formulario,
  atualizarCampo,
  atualizarCampoAninhado,
}) {
  return (
    <div className="space-y-3">
      <section className="bg-slate-50 border border-slate-200 rounded p-3">
        <TituloSecao
          numero="1"
          titulo="Modelo"
          descricao="Identificação, comprimento e refinamento dos diagramas."
        />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="text-xs text-slate-600 block mb-0.5">
              Identificação
            </label>
            <input
              type="text"
              value={formulario.identificacao}
              onChange={(e) => atualizarCampo('identificacao', e.target.value)}
              className={`${inputCls} w-full`}
            />
          </div>
          <CampoNumero
            label="Comprimento da estaca (m)"
            value={formulario.comprimento_m}
            onChange={(valor) => atualizarCampo('comprimento_m', valor)}
            step="0.1"
            min="0.1"
          />
          <CampoNumero
            label="Cota de início da estaca (m)"
            value={formulario.cota_inicio_estaca_m}
            onChange={(valor) =>
              atualizarCampo('cota_inicio_estaca_m', valor)
            }
            step="0.1"
            ajuda="Default −1,00 m; origem para localizar as camadas."
          />
          <CampoNumero
            label="Pontos por elemento"
            value={formulario.pontos_por_elemento}
            onChange={(valor) => atualizarCampo('pontos_por_elemento', valor)}
            step="1"
            min="2"
            max="50"
            ajuda="Entre 2 e 50 pontos por trecho."
          />
        </div>
      </section>

      <section className="bg-slate-50 border border-slate-200 rounded p-3">
        <TituloSecao
          numero="2"
          titulo="Material"
          descricao="Propriedades lineares elásticas usadas pelo elemento de barra."
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <CampoNumero
            label="Módulo E (tf/m²)"
            value={formulario.material.modulo_elasticidade_tf_m2}
            onChange={(valor) =>
              atualizarCampoAninhado(
                'material',
                'modulo_elasticidade_tf_m2',
                valor
              )
            }
            step="1000"
            min="0"
          />
          <CampoNumero
            label="Coeficiente de Poisson ν"
            value={formulario.material.coeficiente_poisson}
            onChange={(valor) =>
              atualizarCampoAninhado('material', 'coeficiente_poisson', valor)
            }
            step="0.01"
            min="-0.99"
            max="0.49"
          />
          <CampoNumero
            label="Módulo G (tf/m²)"
            value={formulario.material.modulo_cisalhamento_tf_m2}
            onChange={(valor) =>
              atualizarCampoAninhado(
                'material',
                'modulo_cisalhamento_tf_m2',
                valor
              )
            }
            step="1000"
            min="0"
            placeholder="Calculado por E/[2(1+ν)]"
          />
        </div>
      </section>

      <section className="bg-slate-50 border border-slate-200 rounded p-3">
        <TituloSecao
          numero="3"
          titulo="Seção da estaca"
          descricao="Use o diâmetro para uma seção circular maciça ou informe as propriedades diretamente."
        />

        <div className="inline-flex rounded border border-slate-300 bg-white p-0.5 mb-3">
          <button
            type="button"
            onClick={() => atualizarCampo('tipo_secao', 'circular')}
            className={`px-3 py-1 text-xs rounded transition-colors ${
              formulario.tipo_secao === 'circular'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Circular maciça
          </button>
          <button
            type="button"
            onClick={() => atualizarCampo('tipo_secao', 'propriedades')}
            className={`px-3 py-1 text-xs rounded transition-colors ${
              formulario.tipo_secao === 'propriedades'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Propriedades gerais
          </button>
        </div>

        {formulario.tipo_secao === 'circular' ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <CampoNumero
              label="Diâmetro (m)"
              value={formulario.secao.diametro_m}
              onChange={(valor) =>
                atualizarCampoAninhado('secao', 'diametro_m', valor)
              }
              step="0.01"
              min="0"
            />
            <div className="sm:col-span-2 rounded border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-900">
              A API calculará automaticamente A, Iy, Iz e J para a seção
              circular maciça.
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
            <CampoNumero
              label="Área A (m²)"
              value={formulario.secao.area_m2}
              onChange={(valor) =>
                atualizarCampoAninhado('secao', 'area_m2', valor)
              }
              min="0"
            />
            <CampoNumero
              label="Inércia Iy (m⁴)"
              value={formulario.secao.inercia_y_m4}
              onChange={(valor) =>
                atualizarCampoAninhado('secao', 'inercia_y_m4', valor)
              }
              min="0"
            />
            <CampoNumero
              label="Inércia Iz (m⁴)"
              value={formulario.secao.inercia_z_m4}
              onChange={(valor) =>
                atualizarCampoAninhado('secao', 'inercia_z_m4', valor)
              }
              min="0"
            />
            <CampoNumero
              label="Torção J (m⁴)"
              value={formulario.secao.constante_torcao_m4}
              onChange={(valor) =>
                atualizarCampoAninhado('secao', 'constante_torcao_m4', valor)
              }
              min="0"
            />
            <CampoNumero
              label="Largura de interação B (m)"
              value={formulario.secao.largura_interacao_m}
              onChange={(valor) =>
                atualizarCampoAninhado(
                  'secao',
                  'largura_interacao_m',
                  valor
                )
              }
              min="0"
              ajuda="Largura projetada na direção da ação horizontal."
            />
          </div>
        )}
      </section>

      <section className="bg-slate-50 border border-slate-200 rounded p-3">
        <TituloSecao
          numero="4"
          titulo="Ações no topo"
          descricao="Convenções globais da API: H em +X, M em +Z e N positivo de compressão em -Y."
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <CampoNumero
            label="Horizontal Hx (tf)"
            value={formulario.cargas_topo.horizontal_x_tf}
            onChange={(valor) =>
              atualizarCampoAninhado(
                'cargas_topo',
                'horizontal_x_tf',
                valor
              )
            }
          />
          <CampoNumero
            label="Momento Mz (tf·m)"
            value={formulario.cargas_topo.momento_z_tf_m}
            onChange={(valor) =>
              atualizarCampoAninhado('cargas_topo', 'momento_z_tf_m', valor)
            }
          />
          <CampoNumero
            label="Axial de compressão N (tf)"
            value={formulario.cargas_topo.axial_compressao_tf}
            onChange={(valor) =>
              atualizarCampoAninhado(
                'cargas_topo',
                'axial_compressao_tf',
                valor
              )
            }
          />
        </div>
      </section>
    </div>
  );
}
