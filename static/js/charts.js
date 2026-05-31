let lineChartInstance = null;
let barChartInstance = null;
let doughnutChartInstance = null;

function chartT(key) {
    if (typeof window.fsT === 'function') return window.fsT(key);
    return key;
}

function monthLabels() {
    var a = [];
    for (var i = 1; i <= 12; i++) a.push(chartT('months.short.' + i));
    return a;
}

function renderCharts(data) {
    const months = monthLabels();
    
    // Line Chart (Динамика прибыли)
    const profitMonthly = data.revenueMonthly.map((rev, i) => rev - data.expensesMonthly[i]);
    
    if (lineChartInstance) lineChartInstance.destroy();
    lineChartInstance = new Chart(document.getElementById('lineChart'), {
        type: 'line',
        data: {
            labels: months,
            datasets: [{
                label: chartT('chart.net_profit'),
                data: profitMonthly,
                borderColor: '#38bdf8',
                backgroundColor: 'rgba(56, 189, 248, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: { responsive: true, plugins: { legend: { display: false } } }
    });

    // Bar Chart (Выручка vs Расходы)
    const qRevenue = [
        data.revenueMonthly.slice(0,3).reduce((a,b)=>a+b,0),
        data.revenueMonthly.slice(3,6).reduce((a,b)=>a+b,0),
        data.revenueMonthly.slice(6,9).reduce((a,b)=>a+b,0),
        data.revenueMonthly.slice(9,12).reduce((a,b)=>a+b,0)
    ];
    const qExpenses = [
        data.expensesMonthly.slice(0,3).reduce((a,b)=>a+b,0),
        data.expensesMonthly.slice(3,6).reduce((a,b)=>a+b,0),
        data.expensesMonthly.slice(6,9).reduce((a,b)=>a+b,0),
        data.expensesMonthly.slice(9,12).reduce((a,b)=>a+b,0)
    ];

    if (barChartInstance) barChartInstance.destroy();
    barChartInstance = new Chart(document.getElementById('barChart'), {
        type: 'bar',
        data: {
            labels: ['Q1', 'Q2', 'Q3', 'Q4'],
            datasets: [
                { label: chartT('chart.revenue'), data: qRevenue, backgroundColor: '#2563eb' },
                { label: chartT('chart.expenses'), data: qExpenses, backgroundColor: '#ef4444' }
            ]
        },
        options: { responsive: true }
    });

    // Doughnut Chart (Структура расходов)
    const expenseData = [
        data.salary || 0,
        data.rent || 0,
        data.utilities || 0,
        data.materials || 0,
        data.transport || 0,
        data.advertising || 0,
        data.other || 0
    ];
    
    if (doughnutChartInstance) doughnutChartInstance.destroy();
    doughnutChartInstance = new Chart(document.getElementById('doughnutChart'), {
        type: 'doughnut',
        data: {
            labels: [chartT('doughnut.salary'), chartT('doughnut.rent'), chartT('doughnut.utils'), chartT('doughnut.materials'), chartT('doughnut.transport'), chartT('doughnut.ads'), chartT('doughnut.other')],
            datasets: [{
                data: expenseData,
                backgroundColor: ['#2563eb', '#38bdf8', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#64748b']
            }]
        },
        options: { responsive: true }
    });
}
