export const inputCls =
  'px-2 py-1.5 text-sm border border-slate-300 rounded bg-white ' +
  'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500';

export function profundidadesInternas(comprimento) {
  const valor = Number(comprimento);
  if (!Number.isFinite(valor) || valor <= 0) return [];

  const profundidades = [];
  for (let profundidade = 1; profundidade < valor; profundidade += 1) {
    profundidades.push(profundidade);
  }
  return profundidades;
}

/**
 * Nós que recebem mola horizontal. O topo não recebe mola; os nós internos e
 * a ponta recebem. O comprimento tributário é centrado nos nós internos e
 * corresponde a meio trecho na extremidade inferior.
 */
export function dadosNosComMola(comprimento) {
  const valor = Number(comprimento);
  if (!Number.isFinite(valor) || valor <= 0) return [];

  const profundidades = [0, ...profundidadesInternas(valor), valor];
  return profundidades.slice(1).map((profundidade, indiceMola) => {
    const indiceNo = indiceMola + 1;
    const ponta = indiceNo === profundidades.length - 1;
    const comprimentoTributario = ponta
      ? (profundidades[indiceNo] - profundidades[indiceNo - 1]) / 2
      : (profundidades[indiceNo + 1] - profundidades[indiceNo - 1]) / 2;

    return {
      profundidade_m: profundidade,
      comprimento_tributario_m: comprimentoTributario,
      ponta,
    };
  });
}

export function ajustarMolasAoComprimento(
  comprimento,
  molasAnteriores = [],
  rigidezPadrao = 1000
) {
  const anterioresPorProfundidade = new Map(
    molasAnteriores.map((mola) => [mola.profundidade_m, mola.rigidez_tf_m])
  );

  return dadosNosComMola(comprimento).map((dadosNo) => ({
    ...dadosNo,
    rigidez_tf_m:
      anterioresPorProfundidade.get(dadosNo.profundidade_m) ??
      String(rigidezPadrao),
  }));
}

export function criarFormularioExemplo() {
  return {
    identificacao: 'Estaca E1',
    comprimento_m: '6',
    cota_inicio_estaca_m: '-1',
    pontos_por_elemento: '8',
    rigidez_padrao_tf_m: '1000',
    molas_automaticas: true,
    metodo_molas: 'vesic_teixeira_godoy',
    criterio_molas: 'media',
    material: {
      modulo_elasticidade_tf_m2: '3000000',
      coeficiente_poisson: '0.20',
      modulo_cisalhamento_tf_m2: '',
    },
    tipo_secao: 'circular',
    secao: {
      diametro_m: '0.40',
      area_m2: '',
      inercia_y_m4: '',
      inercia_z_m4: '',
      constante_torcao_m4: '',
      largura_interacao_m: '',
    },
    cargas_topo: {
      horizontal_x_tf: '10',
      momento_z_tf_m: '5',
      axial_compressao_tf: '100',
    },
    molas: [500, 750, 1000, 1250, 1500, 1750].map((rigidez, indice) => ({
      profundidade_m: indice + 1,
      comprimento_tributario_m: indice === 5 ? 0.5 : 1,
      ponta: indice === 5,
      rigidez_tf_m: String(rigidez),
    })),
  };
}

function numeroObrigatorio(valor, nome, { maiorQueZero = false, minimo } = {}) {
  if (valor === '' || valor === null || valor === undefined) {
    throw new Error(`${nome} deve ser informado.`);
  }

  const numero = Number(valor);
  if (!Number.isFinite(numero)) {
    throw new Error(`${nome} deve ser numérico.`);
  }
  if (maiorQueZero && numero <= 0) {
    throw new Error(`${nome} deve ser maior que zero.`);
  }
  if (minimo !== undefined && numero < minimo) {
    throw new Error(`${nome} deve ser maior ou igual a ${minimo}.`);
  }
  return numero;
}

function numeroOpcional(valor, nome) {
  if (valor === '' || valor === null || valor === undefined) return undefined;
  const numero = Number(valor);
  if (!Number.isFinite(numero)) {
    throw new Error(`${nome} deve ser numérico.`);
  }
  return numero;
}

export function montarPayloadISE(formulario) {
  const comprimento = numeroObrigatorio(
    formulario.comprimento_m,
    'Comprimento da estaca',
    { maiorQueZero: true }
  );

  const nosComMola = dadosNosComMola(comprimento);
  if (formulario.molas.length !== nosComMola.length) {
    throw new Error(
      `São esperadas ${nosComMola.length} molas (nós internos e ponta) para ` +
        `uma estaca de ${comprimento} m.`
    );
  }

  const molas = formulario.molas.map((mola, indice) =>
    numeroObrigatorio(
      mola.rigidez_tf_m,
      `Rigidez da mola na profundidade ${mola.profundidade_m} m`,
      { minimo: 0 }
    )
  );

  if (!molas.some((rigidez) => rigidez > 0)) {
    throw new Error(
      'Ao menos uma mola horizontal deve ter rigidez maior que zero.'
    );
  }

  const moduloCisalhamento = numeroOpcional(
    formulario.material.modulo_cisalhamento_tf_m2,
    'Módulo de cisalhamento'
  );

  const payload = {
    comprimento_m: comprimento,
    molas_horizontais_tf_m: molas.slice(0, -1),
    mola_horizontal_ponta_tf_m: molas[molas.length - 1],
    material: {
      modulo_elasticidade_tf_m2: numeroObrigatorio(
        formulario.material.modulo_elasticidade_tf_m2,
        'Módulo de elasticidade',
        { maiorQueZero: true }
      ),
      coeficiente_poisson: numeroObrigatorio(
        formulario.material.coeficiente_poisson,
        'Coeficiente de Poisson'
      ),
    },
    secao: {},
    cargas_topo: {
      horizontal_x_tf: numeroObrigatorio(
        formulario.cargas_topo.horizontal_x_tf,
        'Carga horizontal'
      ),
      momento_z_tf_m: numeroObrigatorio(
        formulario.cargas_topo.momento_z_tf_m,
        'Momento no topo'
      ),
      axial_compressao_tf: numeroObrigatorio(
        formulario.cargas_topo.axial_compressao_tf,
        'Carga axial'
      ),
    },
    pontos_por_elemento: numeroObrigatorio(
      formulario.pontos_por_elemento,
      'Pontos por elemento',
      { maiorQueZero: true }
    ),
  };

  if (moduloCisalhamento !== undefined) {
    if (moduloCisalhamento <= 0) {
      throw new Error('Módulo de cisalhamento deve ser maior que zero.');
    }
    payload.material.modulo_cisalhamento_tf_m2 = moduloCisalhamento;
  }

  const nu = payload.material.coeficiente_poisson;
  if (nu <= -1 || nu >= 0.5) {
    throw new Error(
      'O coeficiente de Poisson deve estar entre -1 e 0,5.'
    );
  }

  if (
    !Number.isInteger(payload.pontos_por_elemento) ||
    payload.pontos_por_elemento < 2 ||
    payload.pontos_por_elemento > 50
  ) {
    throw new Error('Pontos por elemento deve ser um inteiro entre 2 e 50.');
  }

  if (formulario.tipo_secao === 'circular') {
    payload.secao.diametro_m = numeroObrigatorio(
      formulario.secao.diametro_m,
      'Diâmetro da estaca',
      { maiorQueZero: true }
    );
  } else {
    payload.secao = {
      area_m2: numeroObrigatorio(formulario.secao.area_m2, 'Área da seção', {
        maiorQueZero: true,
      }),
      inercia_y_m4: numeroObrigatorio(
        formulario.secao.inercia_y_m4,
        'Inércia Iy',
        { maiorQueZero: true }
      ),
      inercia_z_m4: numeroObrigatorio(
        formulario.secao.inercia_z_m4,
        'Inércia Iz',
        { maiorQueZero: true }
      ),
      constante_torcao_m4: numeroObrigatorio(
        formulario.secao.constante_torcao_m4,
        'Constante de torção J',
        { maiorQueZero: true }
      ),
    };
  }

  return payload;
}

export function formatarNumero(valor, casas = 3) {
  if (valor === null || valor === undefined || valor === '') return '—';
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return '—';

  const absoluto = Math.abs(numero);
  if (absoluto !== 0 && (absoluto >= 1e5 || absoluto < 1e-3)) {
    return numero.toExponential(3).replace('.', ',');
  }

  return numero.toLocaleString('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: casas,
  });
}

export function emMilimetros(valorEmMetros) {
  if (
    valorEmMetros === null ||
    valorEmMetros === undefined ||
    valorEmMetros === ''
  ) {
    return null;
  }
  const numero = Number(valorEmMetros);
  return Number.isFinite(numero) ? numero * 1000 : null;
}

function respostaDoTopo(resultado, nomeDoCaso) {
  const resumo = resultado?.resumo || {};
  const deslocamento = Number(resumo.deslocamento_topo_x_m);
  const rotacao = Number(resumo.rotacao_topo_z_rad);

  if (!Number.isFinite(deslocamento) || !Number.isFinite(rotacao)) {
    throw new Error(
      `A API não devolveu deslocamento e rotação válidos para ${nomeDoCaso}.`
    );
  }

  return { deslocamento, rotacao };
}

/**
 * Obtém molas globais desacopladas da cabeça livre por dois casos unitários:
 *   1) Hx = 1 tf e Mz = 0;
 *   2) Hx = 0 e Mz = 1 tf·m.
 *
 * A matriz completa também é calculada para diagnóstico e uso futuro, embora
 * a interface exponha como resultado principal apenas KH e KR.
 */
export function calcularMolasGlobaisISE(casoHorizontal, casoMomento) {
  const horizontal = respostaDoTopo(
    casoHorizontal,
    'o caso de força horizontal unitária'
  );
  const momento = respostaDoTopo(
    casoMomento,
    'o caso de momento unitário'
  );
  const tolerancia = 1e-14;

  if (Math.abs(horizontal.deslocamento) <= tolerancia) {
    throw new Error(
      'O deslocamento do caso horizontal unitário é nulo ou muito pequeno.'
    );
  }
  if (Math.abs(momento.rotacao) <= tolerancia) {
    throw new Error(
      'A rotação do caso de momento unitário é nula ou muito pequena.'
    );
  }

  const f11 = horizontal.deslocamento;
  const f21 = horizontal.rotacao;
  const f12 = momento.deslocamento;
  const f22 = momento.rotacao;
  const determinante = f11 * f22 - f12 * f21;

  let matrizLateral = null;
  if (Number.isFinite(determinante) && Math.abs(determinante) > tolerancia) {
    matrizLateral = {
      k_xx_tf_m: f22 / determinante,
      k_x_rz_tf_rad: -f12 / determinante,
      k_rz_x_tf: -f21 / determinante,
      k_rz_rz_tf_m_rad: f11 / determinante,
    };
  }

  const escalaReciprocidade = Math.max(
    Math.abs(f12),
    Math.abs(f21),
    tolerancia
  );
  const erroRelativoReciprocidade =
    Math.abs(f12 - f21) / escalaReciprocidade;

  return {
    horizontal_tf_m: Math.abs(1 / f11),
    vertical_tf_m: null,
    rotacional_tf_m_rad: Math.abs(1 / f22),
    hipotese: 'molas desacopladas equivalentes da cabeça livre',
    caso_horizontal_unitario: {
      carga_horizontal_tf: 1,
      deslocamento_topo_x_m: f11,
      rotacao_topo_z_rad: f21,
    },
    caso_momento_unitario: {
      momento_topo_tf_m: 1,
      deslocamento_topo_x_m: f12,
      rotacao_topo_z_rad: f22,
    },
    flexibilidade_lateral: {
      f11_m_tf: f11,
      f12_1_tf: f12,
      f21_rad_tf: f21,
      f22_rad_tf_m: f22,
    },
    matriz_lateral: matrizLateral,
    verificacao_reciprocidade: {
      erro_relativo: erroRelativoReciprocidade,
      ok: erroRelativoReciprocidade <= 0.02,
    },
  };
}
