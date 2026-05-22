export function transformStructural(data: any) {
  return Object.entries(data.structural).map(([year, values]: any) => ({
    year: Number(year),
    structural_index: values.structural_index,
  }));
}

export function transformCycle(data: any) {
  return Object.entries(data.cycle).map(([year, values]: any) => ({
    year: Number(year),
    debt_cycle_score: values.debt_cycle_score,
  }));
}

export function transformMatrix(data: any) {
  return Object.entries(data.matrix).map(([year, values]: any) => ({
    year: Number(year),
    struct_z: values.struct_z,
    cycle_z: values.cycle_z,
  }));
}

// Convierte objeto indexado por año → array ordenado
function indexToArray(obj: any) {
  return Object.entries(obj || {})
    .map(([year, values]: any) => ({
      year: Number(year),
      ...values,
    }))
    .sort((a, b) => a.year - b.year);
}

// Normaliza NaN / undefined → null (por seguridad)
function sanitizeArray(arr: any[]) {
  return arr.map((row) => {
    const clean: any = {};
    Object.keys(row).forEach((key) => {
      const value = row[key];
      clean[key] =
        value === undefined || Number.isNaN(value) ? null : value;
    });
    return clean;
  });
}

export function transformAll(raw: any) {
  // 1️⃣ Structural normalized indicators
  const structuralNormalized = sanitizeArray(
    indexToArray(raw.main_df)
  );

  // 2️⃣ Structural index
  const structuralIndex = sanitizeArray(
    indexToArray(raw.structural)
  );

  // 3️⃣ Contributions
  const contributions = sanitizeArray(
    indexToArray(raw.contributions)
  );

  // 4️⃣ Debt cycle
  const debtCycle = sanitizeArray(
    indexToArray(raw.cycle)
  );

  // 5️⃣ Matrix (struct_z vs cycle_z)
  const matrix = sanitizeArray(
    indexToArray(raw.matrix)
  );

  return {
    structuralNormalized,
    structuralIndex,
    contributions,
    debtCycle,
    matrix,
  };
}

