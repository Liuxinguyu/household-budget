import { profile, takeHome, categories, groups, months, bills, toolsDefaults, incomeLadder, ladderSource, ladderRungs, withholdingRate } from './data.js';

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', trailingZeroDisplay: 'stripIfInteger' });
export const money = value => currency.format(value);
export const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
export const sum = values => Math.round(values.reduce((total, value) => total + value, 0) * 100) / 100;
const percent = (value, total) => total ? value / total * 100 : 0;
const rate = value => value.toLocaleString('en-US', { maximumFractionDigits: 1 }) + '%';
const cap = value => Math.max(0, Math.min(100, value));
const active = (state, id) => state.transactions[state.month].filter(row => row.category === id);
const actual = (state, id) => sum(active(state, id).map(row => row.amount));
const plan = (state, category) => state.plans[state.month]?.[category.id] ?? category.plan;
const month = state => months.find(item => item.id === state.month);
const date = value => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(value));
const short = value => value.slice(0, 3);
const paths = [
  'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  'M4 5h16v15H4zM4 10h16M9 10v10M13 14h4M13 17h4',
  'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  'M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 8-8m-5 0h5v5',
  'M6 3h12v18H6zM9 7h6M9 12h1m4 0h1m-6 4h1m4 0h1',
  'M12 5v15M3 4c4-1 6 0 9 2 3-2 5-3 9-2v14c-4-1-6 0-9 2-3-2-5-3-9-2z',
  'M5 20v-8M12 20V5M19 20v-5M3 20h18',
  'M12 11v6m0-10v1M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
];
export const routes = [
  ['/', 'Overview'], ['/budget', 'Monthly budget'], ['/tracker', 'Transactions'],
  ['/goals', 'Savings goals'], ['/plan', 'Plan tools'], ['/compare', 'How you compare'],
  ['/tips', 'Money guide'], ['/sources', 'Sources & method'],
];

// Shared income math: estimated take-home applies the example household's
// withholding rate, and the percentile interpolates the published Census ladder.
export const takeHomeFor = gross => gross * (1 - withholdingRate) / 12;
export function percentileFor(gross) {
  if (gross < incomeLadder[0].limit) return 'below the 10th percentile';
  for (let index = 1; index < incomeLadder.length; index++) {
    const lower = incomeLadder[index - 1];
    const upper = incomeLadder[index];
    if (gross <= upper.limit) {
      const share = (gross - lower.limit) / (upper.limit - lower.limit);
      return 'about the ' + Math.round(lower.percentile + share * (upper.percentile - lower.percentile)) + 'th percentile';
    }
  }
  return 'above the 95th percentile';
}
export const navigation = route => routes.map(([path, label], index) =>
  `<a href="#${path}" ${route === path ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[index]}"/></svg><span>${label}</span></a>`).join('');

const monthPicker = state => `<label class="month-picker"><span>Budget month</span><select id="month">${months.slice().reverse().map(item => `<option value="${item.id}" ${item.id === state.month ? 'selected' : ''}>${item.name} 2026</option>`).join('')}</select></label>`;
const header = (title, description, state) => `<header class="page-head"><div><h1>${title}</h1><p>${description}</p></div>${state ? monthPicker(state) : ''}</header>`;
const cardHead = (title, detail, extra = '') => `<div class="card-head"><div><h2>${title}</h2><p>${detail}</p></div>${extra}</div>`;
const bar = (value, color, label) => `<div class="bar" role="meter" aria-label="${escape(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(cap(value))}"><i style="width:${cap(value)}%;background:${color}"></i></div>`;

export function breakdown(state) {
  return categories.map(category => ({ ...category, budgeted: plan(state, category), recorded: actual(state, category.id) }));
}

function splitChart(rows) {
  const values = groups.map((_, index) => sum(rows.filter(row => row.group === index).map(row => row.budgeted)));
  const total = sum(values);
  let offset = 0;
  const segments = values.map((value, index) => {
    const width = percent(value, total) * 4;
    const segment = `<rect x="${offset}" width="${width}" height="12" fill="${groups[index].color}"/>`;
    offset += width;
    return segment;
  });
  return `<svg class="split-svg" viewBox="0 0 400 12" role="img" aria-label="Planned allocation: ${values.map((v, i) => groups[i].name + ' ' + rate(percent(v, total))).join(', ')}"><rect width="400" height="12" fill="#e7ede5"/>${segments.join('')}</svg>
    <div class="split-labels">${values.map((value, index) => `<div><span><i class="dot" style="--dot:${groups[index].color}"></i>${groups[index].name}</span><strong>${money(value)}</strong><small>${rate(percent(value, total))} of plan · ${profile.allocation[index]}% target</small></div>`).join('')}</div>`;
}

function spendingChart(rows, total) {
  let offset = 0;
  const ranked = rows.filter(row => row.group < 2).sort((a, b) => b.recorded - a.recorded);
  const segments = ranked.map(row => {
    const length = percent(row.recorded, total);
    const segment = `<circle r="68" cx="90" cy="90" pathLength="100" stroke="${row.color}" stroke-dasharray="${length} ${100 - length}" stroke-dashoffset="${-offset}" transform="rotate(-90 90 90)"><title>${escape(row.name)}: ${money(row.recorded)}</title></circle>`;
    offset += length;
    return length ? segment : '';
  });
  return `<div class="spending-body"><svg viewBox="0 0 180 180" class="donut" role="img" aria-label="Expenses by category, ${money(total)} total"><g fill="none" stroke-width="21"><circle r="68" cx="90" cy="90" stroke="#edf0ea"/>${segments.join('')}</g><text x="90" y="90" class="donut-total">${money(total)}</text><text x="90" y="110" class="donut-label">TOTAL SPENT</text></svg>
  <div class="spend-legend">${ranked.map(row => `<div><i class="dot" style="--dot:${row.color}"></i><span>${row.name}</span><b>${money(row.recorded)}</b></div>`).join('')}</div></div>`;
}

function trendChart(state) {
  const totals = months.map(item => sum(state.transactions[item.id].filter(row => categories.find(category => category.id === row.category).group < 2).map(row => row.amount)));
  const ceiling = Math.max(1000, Math.ceil(Math.max(...totals) / 1000) * 1000);
  const plot = totals.map((total, index) => {
    const x = 93 + 131 * index;
    const height = total / ceiling * 91;
    return `<rect x="${x - 22}" y="${112 - height}" width="44" height="${height}" rx="4" fill="${months[index].id === state.month ? '#30745a' : '#b0c79d'}"/><text x="${x}" y="${106 - height}" text-anchor="middle">${money(total)}</text><text x="${x}" y="132" text-anchor="middle">${short(months[index].name)}</text>`;
  });
  return `<svg class="trend" viewBox="0 0 424 143" role="img" aria-label="September through November recorded expenses, in US dollars"><path d="M48 21H416M48 112H416" stroke="#dfe6dc"/><text x="0" y="25">${money(ceiling)}</text><text x="0" y="116">$0</text>${plot.join('')}</svg>`;
}

export function dashboard(state) {
  const rows = breakdown(state);
  const spent = sum(rows.filter(row => row.group < 2).map(row => row.recorded));
  const saved = sum(rows.filter(row => row.group === 2).map(row => row.recorded));
  const remaining = sum([takeHome, -spent, -saved]);
  const current = month(state);
  const upcoming = bills.filter(bill => bill.day > current.day && !state.transactions[state.month].some(row => row.date === `${state.month}-${bill.day}` && row.category === bill.category && row.merchant.toLowerCase() === bill.merchant.toLowerCase()));
  const alerts = rows.filter(row => row.recorded > row.budgeted);
  return `${header('Monthly overview', `Example household · ${current.name} 2026`, state)}
  <section class="summary" aria-label="Monthly snapshot">
    <div class="cash"><span class="metric-label">CASH REMAINING</span><strong>${money(remaining)}</strong><small>After expenses and savings transfers</small></div>
    <div class="metric"><span class="metric-label">TAKE-HOME PAY</span><strong>${money(takeHome)}</strong><small>Monthly after-tax estimate</small></div>
    <div class="metric"><span class="metric-label">SPENT SO FAR</span><strong>${money(spent)}</strong><small>Needs and wants recorded</small></div>
    <div class="metric"><span class="metric-label">SAVINGS RATE</span><strong>${rate(percent(saved, takeHome))}</strong><small>${money(saved)} transferred</small></div>
  </section>
  <div class="dashboard-grid">
    <section class="card spending">${cardHead('Where it went', 'Recorded expenses by category', '<a class="text-link" href="#/tracker">View ledger ↗</a>')}${spendingChart(rows, spent)}</section>
    <section class="card bills">${cardHead('Upcoming bills', upcoming.length ? money(sum(upcoming.map(bill => bill.amount))) + ' scheduled this month' : 'This month’s bill schedule')}
      ${upcoming.length ? upcoming.map(bill => `<div class="bill"><div class="calendar"><span>${short(current.name)}</span><b>${bill.day}</b></div><div><strong>${escape(bill.merchant)}</strong><small>${categories.find(category => category.id === bill.category).name}</small></div><b>${money(bill.amount)}</b></div>`).join('') : '<p class="empty">No scheduled bills left for this month.</p>'}
    </section>
    <section class="card allocation">${cardHead('50 / 30 / 20 plan', 'How the month’s budget is assigned', '<a class="text-link" href="#/budget">Edit plan ↗</a>')}${splitChart(rows)}</section>
    <section class="card alerts">${cardHead('Budget alerts', alerts.length ? 'Categories to review' : 'Your category check-in')}
      ${alerts.length ? alerts.map(row => `<a class="alert" href="#/budget"><span aria-hidden="true">!</span><div><strong>${row.name} is over budget</strong><small>${money(row.recorded - row.budgeted)} above the ${money(row.budgeted)} plan</small></div><b aria-hidden="true">↗</b></a>`).join('') : '<p class="empty">Every category is within its planned amount.</p>'}
    </section>
    <section class="card trend-card">${cardHead('Spending trend', 'Recorded expenses · November is month-to-date')}${trendChart(state)}</section>
  </div>`;
}

export function budget(state) {
  return `${header('Monthly budget', 'Adjust your envelopes and see the balance update as you type.', state)}
  <div class="budget-summary" id="budget-summary">${budgetSummary(state)}</div>
  <section class="card table-card"><div class="table-scroll"><table class="budget-table"><thead><tr><th scope="col">Category</th><th scope="col">Budgeted</th><th scope="col">Actual</th><th scope="col">Remaining</th><th scope="col">Used</th></tr></thead>
  ${groups.map((group, index) => `<tbody><tr class="group-row"><th colspan="5" scope="rowgroup"><i class="dot" style="--dot:${group.color}"></i>${group.name}<span id="group-${index}">${groupTotal(state, index)}</span></th></tr>
    ${breakdown(state).filter(row => row.group === index).map(row => `<tr><th scope="row">${row.name}</th><td><label class="money-input"><span aria-hidden="true">$</span><input type="number" min="0" max="10000000" step="0.01" inputmode="decimal" value="${row.budgeted}" data-budget="${row.id}" aria-label="${row.name} budget"></label></td><td>${money(row.recorded)}</td><td id="remain-${row.id}">${rowRemaining(row)}</td><td class="used" id="used-${row.id}">${rowUsed(row)}</td></tr>`).join('')}</tbody>`).join('')}
    <tfoot id="budget-totals">${budgetTotals(state)}</tfoot></table></div></section>`;
}
export function budgetSummary(state) {
  const total = sum(breakdown(state).map(row => row.budgeted));
  const balance = sum([takeHome, -total]);
  return `<div><span>Take-home pay</span><strong>${money(takeHome)}</strong></div><div><span>Assigned to categories</span><strong>${money(total)}</strong></div><div><span>${balance < 0 ? 'Overassigned' : 'Unassigned cash'}</span><strong class="${balance < 0 ? 'negative' : ''}">${money(Math.abs(balance))}</strong></div>`;
}
export const groupTotal = (state, index) => money(sum(breakdown(state).filter(row => row.group === index).map(row => row.budgeted))) + ' planned';
export const rowRemaining = row => `<strong class="${row.recorded > row.budgeted ? 'negative' : ''}">${money(sum([row.budgeted, -row.recorded]))}</strong>`;
export const rowUsed = row => {
  const value = row.budgeted ? percent(row.recorded, row.budgeted) : row.recorded ? 100 : 0;
  return `${bar(value, row.recorded > row.budgeted ? '#b95636' : groups[row.group].color, row.name + ' allocation used') }<small>${!row.budgeted && row.recorded ? 'Over plan' : rate(value)}</small>`;
};
export function budgetTotals(state) {
  const rows = breakdown(state);
  const planned = sum(rows.map(row => row.budgeted));
  const recorded = sum(rows.map(row => row.recorded));
  return `<tr><th scope="row">Month total</th><td>${money(planned)}</td><td>${money(recorded)}</td><td>${rowRemaining({ budgeted: planned, recorded })}</td><td>${planned ? rate(percent(recorded, planned)) : '—'}</td></tr>`;
}

const options = categories.map(category => `<option value="${category.id}">${category.name}</option>`).join('');
export function tracker(state) {
  return `${header('Transactions', 'Track purchases, bills and savings transfers in one place.', state)}
  <section class="card add-card">${cardHead('Record a transaction', 'Choose a category to update the monthly budget and overview.')}
  <form id="add" class="add-form">
    <label>Date<input name="date" type="date" required min="${state.month}-01" max="${state.month}-${new Date(2026, Number(state.month.slice(-2)), 0).getDate()}" value="${state.month}-${month(state).day}"></label>
    <label>Merchant or description<input name="merchant" required maxlength="80" placeholder="e.g. Pine Street Market"></label>
    <label>Category<select name="category" required>${options}</select></label>
    <label>Amount ($)<input name="amount" type="number" min="0.01" max="10000000" step="0.01" required inputmode="decimal" placeholder="0.00"></label>
    <button type="submit">+ Add transaction</button>
  </form><p id="add-status" class="form-status" role="status"></p></section>
  <section class="card table-card">
  <div class="tracker-tools"><label>Search ledger<input id="search" type="search" placeholder="Merchant or category"></label><label>Category<select id="filter"><option value="">All categories</option>${options}</select></label><label>Sort by<select id="sort"><option value="new">Newest first</option><option value="old">Oldest first</option><option value="high">Highest amount</option><option value="low">Lowest amount</option></select></label><strong id="count" aria-live="polite"></strong></div>
  <div class="table-scroll"><table class="transaction-table"><thead><tr><th scope="col">Date</th><th scope="col">Merchant</th><th scope="col">Category</th><th scope="col">Amount</th></tr></thead><tbody id="transactions"></tbody></table></div></section>`;
}
export function transactionRows(rows) {
  return rows.length ? rows.map(row => {
    const category = categories.find(item => item.id === row.category);
    return `<tr><td>${date(row.date)}</td><th scope="row">${escape(row.merchant)}</th><td><span class="tag" data-group="${category.group}">${category.name}</span></td><td>${money(row.amount)}</td></tr>`;
  }).join('') : '<tr><td colspan="4" class="empty">No transactions match. Try a different search or category.</td></tr>';
}

export function goals(state) {
  const goalRows = categories.filter(item => item.target).map(item => {
    const saved = sum([item.opening, ...months.filter(entry => entry.id <= state.month).map(entry => actual({ ...state, month: entry.id }, item.id))]);
    const monthly = plan(state, item);
    const left = Math.max(0, sum([item.target, -saved]));
    const monthsLeft = left === 0 ? 0 : monthly ? Math.ceil(Math.round(left * 100) / Math.round(monthly * 100)) : null;
    return { ...item, saved, left, monthly, monthsLeft };
  });
  return `${header('Savings goals', 'Four funds, each with its own balance and monthly transfer.', state)}
  <div class="two-column">${goalRows.map((goal, index) => `<section class="card goal">
  ${cardHead(goal.name, money(goal.target) + ' target', `<span class="tag">${rate(percent(goal.saved, goal.target))} funded</span>`)}
  <div class="goal-balance"><strong>${money(goal.saved)}</strong><small> saved</small></div>
  <svg viewBox="0 0 400 16" class="goal-svg" role="img" aria-label="${goal.name}: ${money(goal.saved)} of ${money(goal.target)} saved"><rect width="400" height="16" rx="8" fill="#ebefe8"/><rect width="${cap(percent(goal.saved, goal.target)) * 4}" height="16" rx="8" fill="${['#30745a','#bc663f','#729a70','#b59663'][index]}"/></svg>
  <div class="goal-detail"><div><small>Monthly transfer</small><b>${money(goal.monthly)}</b></div><div><small>Still needed</small><b>${money(goal.left)}</b></div><div><small>Time to goal</small><b>${goal.monthsLeft === null ? 'Set a transfer' : goal.monthsLeft === 0 ? 'Funded' : goal.monthsLeft + (goal.monthsLeft === 1 ? ' month' : ' months')}</b></div></div>
  <p class="note">${goal.left && goal.monthly ? `${goal.monthsLeft - 1} full transfers × ${money(goal.monthly)} + ${money(goal.left - (goal.monthsLeft - 1) * goal.monthly)} final transfer = ${money(goal.left)}.` : goal.left ? 'Set a monthly amount in the budget to estimate your timeline.' : 'Your balance has reached the target.'}</p></section>`).join('')}</div>`;
}

const numberField = (id, label, value, max = 10000000) => `<label>${label}<input type="number" id="${id}" min="0" max="${max}" step="0.01" inputmode="decimal" value="${value}"></label>`;
export function planning(state) {
  const essentials = sum(breakdown(state).filter(row => row.group === 0).map(row => row.budgeted));
  return `${header('Plan tools', 'Compare a new budget, estimate a payoff, or size a cash cushion.')}
  <div class="two-column calculators" id="calculators">
    <section class="card">${cardHead('50 / 30 / 20 calculator', 'Split monthly take-home pay across three envelopes.')}${numberField('income', 'Monthly take-home ($)', takeHome)}<div class="calculator-result" id="split-result" aria-live="polite"></div></section>
    <section class="card">${cardHead('Debt payoff calculator', 'Assumes a fixed APR, monthly compounding and no new charges.')}
      <div class="calc-fields">${numberField('debt', 'Balance ($)', toolsDefaults.debt)}${numberField('apr', 'APR (%)', toolsDefaults.apr, 100)}${numberField('payment', 'Monthly payment ($)', toolsDefaults.payment)}</div><div class="calculator-result" id="debt-result" aria-live="polite"></div></section>
    <section class="card">${cardHead('Emergency-fund planner', `Starts with ${month(state).name}’s planned needs.`)}<div class="calc-fields">${numberField('essentials', 'Monthly essentials ($)', essentials)}${numberField('coverage', 'Months of expenses', toolsDefaults.emergencyMonths, 120)}</div><div class="calculator-result" id="emergency-result" aria-live="polite"></div></section>
    <section class="card">${cardHead('What-if income calculator', 'Same 20.6% withholding assumption as the example; rank is interpolated from the Census ladder.')}
      <div class="calc-fields">${numberField('gross-pay', 'Gross annual pay ($)', profile.gross)}</div><div class="calculator-result" id="income-result" aria-live="polite"></div></section>
  </div>`;
}

export function compare(state) {
  const examplePercentile = percentileFor(profile.gross);
  const rungRows = ladderRungs.map(gross => {
    const monthly = takeHomeFor(gross);
    return { gross, monthly, needs: monthly * 0.5, wants: monthly * 0.3, savings: monthly * 0.2 };
  });
  const monthTotals = months.map(item => {
    const rows = state.transactions[item.id];
    const spent = sum(rows.filter(row => categories.find(category => category.id === row.category).group < 2).map(row => row.amount));
    const saved = sum(rows.filter(row => categories.find(category => category.id === row.category).group === 2).map(row => row.amount));
    return { ...item, spent, saved, cash: sum([takeHome, -spent, -saved]) };
  });
  const categoryMonth = (monthId, categoryId) => sum(state.transactions[monthId].filter(row => row.category === categoryId).map(row => row.amount));
  const yearEnd = categories.filter(item => item.target).map(item => ({
    ...item, projected: sum([item.opening, item.plan * 12]),
  }));
  const pace = groups.map((_, index) => sum(categories.filter(item => item.group === index).map(item => item.plan)));
  const emergency = categories.find(item => item.id === 'emergency');
  const emergencyShort = sum([emergency.target, -emergency.opening, -emergency.plan * 12]);
  return `${header('How you compare', 'The example household against the U.S. income ladder, its own three months, and a full year at November’s pace.')}
  <div class="compare-grid">
    <section class="card">${cardHead('U.S. household income ladder', ladderSource + ' · 2024 dollars')}
      <div class="table-scroll"><table><thead><tr><th scope="col">Percentile</th><th scope="col">Income at or below</th><th scope="col">Share</th></tr></thead><tbody>
      ${incomeLadder.map(row => `<tr class="${row.percentile === 50 ? 'highlight' : ''}"><th scope="row">${row.percentile}th</th><td>${money(row.limit)}</td><td>${row.percentile === 95 ? 'Top 5%' : 'Bottom ' + row.percentile + '%'}</td></tr>`).join('')}
      </tbody></table></div>
      <p class="callout">The example household earns <strong>${money(profile.gross)}</strong> gross — ${examplePercentile} (between the 40th-percentile limit of ${money(65100)} and the median of ${money(83730)}). The median row is highlighted.</p></section>
    <section class="card">${cardHead('What each rung could budget', 'Estimated monthly take-home at the example’s 20.6% withholding rate · 50 / 30 / 20 split')}
      <div class="table-scroll"><table><thead><tr><th scope="col">Gross pay</th><th scope="col">Take-home</th><th scope="col">Needs</th><th scope="col">Wants</th><th scope="col">Savings</th></tr></thead><tbody>
      ${rungRows.map(row => `<tr class="${row.gross === profile.benchmarkMedian ? 'highlight' : ''}"><th scope="row">${money(row.gross)}</th><td>${money(row.monthly)}</td><td>${money(row.needs)}</td><td>${money(row.wants)}</td><td>${money(row.savings)}</td></tr>`).join('')}
      </tbody></table></div>
      <p class="callout">Illustrative: the same ${rate(withholdingRate * 100)} withholding rate as the example household. Real take-home varies by filing status, location, payroll deductions and benefits. The median-income row is highlighted.</p></section>
  </div>
  <section class="card table-card compare-months"><div class="table-scroll"><table><thead><tr><th scope="col">Category</th><th scope="col">September</th><th scope="col">October</th><th scope="col">November</th></tr></thead><tbody>
    ${categories.map(category => `<tr><th scope="row">${category.name}</th>${months.map(item => `<td>${money(categoryMonth(item.id, category.id))}</td>`).join('')}</tr>`).join('')}
  </tbody><tfoot><tr><th scope="row">Spent (needs + wants)</th>${monthTotals.map(item => `<td>${money(item.spent)}</td>`).join('')}</tr>
  <tr><th scope="row">Saved</th>${monthTotals.map(item => `<td>${money(item.saved)}</td>`).join('')}</tr>
  <tr><th scope="row">Cash remaining</th>${monthTotals.map(item => `<td>${money(item.cash)}</td>`).join('')}</tr></tfoot></table></div></section>
  <section class="card">${cardHead('A full year at November’s pace', 'Planned monthly amounts × 12, and each goal’s projected year-end balance at its current transfer.')}
  <div class="table-scroll"><table><thead><tr><th scope="col">Goal</th><th scope="col">Target</th><th scope="col">Projected Dec 31, 2026</th><th scope="col">Still to go then</th></tr></thead><tbody>
  ${yearEnd.map(goal => `<tr><th scope="row">${goal.name}</th><td>${money(goal.target)}</td><td>${money(goal.projected)}</td><td>${money(Math.max(0, sum([goal.target, -goal.projected])))}</td></tr>`).join('')}
  </tbody></table></div>
  <p class="callout">At the planned pace the household saves <strong>${money(pace[2] * 12)}</strong> in a year (${money(pace[0] * 12)} needs + ${money(pace[1] * 12)} wants + ${money(pace[2] * 12)} savings = ${money(takeHome * 12)} take-home). The vacation fund reaches its target before year-end; the emergency fund would still need ${money(emergencyShort)} after December.</p></section>`;
}

export function tips() {
  return `${header('Money guide', 'Small decisions you can put into this month’s plan.')}
  <div class="two-column"><section class="card guide">${cardHead('Find room in each category', 'Monthly amounts from the example plan.')}${categories.map(item => `<div><h3>${item.name} · ${money(item.plan)}</h3><p>${item.tip}</p></div>`).join('')}</section>
  <div class="stack"><section class="card">${cardHead('Pay yourself first', 'Set the order on payday.')}<ol><li>Keep ${money(sum(categories.filter(item => item.group === 0).map(item => item.plan)))} available for essential bills and purchases.</li><li>Schedule all four savings transfers, ${money(sum(categories.filter(item => item.group === 2).map(item => item.plan)))} combined.</li><li>Give the remaining ${money(sum(categories.filter(item => item.group === 1).map(item => item.plan)))} a job across the wants envelopes.</li></ol></section>
  <section class="card">${cardHead('Plan for irregular bills', 'Use a dedicated envelope for each known cost.')}<p>Divide the bill by the paydays left before it comes due. The ${money(categories.find(item => item.id === 'vacation').plan)} vacation transfer is one example. Keep the money in the fund until you book.</p></section>
  <section class="card">${cardHead('Give a raise a job', 'Start with the change in take-home pay.')}<p>With a ${money(toolsDefaults.raise)} monthly raise, send ${money(toolsDefaults.raiseToSavings)} to the car fund and keep ${money(toolsDefaults.raise - toolsDefaults.raiseToSavings)} for rising bills. The car transfer rises to ${money(categories.find(item => item.id === 'car').plan + toolsDefaults.raiseToSavings)} per month.</p></section></div></div>`;
}

export function sources() {
  return `${header('Sources & method', 'The assumptions, formulas and limits behind the ledger.')}
  <div class="two-column"><section class="card">${cardHead('From gross pay to take-home', 'U.S. median household income · ' + profile.benchmarkYear)}
  <p>${profile.source} reports median household income of <strong>${money(profile.benchmarkMedian)}</strong>. This example uses <strong>${money(profile.gross)}</strong> in gross pay and assumes <strong>${money(profile.withholding)}</strong> in annual tax and payroll withholding.</p>
  <div class="formula">(${money(profile.gross)} − ${money(profile.withholding)}) ÷ 12 = <strong>${money(takeHome)} per month</strong></div><p>Actual take-home depends on filing status, location, payroll deductions and benefits.</p></section>
  <section class="card">${cardHead('How the plan adds up', 'Defaults for each example month')}
  <p>${groups.map((group, index) => `${group.name} ${money(takeHome * profile.allocation[index] / 100)} (${profile.allocation[index]}%)`).join(' + ')} = ${money(takeHome)} (100%). The 50 / 30 / 20 rule is a planning guideline.</p><p>Cash remaining equals take-home minus recorded expenses and savings transfers. Savings rate divides recorded transfers by take-home. An upcoming bill is counted after you record it.</p></section>
  <section class="card">${cardHead('What’s illustrative', 'September through November 2026')}
  <p>Merchants, expenses, bills, withholding and opening savings balances are sample household records. September and October are closed. November starts with a ledger through Nov 24 and three bills still scheduled. New entries count immediately in their selected month.</p><p>Each month has its own editable budget. Added transactions and edits are stored in this browser when local storage is available.</p></section>
  <section class="card">${cardHead('How forecasts work', 'Savings goals and calculators')}
  <p>Saved balances equal opening balances plus transfers through the selected month. Months to goal rounds up the gap divided by the planned monthly transfer. The last transfer can be smaller.</p><p>Debt interest accrues at APR ÷ 12 on the unpaid balance before each monthly payment. The last payment is capped at what is owed. The emergency target is planned monthly essentials times months of coverage.</p></section>
  <section class="card">${cardHead('Where the income ladder comes from', ladderSource + ' · 2024 dollars')}
  <p>The comparison page’s percentile limits are the Census Bureau’s published Table A-1 limits: 10th ${money(19900)}, 20th ${money(34510)}, 30th ${money(49520)}, 40th ${money(65100)}, median ${money(83730)}, 60th ${money(105500)}, 70th ${money(135000)}, 80th ${money(175700)}, 90th ${money(251000)}, 95th ${money(335700)}.</p><p>A percentile between two published limits is interpolated in a straight line; the example’s ${money(profile.gross)} sits about 49% of the way from the 40th to the 50th limit. Estimated take-home on that page applies the example’s ${rate(withholdingRate * 100)} withholding rate to each rung’s gross pay, so it is illustrative, not a tax calculation.</p></section></div>`;
}
