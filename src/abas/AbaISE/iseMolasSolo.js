import { dadosNosComMola } from './iseUtils';

const TF_M2_POR_MPA = 1000 / 9.80665;
const TOLERANCIA_COTA = 1e-7;
const MAX_INTERVALO_INTERPOLACAO_M = 2.01;

export const CRITERIOS_MOLAS = [
  { id: 'media', rotulo: 'Média de todas as sondagens' },
  { id: 'minimo', rotulo: 'Mínimo por cota (menor rigidez)' },
  { id: 'mais_proxima', rotulo: 'Sondagem mais próxima da estaca' },
];

export const METODOS_MOLAS = [
  {
    id: 'vesic_teixeira_godoy',
    rotulo: 'Teixeira–Godoy + Vesic',
  },
  {
    id: 'tietz_spt_m',
    rotulo: 'Conforme SPT/m — Waldemar Tietz (TQS)',
  },
];

export const RESUMOS_METODOLOGIAS_MOLAS = {
  vesic_teixeira_godoy: {
    moduloSolo: 'Es = α · K · NSPT (Teixeira e Godoy)',
    reacaoHorizontal:
      'kh = (0,65/B) · [Es·B⁴/(Ep·Ip)]^(1/12) · Es/(1−ν²) (Vesic)',
    molaNodal: 'Kx = kh · B · Δl tributário',
    unidadeFinal: 'tf/m',
  },
  tietz_spt_m: {
    moduloSolo: 'm definido pela faixa de NSPT e pelo grupo do solo',
    reacaoHorizontal: 'Cz = m · z (Waldemar Tietz)',
    molaNodal: 'Kx = m · z · B · Δl tributário',
    unidadeFinal: 'tf/m',
  },
};

// Mantido para compatibilidade com eventuais importações externas existentes.
export const RESUMO_METODOLOGIA_MOLAS =
  RESUMOS_METODOLOGIAS_MOLAS.vesic_teixeira_godoy;

function numero(valor) {
  const convertido = Number(valor);
  return Number.isFinite(convertido) ? convertido : null;
}

function normalizarTexto(valor) {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[-_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function familiaNormalizada(solo, familia) {
  const familiaTexto = normalizarTexto(familia);
  if (familiaTexto.includes('granular')) return 'granular';
  if (familiaTexto.includes('intermedi')) return 'intermediario';
  if (familiaTexto.includes('coesiv')) return 'coesivo';

  const soloTexto = normalizarTexto(solo);
  if (soloTexto.startsWith('areia')) return 'granular';
  if (soloTexto.startsWith('silte')) return 'intermediario';
  if (soloTexto.startsWith('argila')) return 'coesivo';
  return null;
}

export const FAIXAS_TIETZ_ARGILOSO = [
  {
    maximo: 0,
    m_tf_m4: 25,
    classificacao: 'Meio líquido',
    faixa: 'N = 0',
  },
  {
    maximo: 1,
    m_tf_m4: 75,
    classificacao: 'Muito mole',
    faixa: 'N < 2',
  },
  {
    maximo: 4,
    m_tf_m4: 150,
    classificacao: 'Mole',
    faixa: '2 ≤ N ≤ 4',
  },
  {
    maximo: 8,
    m_tf_m4: 300,
    classificacao: 'Média',
    faixa: '5 ≤ N ≤ 8',
  },
  {
    maximo: 15,
    m_tf_m4: 500,
    classificacao: 'Rija',
    faixa: '9 ≤ N ≤ 15',
  },
  {
    maximo: 30,
    m_tf_m4: 700,
    classificacao: 'Muito rija',
    faixa: '16 ≤ N ≤ 30',
  },
  {
    maximo: Infinity,
    m_tf_m4: 900,
    classificacao: 'Dura',
    faixa: 'N > 30',
  },
];

export const FAIXAS_TIETZ_ARENOSO = [
  {
    maximo: 4,
    m_tf_m4: 150,
    classificacao: 'Fofa',
    faixa: '0 ≤ N ≤ 4',
  },
  {
    maximo: 10,
    m_tf_m4: 300,
    classificacao: 'Pouco compacta',
    faixa: '5 ≤ N ≤ 10',
  },
  {
    maximo: 30,
    m_tf_m4: 500,
    classificacao: 'Medianamente compacta',
    faixa: '11 ≤ N ≤ 30',
  },
  {
    maximo: 50,
    m_tf_m4: 800,
    classificacao: 'Compacta',
    faixa: '31 ≤ N ≤ 50',
  },
  {
    maximo: Infinity,
    m_tf_m4: 1500,
    classificacao: 'Muito compacta',
    faixa: 'N > 50',
  },
];

export function coeficienteMTietz(solo, familia, nspt) {
  const n = numero(nspt);
  const familiaBase = familiaNormalizada(solo, familia);
  if (n === null || n < 0 || !familiaBase) return null;

  const grupo =
    familiaBase === 'coesivo' ? 'argiloso' : 'arenoso';
  const faixas =
    grupo === 'argiloso'
      ? FAIXAS_TIETZ_ARGILOSO
      : FAIXAS_TIETZ_ARENOSO;
  const faixa = faixas.find((item) => n <= item.maximo);

  return {
    m_tf_m4: faixa.m_tf_m4,
    grupo_solo_tietz: grupo,
    classificacao_tietz: faixa.classificacao,
    faixa_nspt_tietz: faixa.faixa,
  };
}

export function coeficientesTeixeiraGodoy(solo, familia) {
  const texto = normalizarTexto(solo);
  const familiaBase = familiaNormalizada(solo, familia);

  let alpha;
  let kMpa;

  if (texto.startsWith('areia')) {
    alpha = 3;
    if (texto.includes('pedreg')) kMpa = 1.1;
    else if (texto.includes('argil')) kMpa = 0.55;
    else if (texto.includes('silt')) kMpa = 0.7;
    else kMpa = 0.9;
  } else if (texto.startsWith('silte')) {
    alpha = 5;
    if (texto.includes('argil')) kMpa = 0.25;
    else if (texto.includes('aren')) kMpa = 0.45;
    else kMpa = 0.35;
  } else if (texto.startsWith('argila')) {
    alpha = 7;
    if (texto.includes('aren')) kMpa = 0.3;
    else kMpa = 0.2;
  } else if (familiaBase === 'granular') {
    alpha = 3;
    kMpa = 0.9;
  } else if (familiaBase === 'intermediario') {
    alpha = 5;
    kMpa = 0.35;
  } else if (familiaBase === 'coesivo') {
    alpha = 7;
    kMpa = 0.2;
  } else {
    return null;
  }

  const poisson =
    familiaBase === 'granular'
      ? 0.3
      : familiaBase === 'intermediario'
        ? 0.4
        : 0.45;

  return {
    alpha,
    k_mpa: kMpa,
    poisson,
    familia_normalizada: familiaBase,
  };
}

function prepararLeitura(leitura) {
  const nsptCalculo = numero(leitura?.nspt_calculo);
  const nsptReal = numero(leitura?.nspt_real);
  const nspt =
    nsptCalculo ?? (nsptReal === null ? null : Math.min(nsptReal, 50));
  const coeficientes = coeficientesTeixeiraGodoy(
    leitura?.solo,
    leitura?.familia
  );

  if (nspt === null || nspt < 0 || !coeficientes) return null;
  const tietz = coeficienteMTietz(
    leitura?.solo,
    leitura?.familia,
    nspt
  );

  return {
    profundidade_m: numero(leitura?.profundidade_m),
    nspt,
    nspt_real: nsptReal,
    solo: leitura?.solo || 'Solo não identificado',
    familia: leitura?.familia || null,
    impenetravel: Boolean(leitura?.impenetravel),
    alpha: coeficientes.alpha,
    k_mpa: coeficientes.k_mpa,
    poisson: coeficientes.poisson,
    es_mpa: coeficientes.alpha * coeficientes.k_mpa * nspt,
    ...tietz,
  };
}

function interpolarLeituras(inferior, superior, profundidadeAlvo) {
  const amostraInferior = prepararLeitura(inferior);
  const amostraSuperior = prepararLeitura(superior);
  if (!amostraInferior || !amostraSuperior) return null;

  const intervalo =
    amostraSuperior.profundidade_m - amostraInferior.profundidade_m;
  if (intervalo <= 0 || intervalo > MAX_INTERVALO_INTERPOLACAO_M) return null;

  const fracao =
    (profundidadeAlvo - amostraInferior.profundidade_m) / intervalo;
  const interpolar = (a, b) => a + (b - a) * fracao;

  return {
    profundidade_m: profundidadeAlvo,
    nspt: interpolar(amostraInferior.nspt, amostraSuperior.nspt),
    nspt_real: interpolar(
      amostraInferior.nspt_real ?? amostraInferior.nspt,
      amostraSuperior.nspt_real ?? amostraSuperior.nspt
    ),
    solo:
      amostraInferior.solo === amostraSuperior.solo
        ? amostraInferior.solo
        : `${amostraInferior.solo} / ${amostraSuperior.solo}`,
    familia:
      amostraInferior.familia === amostraSuperior.familia
        ? amostraInferior.familia
        : 'Transição',
    impenetravel:
      amostraInferior.impenetravel && amostraSuperior.impenetravel,
    alpha: null,
    k_mpa: null,
    poisson: interpolar(
      amostraInferior.poisson,
      amostraSuperior.poisson
    ),
    es_mpa: interpolar(amostraInferior.es_mpa, amostraSuperior.es_mpa),
    m_tf_m4: interpolar(
      amostraInferior.m_tf_m4,
      amostraSuperior.m_tf_m4
    ),
    grupo_solo_tietz:
      amostraInferior.grupo_solo_tietz ===
      amostraSuperior.grupo_solo_tietz
        ? amostraInferior.grupo_solo_tietz
        : 'transicao',
    classificacao_tietz: 'Transição interpolada',
    faixa_nspt_tietz: 'Leitura interpolada',
    interpolada_entre_m: [
      amostraInferior.profundidade_m,
      amostraSuperior.profundidade_m,
    ],
  };
}

function obterAmostraNaCota(sondagem, cotaNo_m) {
  const cotaTopo = numero(sondagem?.cotaTopo_m);
  if (cotaTopo === null) {
    return { erro: 'Sondagem sem cota de topo.' };
  }

  const profundidadeGeotecnica = cotaTopo - cotaNo_m;
  if (profundidadeGeotecnica <= 0) {
    return {
      erro: `A cota ${cotaNo_m.toFixed(2)} m está acima do terreno da sondagem.`,
    };
  }

  const profundidadeLeitura =
    Math.abs(profundidadeGeotecnica - Math.round(profundidadeGeotecnica)) <
    TOLERANCIA_COTA
      ? Math.round(profundidadeGeotecnica)
      : Math.ceil(profundidadeGeotecnica);

  const leituras = (sondagem?.leituras || [])
    .filter((leitura) => numero(leitura?.profundidade_m) !== null)
    .slice()
    .sort(
      (a, b) =>
        numero(a.profundidade_m) - numero(b.profundidade_m)
    );

  const exata = leituras.find(
    (leitura) =>
      Math.abs(numero(leitura.profundidade_m) - profundidadeLeitura) <
      TOLERANCIA_COTA
  );

  if (exata) {
    const amostra = prepararLeitura(exata);
    if (!amostra) {
      return {
        erro: `Leitura inválida na profundidade ${profundidadeLeitura} m.`,
      };
    }
    return {
      ...amostra,
      profundidade_geotecnica_m: profundidadeGeotecnica,
      profundidade_leitura_m: profundidadeLeitura,
      origem: 'medida',
    };
  }

  const inferior = [...leituras]
    .reverse()
    .find(
      (leitura) =>
        numero(leitura.profundidade_m) < profundidadeLeitura
    );
  const superior = leituras.find(
    (leitura) =>
      numero(leitura.profundidade_m) > profundidadeLeitura
  );
  const interpolada =
    inferior && superior
      ? interpolarLeituras(inferior, superior, profundidadeLeitura)
      : null;

  if (interpolada) {
    return {
      ...interpolada,
      profundidade_geotecnica_m: profundidadeGeotecnica,
      profundidade_leitura_m: profundidadeLeitura,
      origem: 'interpolada',
    };
  }

  return {
    erro:
      `Sem leitura válida para a profundidade ${profundidadeLeitura} m ` +
      `(cota ${cotaNo_m.toFixed(2)} m).`,
  };
}

function propriedadesEstaca(formulario, exigirFlexao = true) {
  const moduloEstaca = numero(
    formulario?.material?.modulo_elasticidade_tf_m2
  );
  if (
    exigirFlexao &&
    (moduloEstaca === null || moduloEstaca <= 0)
  ) {
    throw new Error('Informe o módulo de elasticidade da estaca.');
  }

  if (formulario?.tipo_secao === 'circular') {
    const diametro = numero(formulario?.secao?.diametro_m);
    if (diametro === null || diametro <= 0) {
      throw new Error('Informe o diâmetro da estaca.');
    }
    return {
      modulo_estaca_tf_m2: moduloEstaca,
      largura_interacao_m: diametro,
      inercia_flexao_m4: (Math.PI * diametro ** 4) / 64,
    };
  }

  const largura = numero(formulario?.secao?.largura_interacao_m);
  const inercia = numero(formulario?.secao?.inercia_z_m4);
  if (largura === null || largura <= 0) {
    throw new Error(
      'Informe a largura de interação B para calcular as molas.'
    );
  }
  if (exigirFlexao && (inercia === null || inercia <= 0)) {
    throw new Error('Informe a inércia Iz da estaca.');
  }

  return {
    modulo_estaca_tf_m2: moduloEstaca,
    largura_interacao_m: largura,
    inercia_flexao_m4: inercia,
  };
}

function rigidezVesic(amostra, estaca, deltaL) {
  const esTfM2 = amostra.es_mpa * TF_M2_POR_MPA;
  const b = estaca.largura_interacao_m;
  const epIp =
    estaca.modulo_estaca_tf_m2 * estaca.inercia_flexao_m4;
  const fatorRigidez = (esTfM2 * b ** 4) / epIp;
  const khTfM3 =
    (0.65 / b) *
    fatorRigidez ** (1 / 12) *
    (esTfM2 / (1 - amostra.poisson ** 2));

  return {
    es_tf_m2: esTfM2,
    rigidez_flexao_estaca_tf_m2: epIp,
    fator_rigidez_adimensional: fatorRigidez,
    kh_tf_m3: khTfM3,
    delta_l_m: deltaL,
    area_influencia_m2: b * deltaL,
    rigidez_tf_m: khTfM3 * b * deltaL,
  };
}

function rigidezTietz(
  amostra,
  estaca,
  profundidadeEstaca,
  deltaL
) {
  if (
    !Number.isFinite(amostra?.m_tf_m4) ||
    amostra.m_tf_m4 < 0
  ) {
    throw new Error(
      `Não foi possível definir m para o solo "${amostra?.solo || '?'}".`
    );
  }

  const z = profundidadeEstaca;
  const b = estaca.largura_interacao_m;
  const czTfM3 = amostra.m_tf_m4 * z;

  return {
    cz_tf_m3: czTfM3,
    delta_l_m: deltaL,
    area_influencia_m2: b * deltaL,
    profundidade_reacao_m: z,
    rigidez_tf_m: czTfM3 * b * deltaL,
  };
}

function distanciaEntrePontos(a, b) {
  const ax = numero(a?.x);
  const ay = numero(a?.y);
  const bx = numero(b?.x);
  const by = numero(b?.y);
  if ([ax, ay, bx, by].some((valor) => valor === null)) return null;
  return Math.hypot(ax - bx, ay - by);
}

function nomeSondagemMaisProxima(sondagens, estacaSelecionada) {
  if (!estacaSelecionada?.coordenadas) return null;

  let maisProxima = null;
  Object.entries(sondagens || {}).forEach(([nome, sondagem]) => {
    const distancia = distanciaEntrePontos(
      estacaSelecionada.coordenadas,
      sondagem?.coordenadas
    );
    if (
      distancia !== null &&
      (!maisProxima || distancia < maisProxima.distancia_m)
    ) {
      maisProxima = { nome, distancia_m: distancia };
    }
  });

  return maisProxima;
}

function valorAdotado(linha, criterio, sondagemMaisProxima) {
  if (criterio === 'minimo') return linha.minimo_tf_m;

  if (criterio === 'mais_proxima') {
    return (
      linha.por_sondagem[sondagemMaisProxima?.nome]?.rigidez_tf_m ??
      linha.media_tf_m
    );
  }

  if (criterio?.startsWith('spt:')) {
    const nome = criterio.slice(4);
    return linha.por_sondagem[nome]?.rigidez_tf_m ?? linha.media_tf_m;
  }

  return linha.media_tf_m;
}

export function calcularMolasPelasSondagens({
  formulario,
  sondagens,
  estacaSelecionada,
}) {
  const nomesSondagens = Object.keys(sondagens || {}).sort((a, b) =>
    a.localeCompare(b, 'pt-BR', { numeric: true })
  );

  if (nomesSondagens.length === 0) {
    return {
      erro: 'Nenhuma sondagem foi encontrada na obra.',
      nomes_sondagens: [],
      linhas: [],
      molas_adotadas: [],
      avisos: [],
    };
  }

  try {
    const comprimento = numero(formulario?.comprimento_m);
    const cotaInicio = numero(formulario?.cota_inicio_estaca_m);
    if (comprimento === null || comprimento <= 0) {
      throw new Error('Informe o comprimento da estaca.');
    }
    if (cotaInicio === null) {
      throw new Error('Informe a cota de início da estaca.');
    }

    const metodo =
      formulario?.metodo_molas || 'vesic_teixeira_godoy';
    const metodoValido = METODOS_MOLAS.some(
      (opcao) => opcao.id === metodo
    );
    if (!metodoValido) {
      throw new Error('Método de cálculo das molas não reconhecido.');
    }

    const estaca = propriedadesEstaca(
      formulario,
      metodo === 'vesic_teixeira_godoy'
    );
    const criterio = formulario?.criterio_molas || 'media';
    const sondagemMaisProxima = nomeSondagemMaisProxima(
      sondagens,
      estacaSelecionada
    );
    const avisos = new Set();

    if (metodo === 'tietz_spt_m') {
      avisos.add(
        'O método SPT/m foi originalmente concebido para tubulões com ' +
          'diâmetro igual ou superior a 1 m.'
      );
      avisos.add(
        'A correlação NSPT–m e a aplicação a solos brasileiros devem ser ' +
          'validadas pelo responsável técnico.'
      );
      avisos.add(
        'Nesta implementação não são aplicadas reduções por efeito de grupo, ' +
          'largura efetiva ou continuidade do solo.'
      );
    }

    const linhas = dadosNosComMola(comprimento).map(
      ({ profundidade_m: profundidadeEstaca, comprimento_tributario_m: deltaL, ponta }) => {
        const cotaNo = cotaInicio - profundidadeEstaca;
        const porSondagem = {};

        nomesSondagens.forEach((nome) => {
          const amostra = obterAmostraNaCota(sondagens[nome], cotaNo);
          if (amostra.erro) {
            porSondagem[nome] = { erro: amostra.erro };
            avisos.add(`${nome}: ${amostra.erro}`);
            return;
          }

          const rigidez =
            metodo === 'tietz_spt_m'
              ? rigidezTietz(
                  amostra,
                  estaca,
                  profundidadeEstaca,
                  deltaL
                )
              : rigidezVesic(amostra, estaca, deltaL);
          porSondagem[nome] = {
            ...amostra,
            ...rigidez,
          };

          if (amostra.origem === 'interpolada') {
            avisos.add(
              `${nome}: leitura de ${amostra.profundidade_leitura_m} m ` +
                `interpolada entre ${amostra.interpolada_entre_m.join(' e ')} m.`
            );
          }
        });

        const validas = Object.values(porSondagem).filter(
          (resultado) =>
            Number.isFinite(resultado?.rigidez_tf_m)
        );
        if (validas.length === 0) {
          throw new Error(
            `Nenhuma sondagem cobre a cota ${cotaNo.toFixed(2)} m.`
          );
        }

        const rigidezes = validas.map(
          (resultado) => resultado.rigidez_tf_m
        );
        const media =
          rigidezes.reduce((soma, valor) => soma + valor, 0) /
          rigidezes.length;
        const linha = {
          profundidade_estaca_m: profundidadeEstaca,
          comprimento_tributario_m: deltaL,
          tipo_no: ponta ? 'ponta' : 'mola',
          cota_no_m: cotaNo,
          por_sondagem: porSondagem,
          sondagens_validas: validas.length,
          media_tf_m: media,
          minimo_tf_m: Math.min(...rigidezes),
          maximo_tf_m: Math.max(...rigidezes),
        };

        return {
          ...linha,
          adotada_tf_m: valorAdotado(
            linha,
            criterio,
            sondagemMaisProxima
          ),
        };
      }
    );

    return {
      erro: null,
      nomes_sondagens: nomesSondagens,
      linhas,
      molas_adotadas: linhas.map((linha) => ({
        profundidade_m: linha.profundidade_estaca_m,
        comprimento_tributario_m: linha.comprimento_tributario_m,
        ponta: linha.tipo_no === 'ponta',
        rigidez_tf_m: String(Number(linha.adotada_tf_m.toFixed(3))),
      })),
      sondagem_mais_proxima: sondagemMaisProxima,
      propriedades_estaca: estaca,
      metodo,
      criterio,
      avisos: [...avisos],
    };
  } catch (erro) {
    return {
      erro: erro.message,
      nomes_sondagens: nomesSondagens,
      linhas: [],
      molas_adotadas: [],
      avisos: [],
    };
  }
}
