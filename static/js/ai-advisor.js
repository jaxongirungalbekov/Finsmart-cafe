function formatNum(num) {
  const loc = typeof window.fsLocale === 'function' ? window.fsLocale() : 'ru-RU';
  return new Intl.NumberFormat(loc).format(num);
}

function calculateProfitability(data) {
  const revenue = data.revenue || 0;
  const totalExpenses = (data.foodCost||0) + (data.salary||0) + (data.rent||0) + 
                        (data.utilities||0) + (data.transport||0) + (data.advertising||0) + 
                        (data.maintenance||0) + (data.other||0) + (data.taxes||0);
  const netProfit = revenue - totalExpenses + (data.otherIncome||0);
  return revenue > 0 ? (netProfit / revenue * 100).toFixed(1) : 0;
}

function generateInsights(data) {
  const insightsContainer = document.getElementById('aiInsights');
  if (!insightsContainer) return;
  if (!data) data = Storage.loadOrDemo();

  const revenue = data.revenue || 0;
  const foodCostPerc = revenue > 0 ? ((data.foodCost||0) / revenue * 100).toFixed(1) : 0;
  const profitability = calculateProfitability(data);
  const payrollShare = revenue > 0 ? ((data.salary||0) / revenue * 100).toFixed(1) : 0;

  const cards = [];
  if (foodCostPerc > 35) {
    cards.push({ text: `Food Cost высокий: ${foodCostPerc}%. Рекомендуется оптимизировать закупки и меню.`, color: 'warning' });
  } else {
    cards.push({ text: `Food Cost ${foodCostPerc}%. Уровень в пределах нормы.`, color: 'success' });
  }
  if (profitability < 10) {
    cards.push({ text: `Рентабельность ${profitability}%. Нужно усилить контроль над расходами.`, color: 'warning' });
  } else {
    cards.push({ text: `Рентабельность ${profitability}%. Хороший результат.`, color: 'success' });
  }
  if (payrollShare > 30) {
    cards.push({ text: `ФОТ ${payrollShare}%. Проверьте эффективность штатной численности.`, color: 'warning' });
  } else {
    cards.push({ text: `ФОТ ${payrollShare}%. Нагрузка на персонал в норме.`, color: 'success' });
  }

  insightsContainer.innerHTML = cards.map(card => {
    const color = card.color === 'warning' ? '#f59e0b' : '#10b981';
    return `<div class="insight-card" style="border-left-color: ${color};">${card.text}</div>`;
  }).join('');
}

function getChatHistory() {
  try {
    return JSON.parse(localStorage.getItem('finsmart_ai_history') || '[]');
  } catch (e) {
    return [];
  }
}

function saveChatHistory(history) {
  localStorage.setItem('finsmart_ai_history', JSON.stringify(history.slice(-40)));
}

function addChatMessage(role, text, meta) {
  const chatMessages = document.getElementById('chatMessages');
  if (!chatMessages) return null;

  const message = document.createElement('div');
  message.className = 'message ' + role;

  if (meta && meta.label) {
    const label = document.createElement('div');
    label.className = 'message-label';
    label.textContent = meta.label;
    message.appendChild(label);
  }

  const body = document.createElement('div');
  body.textContent = text;
  message.appendChild(body);

  if (meta && meta.timestamp) {
    const time = document.createElement('span');
    time.className = 'message-meta';
    time.textContent = meta.timestamp;
    message.appendChild(time);
  }

  if (meta && Array.isArray(meta.followUps) && meta.followUps.length) {
    const followups = document.createElement('div');
    followups.className = 'message-followups';
    meta.followUps.forEach(item => {
      const pill = document.createElement('span');
      pill.className = 'followup-pill';
      pill.textContent = item.label;
      pill.addEventListener('click', () => handleUserMessage(item.question, meta.data));
      followups.appendChild(pill);
    });
    message.appendChild(followups);
  }

  chatMessages.appendChild(message);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return message;
}

function renderHistory() {
  const chatMessages = document.getElementById('chatMessages');
  if (!chatMessages) return;
  const history = getChatHistory();
  chatMessages.innerHTML = '';
  if (history.length === 0) {
    addChatMessage('ai', 'Привет! Я твой виртуальный финансовый помощник. Задай мне вопрос или выбери одну из подсказок.', {
      label: 'Помощник',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
    return;
  }
  history.forEach(item => {
    addChatMessage(item.role, item.text, {
      label: item.role === 'ai' ? 'AI' : 'Вы',
      timestamp: item.time ? new Date(item.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''
    });
  });
}

function setChatStatus(text) {
  const status = document.getElementById('chatStatus');
  if (status) status.textContent = text;
}

function clearFollowUps() {
  const container = document.getElementById('chatFollowUps');
  if (container) container.innerHTML = '';
}

function renderFollowUps(followUps, data) {
  const container = document.getElementById('chatFollowUps');
  if (!container) return;
  container.innerHTML = '';
  followUps.forEach(item => {
    const pill = document.createElement('span');
    pill.className = 'followup-pill';
    pill.textContent = item.label;
    pill.addEventListener('click', () => handleUserMessage(item.question, data));
    container.appendChild(pill);
  });
}

function createTypingBubble() {
  const chatMessages = document.getElementById('chatMessages');
  if (!chatMessages) return null;
  const bubble = document.createElement('div');
  bubble.className = 'message ai typing';
  bubble.textContent = 'AI анализирует данные...';
  chatMessages.appendChild(bubble);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return bubble;
}

function handleUserMessage(question, data) {
  if (!question || !question.trim()) return;
  const value = question.trim();
  const timestamp = new Date().toISOString();
  addChatMessage('user', value, { timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });

  const history = getChatHistory();
  history.push({ role: 'user', text: value, time: timestamp });
  saveChatHistory(history);

  clearFollowUps();
  setChatStatus('AI анализирует данные...');
  const typingBubble = createTypingBubble();

  const reply = getAIResponsePayload(value, data || Storage.loadOrDemo());
  const duration = 800 + Math.min(reply.text.length * 12, 1100);

  setTimeout(() => {
    if (typingBubble) typingBubble.remove();
    addChatMessage('ai', reply.text, {
      label: reply.title,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      followUps: reply.followUps,
      data
    });
    const history2 = getChatHistory();
    history2.push({ role: 'ai', text: reply.text, time: new Date().toISOString() });
    saveChatHistory(history2);
    renderFollowUps(reply.followUps, data || Storage.loadOrDemo());
    setChatStatus('Готов к новым вопросам.');
  }, duration);
}

function initQuickActions(data) {
  const container = document.getElementById('aiQuickActions');
  if (!container) return;
  container.querySelectorAll('.quick-action-card').forEach(card => {
    card.onclick = () => handleUserMessage(card.dataset.question, data);
  });
}

function initChat(data) {
  const btnSend = document.getElementById('btnSendChat');
  const chatInput = document.getElementById('chatInput');
  const chatMessages = document.getElementById('chatMessages');
  if (!btnSend || !chatInput || !chatMessages) return;

  renderHistory();
  initQuickActions(data);
  clearFollowUps();
  setChatStatus('Готов к вопросам.');

  btnSend.onclick = () => handleUserMessage(chatInput.value, data);
  chatInput.onkeydown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleUserMessage(chatInput.value, data);
    }
  };
}

function getAIResponsePayload(question, data) {
  const lower = question.toLowerCase();
  const revenue = data.revenue || 0;
  const foodCost = data.foodCost || 0;
  const salary = data.salary || 0;
  const rent = data.rent || 0;
  const utilities = data.utilities || 0;
  const transport = data.transport || 0;
  const advertising = data.advertising || 0;
  const maintenance = data.maintenance || 0;
  const other = data.other || 0;
  const taxes = data.taxes || 0;
  const otherIncome = data.otherIncome || 0;

  const expenses = foodCost + salary + rent + utilities + transport + advertising + maintenance + other + taxes;
  const netProfit = revenue - expenses + otherIncome;
  const profitability = revenue > 0 ? (netProfit / revenue * 100).toFixed(1) : 0;
  const foodCostPerc = revenue > 0 ? (foodCost / revenue * 100).toFixed(1) : 0;
  const payrollShare = revenue > 0 ? (salary / revenue * 100).toFixed(1) : 0;
  const rentShare = revenue > 0 ? (rent / revenue * 100).toFixed(1) : 0;

  const expenseItems = [
    { name: 'Food Cost', value: foodCost },
    { name: 'Зарплата', value: salary },
    { name: 'Аренда', value: rent },
    { name: 'Коммунальные', value: utilities },
    { name: 'Реклама', value: advertising }
  ];
  expenseItems.sort((a, b) => b.value - a.value);
  const topExpense = expenseItems[0] || { name: 'Расходы', value: 0 };

  const usnTax = revenue * 0.04;
  const expensesBeforeTax = expenses - taxes;
  const profitBeforeTax = revenue - expensesBeforeTax + otherIncome;
  const npTax = profitBeforeTax > 0 ? profitBeforeTax * 0.15 : 0;

  const followUps = [
    { label: 'Показать прогноз?', question: 'Какой прогноз на следующий месяц?' },
    { label: 'Как уменьшить расходы?', question: 'Как уменьшить расходы?' },
    { label: 'Сравнить с прошлым месяцем?', question: 'Сравнить с прошлым месяцем' }
  ];

  if (lower.includes('food cost') || lower.includes('продукт') || lower.includes('закуп')) {
    const text = foodCostPerc > 35
      ? `Food Cost слишком высокий (${foodCostPerc}%). Рекомендуется пересмотреть поставщиков, уменьшить списания и оптимизировать меню.`
      : `Food Cost на уровне ${foodCostPerc}%. Следите за динамикой, чтобы не допустить роста выше 35%.`;
    return { title: 'Совет', text, type: 'warning', followUps };
  }

  if (lower.includes('прибыль') || lower.includes('маржа') || lower.includes('profit')) {
    const text = profitability >= 10
      ? `Прибыльность ${profitability}%. Поддерживайте маржу, повышая средний чек и контролируя переменные расходы.`
      : `Прибыльность низкая (${profitability}%). Снизьте Food Cost, оптимизируйте персонал и проверьте арендные платежи.`;
    return { title: 'Аналитика прибыли', text, type: 'analytics', followUps };
  }

  if (lower.includes('налог') || lower.includes('усн') || lower.includes('ндс')) {
    const better = usnTax < npTax ? 'УСН' : 'Налог на прибыль';
    const text = `При текущей выручке ${formatNum(revenue)} сум выгоднее использовать ${better}. Сравните фактические расходы и расчет налога.`;
    return { title: 'Налоговый совет', text, type: 'recommendation', followUps };
  }

  if (lower.includes('прогноз') || lower.includes('следующий месяц')) {
    const text = `Ожидаемый прогноз на следующий месяц зависит от контроля Food Cost и выручки. Текущий уровень прибыли ${profitability}%, а средний чек ${formatNum(data.averageCheck || 0)} сум.`;
    return { title: 'Прогноз', text, type: 'forecast', followUps };
  }

  if (lower.includes('расход') || lower.includes('затрат') || lower.includes('самые большие')) {
    const text = `Самый крупный расход сейчас — ${topExpense.name} (${formatNum(topExpense.value)} сум). Пересмотрите меню и закупки для снижения этой статьи.`;
    return { title: 'Расходы', text, type: 'analytics', followUps };
  }

  if (lower.includes('сотруд') || lower.includes('найм') || lower.includes('штат')) {
    const text = payrollShare > 30
      ? `ФОТ занимает ${payrollShare}% выручки, это высокий уровень. Проведите оптимизацию графиков и рассчитайте нагрузку.`
      : `ФОТ составляет ${payrollShare}% выручки. Новые сотрудники нужны только при росте выручки и загрузке.`;
    return { title: 'Персонал', text, type: 'recommendation', followUps };
  }

  if (lower.includes('kpi') || lower.includes('показат') || lower.includes('плох')) {
    const weak = [];
    if (foodCostPerc > 35) weak.push(`Food Cost ${foodCostPerc}%`);
    if (profitability < 10) weak.push(`рентабельность ${profitability}%`);
    if (rentShare > 15) weak.push(`аренда ${rentShare}%`);
    const text = weak.length > 0 ? `Проблемные KPI: ${weak.join('; ')}.` : `Ваши KPI выглядят стабильно. Продолжайте контролировать расходы и выручку.`;
    return { title: 'KPI insights', text, type: 'kpi', followUps };
  }

  if (lower.includes('слабые') || lower.includes('анализ')) {
    const highlights = [];
    if (foodCostPerc > 35) highlights.push(`Food Cost высокий (${foodCostPerc}%)`);
    if (profitability < 10) highlights.push(`рентабельность низкая (${profitability}%)`);
    if (payrollShare > 30) highlights.push(`ФОТ высокий (${payrollShare}%)`);
    const text = highlights.length > 0
      ? `Слабые места: ${highlights.join('; ')}. Настройте меню и оптимизируйте закупки.`
      : `Сильные стороны: стабильная выручка и контролируемые расходы.`;
    return { title: 'Финансовый анализ', text, type: 'analytics', followUps };
  }

  return {
    title: 'Анализ данных',
    text: `Текущие показатели: выручка ${formatNum(revenue)} сум, прибыльность ${profitability}%, Food Cost ${foodCostPerc}%. Задайте вопрос о конкретной области.`,
    type: 'analysis',
    followUps
  };
}
