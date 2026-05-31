function t(key, opts) {
  if (typeof window.fsT === 'function') return window.fsT(key, opts || {});
  return key;
}

document.addEventListener('DOMContentLoaded', async function() {
  if (window.fsI18nReady) {
    try { await window.fsI18nReady; } catch (e) { console.error(e); }
  }

  const mobileToggle = document.getElementById('mobileToggle');
  const sidebar = document.getElementById('sidebar');
  if(mobileToggle && sidebar) {
      mobileToggle.addEventListener('click', () => {
          sidebar.classList.toggle('open');
      });
  }

  let appData = Storage.loadOrDemo();

  function inferPeriodType(period) {
    if (!period) return 'year';
    if (/^Q[1-4]\s*\d{4}$/.test(period)) return 'quarter';
    if (/^\d{4}-\d{2}$/.test(period)) return 'month';
    if (/^\d{4}$/.test(period)) return 'year';
    return 'year';
  }

  function getMonthLabel(yearMonth) {
    const [year, month] = yearMonth.split('-');
    if (!year || !month) return yearMonth;
    try {
      const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1, 1);
      return new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' }).format(date);
    } catch (e) {
      return `${month}.${year}`;
    }
  }

  function getPeriodLabel(type, value) {
    if (type === 'month') return getMonthLabel(value);
    if (type === 'quarter') return value;
    return value;
  }

  function populateYearOptions(selectEl, selectedYear) {
    if (!selectEl) return;
    const current = new Date().getFullYear();
    const start = current - 2;
    const end = current + 4;
    selectEl.innerHTML = '';
    for (let year = start; year <= end; year++) {
      const option = document.createElement('option');
      option.value = String(year);
      option.textContent = String(year);
      if (String(year) === String(selectedYear)) option.selected = true;
      selectEl.appendChild(option);
    }
  }

  function determinePeriodState(data) {
    let type = data.periodType || inferPeriodType(data.period);
    let value = data.periodValue || data.period || '';

    if (!data.periodValue && data.period) {
      if (type === 'month' && /^\d{4}$/.test(data.period)) {
        value = `${data.period}-01`;
      } else if (type === 'quarter' && /^Q[1-4]\s*\d{4}$/.test(data.period)) {
        value = data.period;
      } else if (type === 'year' && /^\d{4}$/.test(data.period)) {
        value = data.period;
      }
    }

    if (!value) {
      const now = new Date();
      if (type === 'month') value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      else if (type === 'quarter') value = `Q${Math.floor(now.getMonth() / 3) + 1} ${now.getFullYear()}`;
      else value = String(now.getFullYear());
    }

    return { type, value };
  }

  function setPeriodVisibility(type) {
    document.querySelectorAll('.period-control').forEach(el => el.style.display = 'none');
    const active = document.querySelector(`.period-control.period-control-${type}`);
    if (active) active.style.display = 'block';
    document.querySelectorAll('.period-toggle').forEach(btn => btn.classList.toggle('active', btn.dataset.period === type));
  }

  function syncPeriodState() {
    const type = document.querySelector('.period-toggle.active')?.dataset.period || 'year';
    let value = '';

    if (type === 'month') {
      const month = document.getElementById('periodMonth')?.value;
      const year = document.getElementById('periodMonthYear')?.value;
      value = `${year}-${month}`;
    } else if (type === 'quarter') {
      const quarter = document.getElementById('periodQuarter')?.value;
      const year = document.getElementById('periodQuarterYear')?.value;
      value = `${quarter} ${year}`;
    } else {
      value = document.getElementById('periodYear')?.value;
    }

    const label = getPeriodLabel(type, value);
    const hiddenPeriod = document.getElementById('period');
    const hiddenType = document.getElementById('periodType');
    const hiddenValue = document.getElementById('periodValue');

    if (hiddenPeriod) hiddenPeriod.value = label;
    if (hiddenType) hiddenType.value = type;
    if (hiddenValue) hiddenValue.value = value;

    return { type, value, label };
  }

  function applyPeriodState(data) {
    const state = determinePeriodState(data);
    setPeriodVisibility(state.type);

    const monthValue = state.value.split('-')[1] || '01';
    if (document.getElementById('periodMonth')) document.getElementById('periodMonth').value = monthValue;
    if (document.getElementById('periodMonthYear')) populateYearOptions(document.getElementById('periodMonthYear'), state.value.split('-')[0] || new Date().getFullYear());
    if (document.getElementById('periodQuarter')) document.getElementById('periodQuarter').value = state.value.split(' ')[0] || 'Q1';
    if (document.getElementById('periodQuarterYear')) populateYearOptions(document.getElementById('periodQuarterYear'), state.value.split(' ')[1] || new Date().getFullYear());
    if (document.getElementById('periodYear')) populateYearOptions(document.getElementById('periodYear'), state.value);

    const result = syncPeriodState();
    if (result.label && appData) appData.period = result.label;
  }

  window.addEventListener('fs-locale-changed', function () {
    appData = Storage.loadOrDemo();
    if (typeof updateDashboard === 'function') updateDashboard(appData);
    if (typeof renderWarehouse === 'function') renderWarehouse();
    if (typeof renderMenu === 'function') renderMenu();
    if (typeof renderStaff === 'function') renderStaff();
    if (typeof updatePlanUI === 'function') updatePlanUI();
    if (typeof renderCharts === 'function') renderCharts(appData);
    if (typeof renderForecast === 'function') renderForecast(appData, parseInt(document.getElementById('forecastPeriods')?.value, 10) || 3, parseFloat(document.getElementById('growthRate')?.value) || 5);
    if (typeof generateInsights === 'function') generateInsights(appData);
  });

  showSection('dashboard');
  if (typeof updateDashboard === 'function') updateDashboard();
  if (typeof checkWarehouseAlerts === 'function') checkWarehouseAlerts();

  // Debounce for saving
  function debounce(func, timeout = 500) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => { func.apply(this, args); }, timeout);
    };
  }

  const saveDebounced = debounce(() => {
    const data = getFormData();
    Storage.save(data);
    appData = data;
    if (typeof updateDashboard === 'function') updateDashboard(data);
  });

  // Data Entry Form
  const form = document.getElementById('dataForm');
  if(form) {
      // Populate form
      const fields = [
          'companyName', 'inn', 'businessType', 'period', 'periodType', 'periodValue', 'workingDays', 'workingHours', 
          'seats', 'tables', 'visitorsPerDay', 'averageCheck', 'revenue', 'otherIncome', 
          'taxType', 'taxes', 'foodCost', 'salary', 'rent', 'utilities', 'transport', 
          'advertising', 'maintenance', 'other', 'plannedRevenue', 'plannedVisitors'
      ];
      
      fields.forEach(key => {
          const el = document.getElementById(key);
          if(el && appData[key] !== undefined) {
              el.value = appData[key];
          }
      });

      applyPeriodState(appData);

      document.querySelectorAll('.period-toggle').forEach(btn => {
          btn.addEventListener('click', function() {
              document.querySelectorAll('.period-toggle').forEach(b => b.classList.remove('active'));
              this.classList.add('active');
              setPeriodVisibility(this.dataset.period);
              syncPeriodState();
              saveDebounced();
          });
      });

      ['periodMonth', 'periodMonthYear', 'periodQuarter', 'periodQuarterYear', 'periodYear'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.addEventListener('change', () => {
              syncPeriodState();
              saveDebounced();
          });
      });

      function getFormData() {
          const newData = {
              revenueMonthly: appData.revenueMonthly,
              expensesMonthly: appData.expensesMonthly
          };
          fields.forEach(key => {
              const el = document.getElementById(key);
              if (el) {
                  if (el.type === 'number') newData[key] = parseFloat(el.value) || 0;
                  else newData[key] = el.value;
              }
          });
          return newData;
      }

      function autoCalc() {
          const v = parseFloat(document.getElementById('visitorsPerDay').value) || 0;
          const c = parseFloat(document.getElementById('averageCheck').value) || 0;
          const d = parseFloat(document.getElementById('workingDays').value) || 26;
          
          const revIn = document.getElementById('revenue');
          const hint = document.getElementById('revenueCalcHint');
          
          if (document.activeElement !== revIn) {
              revIn.value = Math.round(v * c * d);
              if (hint) {
                  var cFmt = new Intl.NumberFormat(typeof window.fsLocale === 'function' ? window.fsLocale() : 'ru-RU').format(c);
                  hint.textContent = t('hint.rev_calc', { v: v, c: cFmt, d: d });
              }
          }

          const rev = parseFloat(revIn.value) || 0;
          const taxType = document.getElementById('taxType').value;
          const taxesIn = document.getElementById('taxes');
          
          if (document.activeElement !== taxesIn) {
              if (taxType === 'usn') {
                  taxesIn.value = Math.round(rev * 0.04);
              }
          }
          
          // Plan execution hint
          const pRev = parseFloat(document.getElementById('plannedRevenue').value) || 0;
          const planHint = document.getElementById('planExecutionHint');
          if (planHint && pRev > 0) {
              const perc = (rev / pRev * 100).toFixed(1);
              planHint.textContent = t('hint.plan', { p: perc });
              planHint.style.color = perc >= 100 ? '#10b981' : (perc >= 80 ? '#f59e0b' : '#ef4444');
          }

          updateQuickAnalytics(getFormData());
          saveDebounced();
      }

      autoCalc();
  }

  const btnDemo = document.getElementById('btnDemo');
  if (btnDemo) {
      btnDemo.addEventListener('click', () => {
          if (!confirm(t('confirm.demo_reset'))) return;
          Storage.save(JSON.parse(JSON.stringify(DEMO_DATA)));
          location.reload();
      });
  }

  // Settings
  const btnDownload = document.getElementById('btnDownloadJson');
  const btnClear = document.getElementById('btnClearData');
  if(btnDownload) btnDownload.addEventListener('click', () => Storage.downloadJSON());
  if(btnClear) btnClear.addEventListener('click', () => {
      if(confirm(t('confirm.clear_all'))) {
          Storage.clear();
          location.reload();
      }
  });

  // Forecast
  const btnCalcForecast = document.getElementById('btnCalcForecast');
  if(btnCalcForecast) {
      btnCalcForecast.addEventListener('click', () => {
          const periods = parseInt(document.getElementById('forecastPeriods').value) || 3;
          const growthRate = parseFloat(document.getElementById('growthRate').value) || 5;
          renderForecast(appData, periods, growthRate);
      });
  }

  setTimeout(() => {
      if (typeof updatePlanUI === 'function') updatePlanUI();
      initWarehouse();
      initMenuAnalytics();
      initStaff();
  }, 100);
});

function formatSum(num) {
  var loc = typeof window.fsLocale === 'function' ? window.fsLocale() : 'ru-RU';
  return new Intl.NumberFormat(loc).format(num) + '\u00a0' + t('currency.sum');
}

function formatNumberLocale(num) {
  var loc = typeof window.fsLocale === 'function' ? window.fsLocale() : 'ru-RU';
  return new Intl.NumberFormat(loc).format(num);
}

function updateDashboard(data) {
  if (!data) data = Storage.loadOrDemo();
  const revenue = data.revenue || 0;
  const foodCost = data.foodCost || 0;
  const otherIncome = data.otherIncome || 0;
  
  const opExpenses = (data.salary||0) + (data.rent||0) + (data.utilities||0) + 
                    (data.transport||0) + (data.advertising||0) + 
                    (data.maintenance||0) + (data.other||0);
  
  const totalExpenses = foodCost + opExpenses + (data.taxes||0);
  const netProfit = revenue - totalExpenses + otherIncome;
  
  const profitability = revenue > 0 ? (netProfit / revenue * 100).toFixed(1) : 0;
  const foodCostPerc = revenue > 0 ? (foodCost / revenue * 100).toFixed(1) : 0;

  // Row 1 KPI
  const revEl = document.getElementById('kpiRevenue');
  if (revEl) revEl.textContent = formatSum(revenue);
  const fcEl = document.getElementById('kpiFoodCost');
  if (fcEl) fcEl.textContent = foodCostPerc + '%';
  const prEl = document.getElementById('kpiProfit');
  if (prEl) prEl.textContent = formatSum(netProfit);
  const maEl = document.getElementById('kpiMargin');
  if (maEl) maEl.textContent = profitability + '%';
  const dpEl = document.getElementById('dashPeriod');
  if (dpEl) dpEl.textContent = data.period || '2026';
  
  const profitDot = document.getElementById('profitDot');
  if (profitDot) profitDot.style.background = netProfit >= 0 ? '#10b981' : '#ef4444';

  const badge = document.getElementById('kpiFoodCostBadge');
  if (badge) {
      if (foodCostPerc < 25) {
          badge.textContent = t('kpi.badge.fc_great');
          badge.style.backgroundColor = "rgba(16, 185, 129, 0.2)";
          badge.style.color = "#10b981";
      } else if (foodCostPerc <= 35) {
          badge.textContent = t('kpi.badge.fc_ok');
          badge.style.backgroundColor = "rgba(37, 99, 235, 0.2)";
          badge.style.color = "#38bdf8";
      } else {
          badge.textContent = foodCostPerc <= 45 ? t('kpi.badge.fc_high') : t('kpi.badge.fc_crit');
          badge.style.backgroundColor = foodCostPerc <= 45 ? "rgba(245, 158, 11, 0.2)" : "rgba(239, 68, 68, 0.2)";
          badge.style.color = foodCostPerc <= 45 ? "#f59e0b" : "#ef4444";
      }
  }

  // Row 2 KPI
  const workingDays = data.workingDays || 26;
  const visEl = document.getElementById('opVisitors');
  if (visEl) visEl.textContent = formatNumber((data.visitorsPerDay || 0) * 30);
  const avgEl = document.getElementById('opAvgCheck');
  if (avgEl) avgEl.textContent = formatSum(data.averageCheck || 0);
  const rdEl = document.getElementById('opRevDay');
  if (rdEl) rdEl.textContent = formatSum(Math.round(revenue / workingDays));

  // Operational Indicators
  const breakeven = totalExpenses / (1 - (foodCostPerc / 100) || 1);
  const avgCheck = data.averageCheck || 1;
  const breakevenVisitors = Math.round(breakeven / avgCheck / 30);
  
  const beValue = document.getElementById('breakevenValue');
  const beVisitors = document.getElementById('breakevenVisitors');
  const beCard = document.getElementById('breakevenCard');
  if (beValue) beValue.textContent = formatSum(Math.round(breakeven));
  if (beVisitors) beVisitors.textContent = `${breakevenVisitors} ${t('app.ops.be_vis')}`;
  if (beCard) beCard.style.borderLeft = `4px solid ${revenue >= breakeven ? '#10b981' : '#ef4444'}`;

  const dishMargin = (revenue - foodCost) / ((data.visitorsPerDay || 1) * 30);
  const dishMarginEl = document.getElementById('dishMarginValue');
  if (dishMarginEl) dishMarginEl.textContent = formatSum(Math.round(dishMargin));

  const workingHours = data.workingHours || 12;
  const expPerDay = totalExpenses / workingDays;
  const revPerHour = (revenue / workingDays) / workingHours;
  const paybackHours = revPerHour > 0 ? (expPerDay / revPerHour).toFixed(1) : 0;
  const paybackEl = document.getElementById('paybackValue');
  if (paybackEl) paybackEl.textContent = t('app.ops.after_hours', { h: paybackHours });

  // Financial Health
  updateHealthBar('healthFc', foodCostPerc, 35, true);
  updateHealthBar('healthProfit', profitability, 20, false, 50);
  
  const salaryPerc = revenue > 0 ? (data.salary / revenue * 100).toFixed(1) : 0;
  updateHealthBar('healthSalary', salaryPerc, 30, true, 40);
  
  const rentPerc = revenue > 0 ? (data.rent / revenue * 100).toFixed(1) : 0;
  updateHealthBar('healthRent', rentPerc, 10, true, 20);
  
  const effPerc = revenue > 0 ? ((revenue - totalExpenses) / revenue * 100).toFixed(1) : 0;
  updateHealthBar('healthEff', effPerc, 15, false);

  // AI Quick Tips
  updateQuickTips(data, foodCostPerc, rentPerc);

  // Charts & Others
  if(typeof renderCharts === 'function') renderCharts(data);
  if(typeof renderForecast === 'function') renderForecast(data, 3, 5);
  if(typeof generateInsights === 'function') generateInsights(data);
  renderReports(data, revenue, totalExpenses, netProfit, foodCostPerc, profitability);
}

// Aliases for user's provided code
window.initCharts = function() { if(typeof renderCharts === 'function') renderCharts(Storage.loadOrDemo()); };
window.renderMenuChart = function() { if(typeof renderMenu === 'function') renderMenu(); };
window.checkWarehouseAlerts = function() { if(typeof renderWarehouse === 'function') renderWarehouse(); };

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.style.position = 'fixed';
    toast.style.bottom = '30px';
    toast.style.right = '30px';
    toast.style.padding = '12px 24px';
    toast.style.background = type === 'success' ? '#10b981' : '#ef4444';
    toast.style.color = '#fff';
    toast.style.borderRadius = '8px';
    toast.style.boxShadow = '0 10px 30px rgba(0,0,0,0.3)';
    toast.style.zIndex = '10000';
    toast.style.transition = 'all 0.3s ease';
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function updateHealthBar(id, value, normal, invert = false, max = 100) {
    const bar = document.getElementById(id + 'Bar');
    const text = document.getElementById(id + 'Value');
    if (!bar || !text) return;

    const val = parseFloat(value);
    const width = Math.min((val / max) * 100, 100);
    bar.style.width = width + '%';
    
    let isGood = invert ? val <= normal : val >= normal;
    let isWarning = invert ? (val > normal && val <= normal * 1.2) : (val < normal && val >= normal * 0.7);
    
    bar.className = 'health-bar-fill ' + (isGood ? 'health-green' : (isWarning ? 'health-yellow' : 'health-red'));
    
    if (id === 'healthEff') text.textContent = value + '%';
    else text.textContent = value + '% / ' + (invert ? t('app.health.fc_r', { n: normal }) : t('app.health.prof_r', { n: normal }));
}

function updateQuickTips(data, fcPerc, rentPerc) {
    const container = document.getElementById('aiQuickTips');
    if (!container) return;
    
    let tips = [];
    
    if (fcPerc > 35) tips.push({ text: t('tips.fc_high'), color: "red" });
    else tips.push({ text: t('tips.fc_ok'), color: "green" });

    if (rentPerc > 10) tips.push({ text: t('tips.rent_high', { p: rentPerc }), color: "yellow" });
    else tips.push({ text: t('tips.rent_ok'), color: "green" });

    const visitors = data.visitorsPerDay || 0;
    if (visitors < 50) tips.push({ text: t('tips.vis_low'), color: "red" });
    else if (visitors < 100) tips.push({ text: t('tips.vis_mid'), color: "blue" });
    else tips.push({ text: t('tips.vis_high'), color: "green" });

    container.innerHTML = tips.map(t => `<div class="tip-card tip-${t.color}">${t.text}</div>`).join('');
}

function updateQuickAnalytics(data) {
    const rev = data.revenue || 0;
    const exp = (data.foodCost||0) + (data.salary||0) + (data.rent||0) + (data.utilities||0) + 
                (data.transport||0) + (data.advertising||0) + (data.maintenance||0) + (data.other||0) + (data.taxes||0);
    const profit = rev - exp + (data.otherIncome||0);
    const fc = rev > 0 ? (data.foodCost / rev * 100).toFixed(1) : 0;
    const prof = rev > 0 ? (profit / rev * 100).toFixed(1) : 0;

    document.getElementById('qaRevenue').textContent = formatSum(rev);
    document.getElementById('qaExpenses').textContent = formatSum(exp);
    const pEl = document.getElementById('qaProfit');
    pEl.textContent = formatSum(profit);
    pEl.style.color = profit >= 0 ? 'var(--blue-light)' : '#ef4444';
    
    document.getElementById('qaFc').textContent = fc + '%';
    document.getElementById('qaFcStatus').textContent = fc <= 35 ? t('qa.norm') : t('qa.high');
    
    document.getElementById('qaProfitability').textContent = prof + '%';
    document.getElementById('qaProfitabilityStatus').textContent = prof >= 20 ? t('qa.prof_great') : (prof >= 10 ? t('qa.prof_mid') : t('qa.prof_low'));
}

function formatNumber(num) {
  return formatNumberLocale(num);
}

function renderReports(data, rev, exp, profit, foodCostPerc, profitability) {
  const tbody1 = document.querySelector('#reportTable1 tbody');
  const tbody2 = document.querySelector('#reportTable2 tbody');
  
  if(tbody1) {
      const expensesWithoutTaxes = exp - (data.taxes||0);
      const totalIncome = rev + (data.otherIncome||0);
      
      const rows = [
          { name: t('reports.row.rev_food'), val: rev, perc: rev > 0 ? 100 : 0 },
          { name: t('reports.row.other_inc'), val: data.otherIncome||0, perc: rev > 0 ? ((data.otherIncome||0)/rev*100).toFixed(1) : 0 },
          { name: '<b>' + t('reports.row.total_inc') + '</b>', val: totalIncome, perc: rev > 0 ? (totalIncome/rev*100).toFixed(1) : 0, style: 'font-weight: bold; background: rgba(255,255,255,0.05);' },
          { name: '<hr>', val: '', perc: '' },
          { name: t('reports.row.food_cost'), val: data.foodCost||0, perc: foodCostPerc },
          { name: t('reports.row.salary'), val: data.salary||0, perc: rev > 0 ? ((data.salary||0)/rev*100).toFixed(1) : 0 },
          { name: t('reports.row.rent'), val: data.rent||0, perc: rev > 0 ? ((data.rent||0)/rev*100).toFixed(1) : 0 },
          { name: t('reports.row.util'), val: data.utilities||0, perc: rev > 0 ? ((data.utilities||0)/rev*100).toFixed(1) : 0 },
          { name: t('reports.row.trans'), val: data.transport||0, perc: rev > 0 ? ((data.transport||0)/rev*100).toFixed(1) : 0 },
          { name: t('reports.row.ads'), val: data.advertising||0, perc: rev > 0 ? ((data.advertising||0)/rev*100).toFixed(1) : 0 },
          { name: t('reports.row.maint'), val: data.maintenance||0, perc: rev > 0 ? ((data.maintenance||0)/rev*100).toFixed(1) : 0 },
          { name: t('reports.row.other_exp'), val: data.other||0, perc: rev > 0 ? ((data.other||0)/rev*100).toFixed(1) : 0 },
          { name: '<b>' + t('reports.row.total_exp') + '</b>', val: expensesWithoutTaxes, perc: rev > 0 ? (expensesWithoutTaxes/rev*100).toFixed(1) : 0, style: 'font-weight: bold; background: rgba(255,255,255,0.05);' },
          { name: '<hr>', val: '', perc: '' },
          { name: t('reports.row.tax', { t: data.taxType === 'usn' ? t('reports.tax.usn') : t('reports.tax.np') }), val: data.taxes||0, perc: rev > 0 ? ((data.taxes||0)/rev*100).toFixed(1) : 0 },
          { name: '<span style="color: var(--blue-light); font-weight: 800;">' + t('reports.row.net') + '</span>', val: profit, perc: profitability, style: 'color: var(--blue-light); font-weight: 800;' }
      ];

      tbody1.innerHTML = rows.map(r => {
          if (r.name === '<hr>') return `<tr><td colspan="3" style="padding: 0; border: none;"><hr style="border: none; border-top: 1px solid var(--border); margin: 0;"></td></tr>`;
          return `<tr style="${r.style || ''}">
              <td>${r.name}</td>
              <td>${r.val !== '' ? formatSum(r.val) : ''}</td>
              <td>${r.perc !== '' ? r.perc + '%' : ''}</td>
          </tr>`;
      }).join('');
  }

  if(tbody2) {
      const rows2 = [
          { name: t('reports.t2.fc'), val: foodCostPerc + '%', norm: t('reports.norm.fc') },
          { name: t('reports.t2.margin'), val: profitability + '%', norm: t('reports.norm.margin') },
          { name: t('reports.t2.rev_day'), val: formatSum(Math.round(rev / 30)), norm: t('reports.norm.dash') },
          { name: t('reports.t2.vis_mo'), val: (data.visitorsPerDay||0) * 30, norm: t('reports.norm.dash') },
          { name: t('reports.t2.avg'), val: formatSum(data.averageCheck||0), norm: t('reports.norm.dash') }
      ];
      tbody2.innerHTML = rows2.map(r => `<tr>
          <td>${r.name}</td>
          <td>${r.val}</td>
          <td>${r.norm}</td>
      </tr>`).join('');
  }
}

function showSection(sectionId) {
  const sections = ['dashboard','data-input','warehouse','forecast',
                    'ai-advisor','menu-analytics','staff','reports','settings'];
  sections.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });

  const target = document.getElementById(sectionId);
  if (target) target.style.display = 'block';

  document.querySelectorAll('.sidebar-nav-item').forEach(item => {
    item.classList.remove('active');
  });
  const activeBtn = document.querySelector('[data-section="' + sectionId + '"]');
  if (activeBtn) activeBtn.classList.add('active');

  if (sectionId === 'dashboard') {
    setTimeout(function() {
      if (typeof initCharts === 'function') initCharts();
      if (typeof updateDashboard === 'function') updateDashboard();
    }, 150);
  }

  if (sectionId === 'ai-advisor') {
    setTimeout(function() {
      if (typeof generateInsights === 'function') generateInsights();
      if (typeof initChat === 'function') initChat(Storage.loadOrDemo());
    }, 100);
  }

  if (sectionId === 'menu-analytics') {
    setTimeout(function() {
      if (typeof renderMenuChart === 'function') renderMenuChart();
    }, 150);
  }
}

function saveData() {
  const prev = Storage.loadOrDemo();
  const data = {
    companyName: document.getElementById('companyName')?.value || '',
    inn: document.getElementById('inn')?.value || '',
    businessType: document.getElementById('businessType')?.value || 'cafe',
    period: document.getElementById('period')?.value || '2026',
    periodType: document.getElementById('periodType')?.value || 'year',
    periodValue: document.getElementById('periodValue')?.value || '2026',
    otherIncome: parseFloat(document.getElementById('otherIncome')?.value) || 0,
    taxType: document.getElementById('taxType')?.value || 'usn',
    taxes: parseFloat(document.getElementById('taxes')?.value) || 0,
    foodCost: parseFloat(document.getElementById('foodCost')?.value) || 0,
    salary: parseFloat(document.getElementById('salary')?.value) || 0,
    rent: parseFloat(document.getElementById('rent')?.value) || 0,
    utilities: parseFloat(document.getElementById('utilities')?.value) || 0,
    transport: parseFloat(document.getElementById('transport')?.value) || 0,
    advertising: parseFloat(document.getElementById('advertising')?.value) || 0,
    maintenance: parseFloat(document.getElementById('maintenance')?.value) || 0,
    other: parseFloat(document.getElementById('other')?.value) || 0,
    plannedRevenue: parseFloat(document.getElementById('plannedRevenue')?.value) || 0,
    plannedVisitors: parseFloat(document.getElementById('plannedVisitors')?.value) || 0,
    revenueMonthly: [98,105,112,118,108,125,132,128,122,135,142,130],
    expensesMonthly: prev.expensesMonthly || DEMO_DATA.expensesMonthly
  };

  Storage.save(data);
  updateDashboard();
  checkWarehouseAlerts();

  showToast(t('toast.saved'), 'success');

  setTimeout(function() { showSection('dashboard'); }, 800);
}

window.showUpgradeModal = function(featureId) {
    const modal = document.getElementById('upgrade-modal');
    const featureNames = {
        'menu-analytics': 'feature.locked.menu',
        'warehouse': 'feature.locked.wh',
        'staff': 'feature.locked.staff',
        'ai-advisor': 'feature.locked.ai'
    };
    
    if (modal) {
        var nk = featureNames[featureId];
        var fname = nk ? t(nk) : featureId;
        var desc = document.getElementById('upgrade-modal-desc');
        if (desc) desc.innerHTML = t('app.modal.body', { name: fname });
        modal.style.display = 'flex';
    }
}

window.closeUpgradeModal = function() {
    const modal = document.getElementById('upgrade-modal');
    if (modal) {
        modal.style.display = 'none';
    }
}

// Вызов обновления UI плана при старте (если нужно)
window.updatePlanUI = function() {
    if(typeof getCurrentPlan !== 'function') return;
    const plan = getCurrentPlan();
    
    // Обновить бейдж в сайдбаре
    const planNameSpan = document.getElementById('current-plan-name');
    if(planNameSpan && PLANS[plan]) {
        planNameSpan.textContent = t('plan.' + plan);
    }
    
    // Обновить кнопки тарифов в настройках
    document.querySelectorAll('.plan-btn').forEach(btn => {
        if(btn.dataset.plan === plan) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    // Блокировка/разблокировка пунктов меню
    document.querySelectorAll('[data-section]').forEach(item => {
        const sectionId = item.dataset.section;
        if(PLANS[plan] && PLANS[plan].features && !PLANS[plan].features.includes(sectionId)) {
            item.classList.add('locked');
            // Добавим замочек, если его нет
            if(!item.querySelector('.lock-icon')) {
                const lock = document.createElement('span');
                lock.className = 'lock-icon';
                lock.textContent = '🔒';
                lock.style.marginLeft = 'auto';
                item.appendChild(lock);
            }
        } else {
            item.classList.remove('locked');
            const lock = item.querySelector('.lock-icon');
            if(lock) lock.remove();
        }
    });
}

// ==========================================
// МОДУЛЬ: СКЛАД
// ==========================================

let showPurchasesOnly = false;

function initWarehouse() {
    renderWarehouse();
    
    const form = document.getElementById('warehouseForm');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('whName').value.trim();
            const qty = parseFloat(document.getElementById('whQty').value);
            const unit = document.getElementById('whUnit').value;
            const minQty = parseFloat(document.getElementById('whMin').value);
            
            if (!name || isNaN(qty) || isNaN(minQty)) return;
            
            const data = Storage.loadWarehouse();
            data.push({
                id: Date.now(),
                name, qty, unit, minQty
            });
            Storage.saveWarehouse(data);
            
            form.reset();
            form.style.display = 'none';
            renderWarehouse();
        });
    }
}

window.toggleWarehouseForm = function() {
    const form = document.getElementById('warehouseForm');
    if (form) form.style.display = form.style.display === 'none' ? 'block' : 'none';
};

window.togglePurchasesOnly = function() {
    showPurchasesOnly = !showPurchasesOnly;
    renderWarehouse();
};

function getStockStatus(item) {
    if (item.qty <= 0) return { label: '🔴 ' + t('stock.out'), class: 'stock-critical' };
    if (item.qty < item.minQty * 0.5) return { label: '🔴 ' + t('stock.critical'), class: 'stock-critical' };
    if (item.qty < item.minQty) return { label: '⚠️ ' + t('stock.low'), class: 'stock-warning' };
    return { label: '✅ ' + t('stock.ok'), class: 'stock-ok' };
}

window.deleteWarehouseItem = function(id) {
    if(!confirm(t('confirm.wh_del'))) return;
    let data = Storage.loadWarehouse();
    data = data.filter(item => item.id !== id);
    Storage.saveWarehouse(data);
    renderWarehouse();
};

function renderWarehouse() {
    const data = Storage.loadWarehouse();
    
    let criticalCount = 0;
    let toBuyCount = 0;
    
    const tbody = document.querySelector('#warehouseTable tbody');
    if (!tbody) return;
    
    let html = '';
    
    data.forEach(item => {
        const status = getStockStatus(item);
        if (status.class === 'stock-critical') criticalCount++;
        if (item.qty < item.minQty) toBuyCount++;
        
        if (showPurchasesOnly && item.qty >= item.minQty) return;
        
        html += `<tr class="${status.class}">
            <td>${item.name}</td>
            <td>${item.qty}</td>
            <td>${item.unit}</td>
            <td>${item.minQty}</td>
            <td>${status.label}</td>
            <td><button class="btn btn-secondary" style="padding: 4px 8px; font-size: 12px;" onclick="deleteWarehouseItem(${item.id})">${t('common.delete')}</button></td>
        </tr>`;
    });
    
    tbody.innerHTML = html;
    
    // Update KPIs
    const elTotal = document.getElementById('whTotalItems');
    const elLow = document.getElementById('whLowItems');
    const elBuy = document.getElementById('whToBuy');
    if (elTotal) elTotal.textContent = data.length;
    if (elLow) elLow.textContent = criticalCount;
    if (elBuy) elBuy.textContent = toBuyCount;
    
    // Update Dashboard Summary
    const opWhSum = document.getElementById('opWarehouseSum');
    if (opWhSum) opWhSum.innerHTML = `${data.length} <span style="font-size: 12px; color: ${criticalCount > 0 ? '#ef4444' : 'inherit'}">(${t('wh.crit_abbr', { n: criticalCount })})</span>`;
    
    // Update Dashboard Alert
    const alertBox = document.getElementById('warehouse-alert');
    const alertCount = document.getElementById('warehouse-alert-count');
    if (alertBox && alertCount) {
        if (criticalCount > 0) {
            alertCount.textContent = criticalCount;
            alertBox.style.display = 'flex';
        } else {
            alertBox.style.display = 'none';
        }
    }
}

// ==========================================
// МОДУЛЬ: АНАЛИТИКА МЕНЮ
// ==========================================

let menuChartInstance = null;

function initMenuAnalytics() {
    renderMenu();
    
    const form = document.getElementById('menuForm');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('menuName').value.trim();
            const price = parseFloat(document.getElementById('menuPrice').value);
            const foodCost = parseFloat(document.getElementById('menuCost').value);
            
            if (!name || isNaN(price) || isNaN(foodCost)) return;
            
            const data = Storage.loadMenu();
            data.push({
                id: Date.now(),
                name, price, foodCost
            });
            Storage.saveMenu(data);
            
            form.reset();
            form.style.display = 'none';
            renderMenu();
        });
    }
}

window.toggleMenuForm = function() {
    const form = document.getElementById('menuForm');
    if (form) form.style.display = form.style.display === 'none' ? 'block' : 'none';
};

window.sortMenuByMargin = function() {
    let data = Storage.loadMenu();
    data.sort((a, b) => (b.price - b.foodCost) - (a.price - a.foodCost));
    Storage.saveMenu(data);
    renderMenu();
};

function getMenuStatus(fcPerc) {
    if (fcPerc < 20) return { label: '💎 ' + t('menu.st.excellent'), color: '#10b981' };
    if (fcPerc <= 35) return { label: '✅ ' + t('menu.st.good'), color: '#3b82f6' };
    if (fcPerc <= 45) return { label: '⚠️ ' + t('menu.st.mid'), color: '#f59e0b' };
    return { label: '🔴 ' + t('menu.st.expensive'), color: '#ef4444' };
}

window.deleteMenuItem = function(id) {
    if(!confirm(t('confirm.menu_del'))) return;
    let data = Storage.loadMenu();
    data = data.filter(item => item.id !== id);
    Storage.saveMenu(data);
    renderMenu();
};

function renderMenu() {
    const data = Storage.loadMenu();
    const tbody = document.querySelector('#menuTable tbody');
    if (!tbody) return;
    
    let html = '';
    let badDishes = 0;
    
    let labels = [];
    let margins = [];
    let bgColors = [];
    
    let bestDish = null;
    let worstDish = null;
    
    data.forEach(item => {
        const margin = item.price - item.foodCost;
        const fcPerc = item.price > 0 ? (item.foodCost / item.price * 100).toFixed(1) : 0;
        const status = getMenuStatus(fcPerc);
        
        if (fcPerc > 45) badDishes++;
        
        if (!bestDish || margin > (bestDish.price - bestDish.foodCost)) bestDish = item;
        if (!worstDish || parseFloat(fcPerc) > parseFloat(worstDish.fcPerc)) worstDish = { ...item, fcPerc };
        
        labels.push(item.name);
        margins.push(margin);
        bgColors.push(status.color);
        
        html += `<tr>
            <td>${item.name}</td>
            <td>${formatSum(item.price)}</td>
            <td>${formatSum(item.foodCost)}</td>
            <td>${fcPerc}%</td>
            <td>${formatSum(margin)}</td>
            <td style="color: ${status.color}; font-weight: 600;">${status.label}</td>
        </tr>`;
    });
    
    tbody.innerHTML = html;
    
    // Insights
    const insight1 = document.getElementById('menuInsight1');
    const insight2 = document.getElementById('menuInsight2');
    
    if (insight1 && bestDish) {
        insight1.querySelector('.kpi-value').textContent = `${bestDish.name} (${formatSum(bestDish.price - bestDish.foodCost)} сум)`;
    }
    if (insight2 && worstDish) {
        insight2.querySelector('.kpi-value').textContent = `${worstDish.name} (FC ${worstDish.fcPerc}%)`;
    }
    
    // Dashboard Summary
    const opMenuSum = document.getElementById('opMenuSum');
    if (opMenuSum) opMenuSum.innerHTML = `${data.length} <span style="font-size: 12px; color: ${badDishes > 0 ? '#ef4444' : 'inherit'}">(${t('menu.loss_abbr', { n: badDishes })})</span>`;
    
    // Chart
    const ctx = document.getElementById('menuChart');
    if (ctx) {
        if (menuChartInstance) menuChartInstance.destroy();
        menuChartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: t('menu.chart_margin'),
                    data: margins,
                    backgroundColor: bgColors,
                    borderRadius: 4
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: { grid: { color: 'rgba(255,255,255,0.05)' } },
                    y: { grid: { display: false } }
                }
            }
        });
    }
}

// ==========================================
// МОДУЛЬ: СОТРУДНИКИ
// ==========================================

function initStaff() {
    renderStaff();
    
    const form = document.getElementById('staffForm');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('staffName').value.trim();
            const role = document.getElementById('staffRole').value;
            const salary = parseFloat(document.getElementById('staffSalaryVal').value);
            const type = document.getElementById('staffType').value;
            
            if (!name || isNaN(salary)) return;
            
            const data = Storage.loadStaff();
            data.push({
                id: Date.now(),
                name, role, salary, type
            });
            Storage.saveStaff(data);
            
            form.reset();
            form.style.display = 'none';
            renderStaff();
        });
    }
}

window.toggleStaffForm = function() {
    const form = document.getElementById('staffForm');
    if (form) form.style.display = form.style.display === 'none' ? 'block' : 'none';
};

window.deleteStaffItem = function(id) {
    if(!confirm(t('confirm.staff_del'))) return;
    let data = Storage.loadStaff();
    data = data.filter(item => item.id !== id);
    Storage.saveStaff(data);
    renderStaff();
};

function renderStaff() {
    const data = Storage.loadStaff();
    const tbody = document.querySelector('#staffTable tbody');
    if (!tbody) return;
    
    let html = '';
    let totalSalary = 0;
    
    data.forEach(item => {
        totalSalary += item.salary;
        html += `<tr>
            <td>${item.name}</td>
            <td>${item.role}</td>
            <td>${formatSum(item.salary)}</td>
            <td>${item.type}</td>
            <td><button class="btn btn-secondary" style="padding: 4px 8px; font-size: 12px;" onclick="deleteStaffItem(${item.id})">${t('common.delete')}</button></td>
        </tr>`;
    });
    
    tbody.innerHTML = html;
    
    // KPIs
    const avgSalary = data.length > 0 ? Math.round(totalSalary / data.length) : 0;
    
    const elTotal = document.getElementById('staffTotal');
    const elTotalSalary = document.getElementById('staffTotalSalary');
    const elAvgSalary = document.getElementById('staffAvgSalary');
    
    if (elTotal) elTotal.textContent = data.length;
    if (elTotalSalary) elTotalSalary.textContent = formatSum(totalSalary);
    if (elAvgSalary) elAvgSalary.textContent = formatSum(avgSalary);
    
    // Dashboard Summary
    const opStaffSum = document.getElementById('opStaffSum');
    if (opStaffSum) opStaffSum.innerHTML = `${data.length} <span style="font-size: 12px; color: var(--text-muted);">(${t('staff.fot_abbr', { s: formatSum(totalSalary) })})</span>`;
    
    // Taxes Calculation
    const inps = totalSalary * 0.01;
    const social = totalSalary * 0.12;
    const ndfl = totalSalary * 0.12;
    
    // In Uzbekistan, Social Tax is paid by employer ON TOP of the salary base
    const totalExpense = totalSalary + social;
    
    const elBase = document.getElementById('taxBaseSalary');
    const elInps = document.getElementById('taxInps');
    const elSocial = document.getElementById('taxSocial');
    const elNdfl = document.getElementById('taxNdfl');
    const elTotalExpense = document.getElementById('taxTotalExpense');
    
    if (elBase) elBase.textContent = formatSum(totalSalary) + ' сум';
    if (elInps) elInps.textContent = formatSum(inps) + ' сум';
    if (elSocial) elSocial.textContent = formatSum(social) + ' сум';
    if (elNdfl) elNdfl.textContent = formatSum(ndfl) + ' сум';
    if (elTotalExpense) elTotalExpense.textContent = formatSum(totalExpense) + ' сум';
}

window.syncSalaryToDataEntry = function() {
    const data = Storage.loadStaff();
    const totalSalary = data.reduce((sum, item) => sum + item.salary, 0);
    const socialTax = totalSalary * 0.12;
    const totalExpense = totalSalary + socialTax;
    
    const salaryInput = document.getElementById('salary');
    if (salaryInput) {
        salaryInput.value = totalExpense;
        alert(t('alert.salary_sync', { s: formatSum(totalExpense) }));
        showSection('data-input');
    }
};
