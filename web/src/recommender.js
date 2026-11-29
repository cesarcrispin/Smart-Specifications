export const FIXED_USD_TO_COP = 3630.89;

export const CRITERIA_KEYS = ["procesador", "ram", "bateria", "camaras", "pantalla"];

export const BASE_WEIGHTS = {
  procesador: 0.20,
  ram: 0.20,
  bateria: 0.20,
  camaras: 0.20,
  pantalla: 0.20,
};

export const ACTIVITY_PROFILES = {
  gaming: {
    label: "Jugar (Gaming)",
    description: "Prioriza procesador de alto rendimiento, mayor memoria RAM y buena batería.",
    weights: { procesador: 0.45, ram: 0.35, bateria: 0.15, pantalla: 0.05, camaras: 0.0 },
  },
  photography: {
    label: "Fotografía y video",
    description: "Prioriza resolución de cámaras y calidad/tamaño de pantalla para editar y visualizar.",
    weights: { camaras: 0.50, pantalla: 0.25, procesador: 0.15, ram: 0.10, bateria: 0.0 },
  },
  streaming: {
    label: "Reproducir videos y series",
    description: "Prioriza pantalla amplia y batería de larga duración para maratones multimedia.",
    weights: { pantalla: 0.45, bateria: 0.40, ram: 0.10, procesador: 0.05, camaras: 0.0 },
  },
  work: {
    label: "Trabajo y multitarea",
    description: "Prioriza fluidez con alta memoria RAM, buen procesador y autonomía.",
    weights: { ram: 0.40, procesador: 0.35, bateria: 0.15, pantalla: 0.10, camaras: 0.0 },
  },
  daily: {
    label: "Uso diario y batería",
    description: "Equilibrio general enfocado en máxima autonomía de batería y fluidez cotidiana.",
    weights: { bateria: 0.50, ram: 0.20, procesador: 0.15, pantalla: 0.15, camaras: 0.0 },
  },
};

export function toCop(priceUsd, rate = FIXED_USD_TO_COP) {
  return Math.round(Number(priceUsd) * Number(rate));
}

// Estima un puntaje técnico (1 a 10) a partir del nombre del procesador del dataset
export function scoreProcessor(processorName = "") {
  const p = String(processorName).toLowerCase();

  // Gama insignia / flagship
  if (
    /snapdragon 8|8 gen|8 elite|8s gen|dimensity 9\d{3}|apple a1[6-9]|a15 bionic|exynos 24\d{2}|exynos 22\d{2}|tensor g[34]/i.test(p)
  ) {
    return 10;
  }
  // Gama media-alta
  if (
    /snapdragon 7|7\+? gen|7s gen|dimensity 8\d{3}|a14|a13|exynos 14\d{2}|exynos 13\d{2}|tensor g[12]|kirin 9/i.test(p)
  ) {
    return 7.8;
  }
  // Gama media
  if (
    /snapdragon 6|6 gen|695|685|680|dimensity 7\d{3}|dimensity 6\d{3}|helio g9\d|exynos 12\d{2}|unisoc t8\d{2}/i.test(p)
  ) {
    return 5.8;
  }
  // Gama media-baja / entrada
  if (/helio g[78]\d|helio p|snapdragon 4|unisoc t[67]\d{2}|exynos 850/i.test(p)) {
    return 3.8;
  }
  return 4.5;
}

export function validateBudget(budgetCop) {
  if (budgetCop === null || budgetCop === undefined || budgetCop === "") {
    return { valid: false, error: "Ingresa un presupuesto mayor que 0 COP." };
  }
  const value = Number(budgetCop);
  if (!Number.isFinite(value) || value <= 0) {
    return {
      valid: false,
      error: "El presupuesto debe ser un número válido mayor que 0 COP.",
    };
  }
  return { valid: true, value };
}

export function computeWeights({
  activity = "",
  selectedPriorities = [],
  baseWeights = BASE_WEIGHTS,
} = {}) {
  // Si el usuario eligió una actividad predefinida, usar su perfil de pesos
  if (activity && ACTIVITY_PROFILES[activity]) {
    return { ...ACTIVITY_PROFILES[activity].weights };
  }

  // Si no hay actividad, usar prioridades técnicas manuales
  const validPriorities = selectedPriorities.filter((p) =>
    CRITERIA_KEYS.includes(p)
  );

  const priorityWeight = validPriorities.length > 0 ? 5.0 : 0;
  const raw = {};
  let sum = 0;

  for (const key of CRITERIA_KEYS) {
    const base = baseWeights[key] ?? 0.2;
    const weight = validPriorities.includes(key) ? priorityWeight : base;
    raw[key] = weight;
    sum += weight;
  }

  const normalized = {};
  for (const key of CRITERIA_KEYS) {
    normalized[key] = Number((raw[key] / sum).toFixed(4));
  }
  return normalized;
}

function normalizeCandidates(candidates) {
  const bounds = {};
  for (const key of CRITERIA_KEYS) {
    const values = candidates.map((m) => Number(m[key]) || 0);
    bounds[key] = {
      min: Math.min(...values),
      max: Math.max(...values),
    };
  }

  return candidates.map((item) => {
    const norm = {};
    for (const key of CRITERIA_KEYS) {
      const { min, max } = bounds[key];
      const val = Number(item[key]) || 0;
      norm[key] = max === min ? 1 : (val - min) / (max - min);
    }
    return { item, norm };
  });
}

export function recommendPhones({
  phones,
  budgetCop,
  activity = "",
  priorities = [],
  sortBy = "score",
  limit = 15,
  rate = FIXED_USD_TO_COP,
}) {
  const budgetCheck = validateBudget(budgetCop);
  if (!budgetCheck.valid) {
    return { ok: false, error: budgetCheck.error, results: [] };
  }

  const maxBudget = budgetCheck.value;
  const enriched = phones.map((p) => ({
    ...p,
    procesador_raw: p.procesador,
    procesador: scoreProcessor(p.procesador),
    precio_cop:
      typeof p.precio_cop === "number"
        ? Math.round(p.precio_cop)
        : toCop(p.precio_usd, rate),
  }));

  const candidates = enriched.filter((p) => p.precio_cop <= maxBudget);

  if (candidates.length === 0) {
    return {
      ok: true,
      empty: true,
      message: `No se encontraron modelos con precio igual o inferior a $${maxBudget.toLocaleString("es-CO")} COP.`,
      results: [],
    };
  }

  const weights = computeWeights({ activity, selectedPriorities: priorities });
  const normalizedList = normalizeCandidates(candidates);

  const scored = normalizedList.map(({ item, norm }) => {
    let score = 0;
    const contributions = {};
    for (const key of CRITERIA_KEYS) {
      const c = weights[key] * norm[key];
      contributions[key] = Number(c.toFixed(4));
      score += c;
    }
    return {
      ...item,
      procesador: item.procesador_raw,
      procesador_nivel: item.procesador,
      puntaje: Number(score.toFixed(4)),
      norm,
      contributions,
    };
  });

  if (sortBy === "price_asc") {
    scored.sort((a, b) => a.precio_cop - b.precio_cop || b.puntaje - a.puntaje);
  } else if (sortBy === "price_desc") {
    scored.sort((a, b) => b.precio_cop - a.precio_cop || b.puntaje - a.puntaje);
  } else {
    scored.sort((a, b) => b.puntaje - a.puntaje || a.precio_cop - b.precio_cop);
  }

  return {
    ok: true,
    empty: false,
    activity,
    weights,
    totalCandidates: candidates.length,
    results: scored.slice(0, limit),
  };
}