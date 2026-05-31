const PLANS = {
  basic: {
    name: 'Базовый',
    price: 99000,
    features: ['dashboard', 'data-input', 'forecast', 'reports']
  },
  pro: {
    name: 'Про',
    price: 229000,
    features: ['dashboard', 'data-input', 'forecast', 'reports',
               'menu-analytics', 'warehouse', 'staff', 'ai-advisor', 'export-pdf']
  },
  business: {
    name: 'Бизнес',
    price: 490000,
    features: ['dashboard', 'data-input', 'forecast', 'reports',
               'menu-analytics', 'warehouse', 'staff', 'ai-advisor',
               'export-pdf', 'multi-branch']
  }
};

function setPlan(planKey) {
  localStorage.setItem('finsmart_plan', planKey);
}

function getCurrentPlan() {
  return localStorage.getItem('finsmart_plan') || 'pro';
}

function hasFeature(feature) {
  const plan = getCurrentPlan();
  return PLANS[plan].features.includes(feature);
}

const DEFAULT_WAREHOUSE = [
  { id: 1, name: 'Мука пшеничная', qty: 5, unit: 'кг', minQty: 10 },
  { id: 2, name: 'Масло растительное', qty: 2, unit: 'л', minQty: 5 },
  { id: 3, name: 'Сахар', qty: 25, unit: 'кг', minQty: 8 },
  { id: 4, name: 'Яйца', qty: 48, unit: 'шт', minQty: 30 },
  { id: 5, name: 'Кофе молотый', qty: 0.8, unit: 'кг', minQty: 2 },
  { id: 6, name: 'Молоко', qty: 8, unit: 'л', minQty: 10 },
  { id: 7, name: 'Мясо (говядина)', qty: 3.5, unit: 'кг', minQty: 5 },
  { id: 8, name: 'Картофель', qty: 15, unit: 'кг', minQty: 10 }
];

const DEFAULT_MENU = [
  { id: 1, name: 'Плов', price: 45000, foodCost: 12000 },
  { id: 2, name: 'Лагман', price: 38000, foodCost: 15000 },
  { id: 3, name: 'Самса (3 шт)', price: 18000, foodCost: 4500 },
  { id: 4, name: 'Кофе капучино', price: 25000, foodCost: 4000 },
  { id: 5, name: 'Шашлык (порция)', price: 75000, foodCost: 35000 },
  { id: 6, name: 'Манты', price: 32000, foodCost: 10000 },
  { id: 7, name: 'Чай зелёный', price: 8000, foodCost: 800 },
  { id: 8, name: 'Салат Ачик-чучук', price: 22000, foodCost: 6000 }
];

const DEFAULT_STAFF = [
  { id: 1, name: 'Азиз У.', role: 'Повар', salary: 3500000, type: 'Штатный' },
  { id: 2, name: 'Малика Р.', role: 'Официант', salary: 2200000, type: 'Штатный' },
  { id: 3, name: 'Санжар К.', role: 'Кассир', salary: 1800000, type: 'Штатный' },
  { id: 4, name: 'Фарида Н.', role: 'Уборщица', salary: 1200000, type: 'Частичный' }
];

const DEMO_DATA = {
  companyName: 'Кафе "Наврўз"',
  inn: '987654321',
  businessType: 'cafe',
  period: '2026',
  visitorsPerDay: 85,
  averageCheck: 48000,
  revenue: 122400000,
  otherIncome: 8500000,
  taxType: 'usn',
  taxes: 4896000,
  foodCost: 38000000,
  salary: 28000000,
  rent: 12000000,
  utilities: 8500000,
  transport: 3500000,
  advertising: 4000000,
  maintenance: 2500000,
  other: 2000000,
  workingDays: 26,
  workingHours: 12,
  seats: 30,
  tables: 8,
  periodType: 'year',
  periodValue: '2026',
  plannedRevenue: 150000000,
  plannedVisitors: 100,
  revenueMonthly: [98000000, 105000000, 112000000, 118000000, 108000000, 125000000, 132000000, 128000000, 122000000, 135000000, 142000000, 130000000],
  expensesMonthly: [72000000, 75000000, 70000000, 82000000, 79000000, 83000000, 90000000, 87000000, 83000000, 91000000, 95000000, 87000000]
};

const Storage = {
  KEY: 'finsmart_data',
  
  save(data) {
    localStorage.setItem(this.KEY, JSON.stringify(data));
  },
  
  load() {
    try {
      return JSON.parse(localStorage.getItem(this.KEY)) || null;
    } catch { return null; }
  },
  
  loadOrDemo() {
    const loaded = this.load();
    if (loaded && typeof loaded === 'object') {
      if (loaded.plannedRevenue == null && loaded.planRevenue != null) loaded.plannedRevenue = loaded.planRevenue;
      if (loaded.plannedVisitors == null && loaded.planVisitors != null) loaded.plannedVisitors = loaded.planVisitors;
      return loaded;
    }
    return DEMO_DATA;
  },
  
  saveWarehouse: function(data) { localStorage.setItem(this.KEY + '_warehouse', JSON.stringify(data)); },
  loadWarehouse: function() { const v = localStorage.getItem(this.KEY + '_warehouse'); return v ? JSON.parse(v) : [...DEFAULT_WAREHOUSE]; },
  
  saveMenu: function(data) { localStorage.setItem(this.KEY + '_menu', JSON.stringify(data)); },
  loadMenu: function() { const v = localStorage.getItem(this.KEY + '_menu'); return v ? JSON.parse(v) : [...DEFAULT_MENU]; },
  
  saveStaff: function(data) { localStorage.setItem(this.KEY + '_staff', JSON.stringify(data)); },
  loadStaff: function() { const v = localStorage.getItem(this.KEY + '_staff'); return v ? JSON.parse(v) : [...DEFAULT_STAFF]; },

  clear: function() {
      localStorage.removeItem(this.KEY);
      localStorage.removeItem(this.KEY + '_warehouse');
      localStorage.removeItem(this.KEY + '_menu');
      localStorage.removeItem(this.KEY + '_staff');
  },
  
  downloadJSON() {
    const data = this.loadOrDemo();
    const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'finsmart_data.json';
    a.click();
  }
};
