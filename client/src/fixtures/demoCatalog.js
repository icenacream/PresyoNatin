// Fictional local examples for interface review. These are not real market observations.
const daysAgo = (count) => {
  const date = new Date();
  date.setUTCHours(4, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() - count);
  return date.toISOString();
};

export const demoProducts = [
  { id: 'rice-well-milled-1kg', name: 'Well-milled rice', variety: 'Regular', brand: null, category: 'Rice & grains', packageQuantity: 1, packageUnit: 'kg', keywords: ['bigas', 'rice'], active: true },
  { id: 'eggs-medium-12pcs', name: 'Chicken eggs', variety: 'Medium', brand: null, category: 'Eggs & dairy', packageQuantity: 12, packageUnit: 'pcs', keywords: ['itlog', 'eggs', 'dozen'], active: true },
  { id: 'oil-palm-1l', name: 'Cooking oil', variety: 'Palm', brand: null, category: 'Pantry', packageQuantity: 1, packageUnit: 'L', keywords: ['mantika', 'oil'], active: true },
  { id: 'sugar-white-1kg', name: 'White sugar', variety: 'Refined', brand: null, category: 'Pantry', packageQuantity: 1, packageUnit: 'kg', keywords: ['asukal', 'sugar'], active: true },
  { id: 'onion-red-1kg', name: 'Red onion', variety: 'Local', brand: null, category: 'Vegetables', packageQuantity: 1, packageUnit: 'kg', keywords: ['sibuyas', 'onion'], active: true },
  { id: 'tomato-1kg', name: 'Tomato', variety: 'Regular', brand: null, category: 'Vegetables', packageQuantity: 1, packageUnit: 'kg', keywords: ['kamatis', 'tomato'], active: true },
  { id: 'sardines-samplebrand-tomato-155g', name: 'Canned sardines', variety: 'Tomato sauce', brand: 'Sample brand', category: 'Canned goods', packageQuantity: 155, packageUnit: 'g', keywords: ['sardinas', 'sardines'], active: true },
  { id: 'detergent-samplebrand-powder-500g', name: 'Laundry detergent', variety: 'Powder', brand: 'Sample brand', category: 'Household', packageQuantity: 500, packageUnit: 'g', keywords: ['detergent', 'laundry'], active: true },
];

export const demoMarkets = [
  { id: 'demo-north', name: 'Sample North Market', cityMunicipality: 'Quezon City', province: 'Metro Manila', region: 'NCR', description: 'Fictional market record for the local preview.', active: true },
  { id: 'demo-center', name: 'Sample Center Market', cityMunicipality: 'Manila', province: 'Metro Manila', region: 'NCR', description: 'Fictional market record for the local preview.', active: true },
  { id: 'demo-south', name: 'Sample South Market', cityMunicipality: 'Pasay', province: 'Metro Manila', region: 'NCR', description: 'Fictional market record for the local preview.', active: true },
];

function report(id, productId, marketId, priceCentavos, ageDays, status = 'approved') {
  return {
    id,
    sourceReportId: id,
    productId,
    marketId,
    priceCentavos,
    quantity: 1,
    unit: 'package',
    observedAt: daysAgo(ageDays),
    publishedAt: daysAgo(Math.max(0, ageDays - 1)),
    status,
  };
}

export const demoPriceReports = [
  report('demo-r01', 'rice-well-milled-1kg', 'demo-north', 5200, 2),
  report('demo-r02', 'rice-well-milled-1kg', 'demo-center', 5500, 3),
  report('demo-r03', 'rice-well-milled-1kg', 'demo-south', 5100, 4),
  report('demo-r04', 'eggs-medium-12pcs', 'demo-north', 11000, 2),
  report('demo-r05', 'eggs-medium-12pcs', 'demo-center', 11400, 5),
  report('demo-r06', 'eggs-medium-12pcs', 'demo-south', 10800, 3),
  report('demo-r07', 'oil-palm-1l', 'demo-north', 12500, 6),
  report('demo-r08', 'oil-palm-1l', 'demo-center', 13000, 2),
  report('demo-r09', 'sugar-white-1kg', 'demo-north', 8000, 1),
  report('demo-r10', 'sugar-white-1kg', 'demo-south', 7800, 7),
  report('demo-r11', 'onion-red-1kg', 'demo-center', 14500, 2),
  report('demo-r12', 'onion-red-1kg', 'demo-south', 13800, 8),
  report('demo-r13', 'tomato-1kg', 'demo-north', 9500, 2),
  report('demo-r14', 'tomato-1kg', 'demo-center', 9800, 4),
  report('demo-r15', 'sardines-samplebrand-tomato-155g', 'demo-center', 2700, 3),
  report('demo-r16', 'sardines-samplebrand-tomato-155g', 'demo-south', 2650, 18),
  report('demo-r17', 'detergent-samplebrand-powder-500g', 'demo-north', 7200, 5),
  report('demo-r18', 'detergent-samplebrand-powder-500g', 'demo-south', 7400, 2),
  // These private examples must never appear in public pages or comparisons.
  report('demo-pending', 'rice-well-milled-1kg', 'demo-north', 100, 0, 'pending'),
  report('demo-rejected', 'rice-well-milled-1kg', 'demo-center', 100, 0, 'rejected'),
];
