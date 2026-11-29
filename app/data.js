// All household assumptions, opening balances and ledger entries live here.
export const profile = {
  gross: 81600, withholding: 16800, benchmarkMedian: 83730, benchmarkYear: 2024,
  source: 'U.S. Census Bureau, Income in the United States: 2024 (P60-286)',
  allocation: [50, 30, 20],
};
export const takeHome = (profile.gross - profile.withholding) / 12;
export const withholdingRate = profile.withholding / profile.gross;
// Published U.S. household-income limits, 2024 dollars (Census Bureau, P60-286, Table A-1).
export const incomeLadder = [
  { percentile: 10, limit: 19900 },
  { percentile: 20, limit: 34510 },
  { percentile: 30, limit: 49520 },
  { percentile: 40, limit: 65100 },
  { percentile: 50, limit: 83730 },
  { percentile: 60, limit: 105500 },
  { percentile: 70, limit: 135000 },
  { percentile: 80, limit: 175700 },
  { percentile: 90, limit: 251000 },
  { percentile: 95, limit: 335700 },
];
export const ladderSource = 'U.S. Census Bureau, Income in the United States: 2024 (P60-286), Table A-1';
export const ladderRungs = [34510, 65100, 83730, 105500, 175700];
export const months = [
  { id: '2026-09', name: 'September', day: 30 },
  { id: '2026-10', name: 'October', day: 31 },
  { id: '2026-11', name: 'November', day: 24 },
];
export const groups = [
  { name: 'Needs', color: '#30745a' },
  { name: 'Wants', color: '#bc663f' },
  { name: 'Savings', color: '#a4bd81' },
];
export const categories = [
  { id: 'rent', name: 'Housing', group: 0, plan: 1650, color: '#28634e', tip: 'At renewal, price a smaller unit before signing. Compare savings with moving costs and commute changes.' },
  { id: 'grocery', name: 'Groceries', group: 0, plan: 500, color: '#729a70', tip: 'Plan four $125 shops. Start with pantry meals and move unused grocery money into next week’s envelope.' },
  { id: 'utilities', name: 'Utilities', group: 0, plan: 220, color: '#b3c691', tip: 'Keep the phone and internet bills on a price-check list. A $15 monthly reduction frees $180 a year.' },
  { id: 'transport', name: 'Transport', group: 0, plan: 210, color: '#e6bd76', tip: 'Test one combined errands trip per week. Put any savings toward the next service bill.' },
  { id: 'health', name: 'Health', group: 0, plan: 120, color: '#a78366', tip: 'Compare cash and insurance prices for recurring prescriptions. Keep the $120 envelope for necessary care.' },
  { id: 'dining', name: 'Dining out', group: 1, plan: 320, color: '#cb7854', tip: 'Use an $80 weekly dining cap for four weeks. Check the ledger before ordering and swap one delivery for a pantry meal.' },
  { id: 'shopping', name: 'Shopping', group: 1, plan: 550, color: '#9c7960', tip: 'Set a $150 ceiling for impulse purchases within this envelope. Wait 48 hours before buying anything on that list.' },
  { id: 'leisure', name: 'Leisure', group: 1, plan: 450, color: '#d8a06b', tip: 'Pause one $25 subscription for three months and move the $75 to car savings.' },
  { id: 'family', name: 'Gifts & family', group: 1, plan: 300, color: '#c1aa87', tip: 'List birthdays and holidays in advance. A $600 holiday fund needs $50 a month for a year within this envelope.' },
  { id: 'emergency', name: 'Emergency fund', group: 2, plan: 300, target: 15000, opening: 8100, tip: 'Automate the emergency transfer on payday while you build the cash cushion.' },
  { id: 'vacation', name: 'Vacation', group: 2, plan: 150, target: 2400, opening: 750, tip: 'Set aside $150 for 16 months to fund a $2,400 trip from scratch.' },
  { id: 'car', name: 'New car', group: 2, plan: 250, target: 12000, opening: 3750, tip: 'Set aside $250 for 48 months to fund $12,000 from scratch.' },
  { id: 'home', name: 'Home down payment', group: 2, plan: 380, target: 30000, opening: 10240, tip: 'Keep the down payment balance apart from the emergency fund so a home purchase preserves the cash cushion.' },
];

// November ledger with September and October amounts where seasonal spending differed.
// A null in an earlier-month column means the household skipped that purchase.
const ledger = [
  [1,'rent','Maple Court Apartments',1650],
  [2,'grocery','Aldi',92.41,95.24,88.15],
  [3,'transport','Metro Transit',48],
  [3,'utilities','City Water',38,34,36],
  [4,'dining','Juniper Kitchen',64.80,48,42],
  [4,'emergency','Emergency transfer',300],
  [4,'vacation','Vacation transfer',150],
  [4,'car','Car transfer',250],
  [4,'home','Home transfer',380],
  [5,'health','Neighborhood Pharmacy',18],
  [5,'leisure','Film Club',15],
  [6,'shopping','Hardware Co.',121.64,86,72],
  [7,'grocery','Pine Street Market',84.92,109,103],
  [7,'dining','Northside Pizza',37.25,33,35],
  [8,'transport','Shell',36.40,39,40],
  [8,'leisure','Recreation Center',48],
  [9,'family','Willow Florist',52,38,61],
  [10,'dining','Station Coffee',14.80,16,12],
  [10,'utilities','Bright Electric',72.44,86,79],
  [11,'grocery','Aldi',73.28,62,81],
  [11,'shopping','Coast Outfitters',96,82,111],
  [12,'health','Family Dental',42,30,42],
  [12,'dining','Thai Basil',49.60,49,48],
  [13,'transport','Downtown Parking',12],
  [14,'family','Book Nook',34.70,51,30],
  [14,'grocery','Pine Street Market',98.76,94,102],
  [15,'dining','Corner Deli',27.35,21,24],
  [15,'leisure','Science Museum',64,88,52],
  [16,'utilities','Fiber Internet',55],
  [17,'shopping','Home Supply',89.30,119,45],
  [18,'dining','Little Olive',87.90,68,71],
  [18,'health','Oak Clinic',35,40,35],
  [19,'grocery','Aldi',65.44,88,82],
  [20,'transport','Shell',41.72,37,43],
  [20,'dining','Station Coffee',16.45,19,12],
  [21,'family','Community Food Bank',60],
  [22,'shopping','Repair & Stitch',68,55,73],
  [22,'leisure','Community Theater',36,60,80],
  [23,'dining','Cedar Table',65.30,null,43],
  [24,'grocery','Pine Street Market',48.19,47,58],
];
export const bills = [
  { day: 26, category: 'utilities', merchant: 'Mobile plan', amount: 45 },
  { day: 28, category: 'transport', merchant: 'Auto insurance', amount: 65 },
  { day: 30, category: 'leisure', merchant: 'Music & audio', amount: 12 },
];

export const defaultTransactions = Object.fromEntries(months.map((month, index) => {
  const rows = ledger.flatMap(([day, category, merchant, november, september = november, october = november], id) => {
    const amount = [september, october, november][index];
    return amount === null ? [] : [{ id, date: `${month.id}-${String(day).padStart(2, '0')}`, category, merchant, amount }];
  });
  if (index < 2) bills.forEach((bill, id) => rows.push({
    ...bill, id: ledger.length + id, date: `${month.id}-${bill.day}`,
  }));
  return [month.id, rows];
}));

export const toolsDefaults = { debt: 4800, apr: 18, payment: 250, emergencyMonths: 6, raise: 200, raiseToSavings: 100 };
