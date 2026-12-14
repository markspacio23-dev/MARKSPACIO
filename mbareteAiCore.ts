export type MbareteDomain = 'tienda' | 'crm';
export type MbareteStatus = 'MATCH' | 'EMPATE' | 'FALLBACK';

export interface MbareteRule {
  id: string;
  dominio: MbareteDomain;
  tokens: string[];
  etiqueta: string;
  respuesta: string;
  origen: 'base' | 'feedback';
}

export interface MbareteQueryResult {
  status: MbareteStatus;
  dominio: MbareteDomain;
  tokens: string[];
  etiqueta: string | null;
  respuesta: string;
  candidatos: string[];
  score: number;
}

const STOPWORDS = new Set([
  'a', 'al', 'algo', 'ante', 'como', 'con', 'cual', 'cuando', 'de', 'del',
  'desde', 'el', 'ella', 'en', 'entre', 'es', 'esa', 'ese', 'eso', 'esta',
  'este', 'esto', 'hay', 'hola', 'la', 'las', 'le', 'les', 'lo', 'los',
  'me', 'mi', 'mis', 'muy', 'no', 'o', 'para', 'por', 'que', 'quiero',
  'se', 'si', 'sin', 'sobre', 'su', 'sus', 'te', 'tengo', 'tu', 'un', 'una',
  'unas', 'uno', 'unos', 'y', 'ya',
]);

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenize(input: string): string[] {
  const normalized = normalizeText(input);
  if (!normalized) return [];
  const unique = new Set<string>();
  for (const part of normalized.split(' ')) {
    if (part.length > 1 && !STOPWORDS.has(part)) {
      unique.add(part);
    }
  }
  return Array.from(unique).sort();
}

const BASE_RULES: MbareteRule[] = [
  // Tienda pública
  {
    id: 't-lila',
    dominio: 'tienda',
    tokens: ['lila'],
    etiqueta: 'Lila',
    respuesta: 'Tenemos el Conjunto Aura Lila (Gs. 185.000) y la Calza Ribbed Lavanda (Gs. 125.000).',
    origen: 'base',
  },
  {
    id: 't-rosa',
    dominio: 'tienda',
    tokens: ['rosa'],
    etiqueta: 'Rosa',
    respuesta: 'Nuestro Conjunto Luna Rosa está disponible a Gs. 185.000 en talles XS al L.',
    origen: 'base',
  },
  {
    id: 't-conjunto-celeste',
    dominio: 'tienda',
    tokens: ['celeste', 'conjunto'],
    etiqueta: 'Conjunto Celeste',
    respuesta: 'Los conjuntos salen Gs. 185.000; actualmente tenemos en stock Lila y Rosa.',
    origen: 'base',
  },
  {
    id: 't-talle-top',
    dominio: 'tienda',
    tokens: ['talle'],
    etiqueta: 'Talles Tops',
    respuesta: 'Tops disponibles en talles XS, S, M y L (Gs. 95.000).',
    origen: 'base',
  },
  {
    id: 't-talle-calza',
    dominio: 'tienda',
    tokens: ['talle'],
    etiqueta: 'Talles Calzas',
    respuesta: 'Calzas disponibles en talles XS, S, M, L y XL (Gs. 125.000).',
    origen: 'base',
  },
  {
    id: 't-envio',
    dominio: 'tienda',
    tokens: ['envio'],
    etiqueta: 'Envíos',
    respuesta: 'Hacemos envíos a todo Paraguay: en el día en Asunción/Gran Asunción y encomienda al interior.',
    origen: 'base',
  },
  {
    id: 't-precio',
    dominio: 'tienda',
    tokens: ['precio'],
    etiqueta: 'Lista de Precios',
    respuesta: 'Conjuntos Gs. 185.000 · Calzas Gs. 125.000 · Tops Gs. 95.000.',
    origen: 'base',
  },

  // CRM interno (dominio separado)
  {
    id: 'c-descuento',
    dominio: 'crm',
    tokens: ['descuento'],
    etiqueta: 'Política de Descuento',
    respuesta: 'Sugerencia CRM: ofrecé 10% off llevando conjunto + top, o envío sin costo en Asunción.',
    origen: 'base',
  },
  {
    id: 'c-recuperar',
    dominio: 'crm',
    tokens: ['recuperar'],
    etiqueta: 'Recuperar Clienta',
    respuesta: 'Sugerencia CRM: recordale con calidez el stock limitado y preguntale si prefiere contra entrega.',
    origen: 'base',
  },
  {
    id: 'c-cierre',
    dominio: 'crm',
    tokens: ['cierre'],
    etiqueta: 'Cierre de Venta',
    respuesta: 'Sugerencia CRM: confirmá talle, ciudad y método de pago (contra entrega, transferencia o Giros Tigo).',
    origen: 'base',
  },
];

export class MbareteAI {
  private rules: MbareteRule[];

  constructor() {
    this.rules = BASE_RULES.map((r) => ({ ...r, tokens: [...r.tokens].sort() }));
  }

  public query(mensaje: string, dominio: MbareteDomain): MbareteQueryResult {
    const queryTokens = tokenize(mensaje);
    if (queryTokens.length === 0) {
      return {
        status: 'FALLBACK',
        dominio,
        tokens: [],
        etiqueta: null,
        respuesta: 'FALLBACK',
        candidatos: [],
        score: 0,
      };
    }

    const querySet = new Set(queryTokens);
    const domainRules = this.rules.filter((r) => r.dominio === dominio);

    let bestScore = 0;
    let bestRules: MbareteRule[] = [];

    for (const rule of domainRules) {
      let overlap = 0;
      for (const tok of rule.tokens) {
        if (querySet.has(tok)) overlap += 1;
      }
      if (overlap === 0) continue;

      if (overlap > bestScore) {
        bestScore = overlap;
        bestRules = [rule];
      } else if (overlap === bestScore) {
        bestRules.push(rule);
      }
    }

    if (bestRules.length === 0) {
      return {
        status: 'FALLBACK',
        dominio,
        tokens: queryTokens,
        etiqueta: null,
        respuesta: 'FALLBACK',
        candidatos: [],
        score: 0,
      };
    }

    // Eliminar duplicados por etiqueta para evaluar empate real
    const uniqueLabels = Array.from(new Set(bestRules.map((r) => r.etiqueta))).sort();

    if (uniqueLabels.length > 1) {
      return {
        status: 'EMPATE',
        dominio,
        tokens: queryTokens,
        etiqueta: null,
        respuesta: 'EMPATE',
        candidatos: uniqueLabels,
        score: bestScore,
      };
    }

    const chosen = bestRules.sort((a, b) => a.id.localeCompare(b.id))[0];
    return {
      status: 'MATCH',
      dominio,
      tokens: queryTokens,
      etiqueta: chosen.etiqueta,
      respuesta: chosen.respuesta,
      candidatos: [chosen.etiqueta],
      score: bestScore,
    };
  }

  public learn(
    frase: string,
    etiqueta: string,
    dominio: MbareteDomain,
    respuesta?: string
  ): { ok: true; rule: MbareteRule } | { ok: false; status: number; error: string } {
    const tokens = tokenize(frase);
    const cleanLabel = etiqueta.trim();

    if (tokens.length === 0 || !cleanLabel) {
      return {
        ok: false,
        status: 400,
        error: 'La frase (sin stopwords) y la etiqueta son obligatorias.',
      };
    }

    const sig = tokens.join('|');
    const duplicate = this.rules.some(
      (r) =>
        r.dominio === dominio &&
        r.etiqueta.toLowerCase() === cleanLabel.toLowerCase() &&
        r.tokens.join('|') === sig
    );

    if (duplicate) {
      return {
        ok: false,
        status: 409,
        error: 'Feedback duplicado rechazado: esa asociación ya existe en este dominio.',
      };
    }

    const rule: MbareteRule = {
      id: `fb-${dominio}-${Date.now()}`,
      dominio,
      tokens,
      etiqueta: cleanLabel,
      respuesta: (respuesta?.trim()) || `Asociación aprendida (${dominio}): ${cleanLabel}.`,
      origen: 'feedback',
    };

    this.rules.push(rule);
    return { ok: true, rule };
  }

  public getRules(): MbareteRule[] {
    return this.rules;
  }
}

export const mbarete = new MbareteAI();
