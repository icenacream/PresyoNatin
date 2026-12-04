export function validateCatalogRecord(kind, fields) {
  const errors = {};
  const required = kind === 'products' ? ['name', 'category', 'variety', 'packageQuantity', 'packageUnit'] : ['name', 'region', 'province', 'cityMunicipality'];
  for (const key of required) if (!String(fields[key] ?? '').trim()) errors[key] = 'This field is required.';
  for (const key of ['name', 'variety', 'brand', 'region', 'province', 'cityMunicipality']) if (String(fields[key] || '').length > 100) errors[key] = 'Use at most 100 characters.';
  if (kind === 'products') {
    if (!Number.isFinite(Number(fields.packageQuantity)) || Number(fields.packageQuantity) <= 0 || Number(fields.packageQuantity) > 100000) errors.packageQuantity = 'Use a quantity greater than zero and no more than 100,000.';
    if (!['g', 'kg', 'ml', 'l', 'L', 'pcs'].includes(fields.packageUnit)) errors.packageUnit = 'Choose a supported package unit.';
    if (String(fields.category || '').length > 60) errors.category = 'Use at most 60 characters.';
    if (String(fields.keywords || '').split(',').some((word) => word.trim().length > 100) || String(fields.keywords || '').length > 500 || String(fields.keywords || '').split(',').filter((word) => word.trim()).length > 10) errors.keywords = 'Use up to 10 keywords, 100 characters each and 500 total.';
  } else if (String(fields.description || '').length > 500) errors.description = 'Use at most 500 characters.';
  return errors;
}

