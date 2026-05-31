function linearRegression(data) {
  const n = data.length;
  const sumX = data.reduce((s,_,i) => s+i, 0);
  const sumY = data.reduce((s,v) => s+v, 0);
  const sumXY = data.reduce((s,v,i) => s+i*v, 0);
  const sumX2 = data.reduce((s,_,i) => s+i*i, 0);
  const slope = (n*sumXY - sumX*sumY) / (n*sumX2 - sumX*sumX);
  const intercept = (sumY - slope*sumX) / n;
  return { slope, intercept };
}

function forecast(data, periods, growthRate) {
  const { slope, intercept } = linearRegression(data);
  return Array.from({length: periods}, (_,i) => {
    const base = intercept + slope * (data.length + i);
    return Math.max(0, base * Math.pow(1 + growthRate/100, i+1));
  });
}

let forecastChartInstance = null;

function fcT(key, opts) {
  if (typeof window.fsT === 'function') return window.fsT(key, opts || {});
  return key;
}

function fcMonthLabels() {
  var a = [];
  for (var i = 1; i <= 12; i++) a.push(fcT('months.short.' + i));
  return a;
}

function renderForecast(dataObj, periods, growthRate) {
  const profitMonthly = dataObj.revenueMonthly.map((rev, i) => rev - dataObj.expensesMonthly[i]);
  const forecastedData = forecast(profitMonthly, periods, growthRate);
  
  const historicalLabels = fcMonthLabels();
  const forecastLabels = Array.from({length: periods}, (_,i) => fcT('chart.month_plus', { n: i + 1 }));
  
  const allLabels = [...historicalLabels, ...forecastLabels];
  const histDataExt = [...profitMonthly, ...Array(periods).fill(null)];
  
  // Connect lines: the first forecast point starts from the last historical point
  const forecastDataExt = [...Array(11).fill(null), profitMonthly[11], ...forecastedData];

  if (forecastChartInstance) forecastChartInstance.destroy();
  forecastChartInstance = new Chart(document.getElementById('forecastChart'), {
      type: 'line',
      data: {
          labels: allLabels,
          datasets: [
              {
                  label: fcT('chart.hist_profit'),
                  data: histDataExt,
                  borderColor: '#38bdf8',
                  tension: 0.1
              },
              {
                  label: fcT('chart.forecast'),
                  data: forecastDataExt,
                  borderColor: '#10b981',
                  borderDash: [5, 5],
                  tension: 0.1
              }
          ]
      },
      options: { responsive: true }
  });
}
