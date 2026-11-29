import { categories, defaultTransactions, groups, months, profile } from './data.js';
import {
  breakdown, budget, budgetSummary, budgetTotals, compare, dashboard, goals, groupTotal, money,
  navigation, percentileFor, planning, routes, rowRemaining, rowUsed, sources, sum, takeHomeFor, tips, tracker, transactionRows,
} from './views.js';

const storageKey = 'household-ledger-v1';
const state = { month: months.at(-1).id, plans: {}, transactions: structuredClone(defaultTransactions) };
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && months.some(month => month.id === saved.month)) Object.assign(state, saved);
} catch {
  // The example remains usable when storage is unavailable.
}
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Keep changes active for this page session.
  }
}

const main = document.querySelector('main');
const nav = document.querySelector('#nav');
const byId = id => document.getElementById(id);
const views = { '/': dashboard, '/budget': budget, '/tracker': tracker, '/goals': goals, '/plan': planning, '/compare': compare, '/tips': tips, '/sources': sources };

function render(focus = false) {
  const requested = location.hash.slice(1);
  const route = routes.some(([path]) => path === requested) ? requested : '/';
  nav.innerHTML = navigation(route);
  main.innerHTML = views[route](state);
  document.title = routes.find(([path]) => path === route)[1] + ' · Household Ledger';
  if (route === '/tracker') updateTracker();
  if (route === '/plan') updateCalculators();
  if (focus) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
}

function updateTracker() {
  const filter = byId('filter').value;
  const query = byId('search').value.trim().toLowerCase();
  const sort = byId('sort').value;
  const all = state.transactions[state.month];
  const newest = (a, b) => b.date.localeCompare(a.date) || b.id - a.id;
  const sorters = {
    new: newest,
    old: (a, b) => newest(b, a),
    high: (a, b) => b.amount - a.amount || newest(a, b),
    low: (a, b) => a.amount - b.amount || newest(a, b),
  };
  const rows = all.filter(row => {
    const category = categories.find(item => item.id === row.category);
    return (!filter || filter === row.category) && (row.merchant + ' ' + category.name).toLowerCase().includes(query);
  }).sort(sorters[sort]);
  byId('transactions').innerHTML = transactionRows(rows);
  byId('count').textContent = rows.length === all.length ? `${all.length} transactions` : `${rows.length} of ${all.length} transactions`;
}

function payoff(balance, apr, payment) {
  if (!balance) return 'Balance already paid off.';
  const interestRate = apr / 1200;
  if (payment <= balance * interestRate) return `Pay more than ${money(balance * interestRate)} per month to reduce the balance.`;
  const duration = interestRate ? -Math.log1p(-balance * interestRate / payment) / Math.log1p(interestRate) : balance / payment;
  const periods = Math.max(1, Math.ceil(duration - 1e-10));
  const finalPayment = interestRate
    ? -payment * Math.expm1(-(duration - periods + 1) * Math.log1p(interestRate)) * (1 + interestRate) / interestRate
    : balance - payment * (periods - 1);
  const interest = Math.max(0, (periods - 1) * payment + finalPayment - balance);
  return `<strong>${periods.toLocaleString('en-US')} ${periods === 1 ? 'month' : 'months'}</strong><span>${money(interest)} total interest</span>`;
}

function updateCalculators() {
  function result(id, fields, format) {
    const inputs = fields.map(byId);
    const valid = inputs.every(input => input.value !== '' && input.validity.valid);
    byId(id).innerHTML = valid ? format(...inputs.map(input => input.valueAsNumber)) : 'Enter a valid amount in each field.';
  }
  result('split-result', ['income'], income => {
    const cents = Math.round(income * 100);
    const allocations = profile.allocation.map(value => Math.floor(cents * value / 100));
    const remainders = profile.allocation.map((value, index) => ({ index, amount: cents * value % 100 })).sort((a, b) => b.amount - a.amount);
    remainders.slice(0, cents - sum(allocations)).forEach(({ index }) => allocations[index]++);
    return `<div class="result-split">${allocations.map((amount, index) => `<div><span>${groups[index].name} · ${profile.allocation[index]}%</span><b>${money(amount / 100)}</b></div>`).join('')}</div>`;
  });
  result('debt-result', ['debt', 'apr', 'payment'], payoff);
  result('emergency-result', ['essentials', 'coverage'], (essentials, coverage) => `<strong>${money(essentials * coverage)}</strong><span>Cash cushion target</span>`);
  result('income-result', ['gross-pay'], gross => {
    const monthly = takeHomeFor(gross);
    const split = profile.allocation.map(value => monthly * value / 100);
    return `<div class="result-split">${split.map((amount, index) => `<div><span>${groups[index].name} · ${profile.allocation[index]}%</span><b>${money(amount)}</b></div>`).join('')}</div><strong>${money(monthly)} / month take-home</strong><span>${percentileFor(gross)} in the U.S. (Census P60-286 ladder)</span>`;
  });
}

main.addEventListener('input', ({ target }) => {
  if (target.id === 'search') updateTracker();
  if (target.closest('#calculators')) updateCalculators();
  const id = target.dataset.budget;
  if (!id || !target.validity.valid || target.value === '') return;
  (state.plans[state.month] ??= {})[id] = target.valueAsNumber;
  save();
  const row = breakdown(state).find(category => category.id === id);
  byId('budget-summary').innerHTML = budgetSummary(state);
  byId('budget-totals').innerHTML = budgetTotals(state);
  byId('group-' + row.group).textContent = groupTotal(state, row.group);
  byId('remain-' + id).innerHTML = rowRemaining(row);
  byId('used-' + id).innerHTML = rowUsed(row);
});

main.addEventListener('change', ({ target }) => {
  if (target.id === 'month') {
    state.month = target.value;
    save();
    render();
    byId('month').focus();
  }
  if (target.id === 'filter' || target.id === 'sort') updateTracker();
  if (target.dataset.budget && (!target.validity.valid || target.value === '')) {
    target.value = breakdown(state).find(row => row.id === target.dataset.budget).budgeted;
  }
});

main.addEventListener('submit', event => {
  if (event.target.id !== 'add') return;
  event.preventDefault();
  const form = event.target;
  const fields = new FormData(form);
  const merchant = fields.get('merchant').trim();
  const status = byId('add-status');
  if (!merchant) {
    status.textContent = 'Enter a merchant or description.';
    form.elements.merchant.focus();
    return;
  }
  const rows = state.transactions[state.month];
  const transaction = {
    id: rows.reduce((max, row) => Math.max(max, row.id), -1) + 1,
    date: fields.get('date'), merchant, category: fields.get('category'), amount: Number(fields.get('amount')),
  };
  rows.push(transaction);
  save();
  form.elements.merchant.value = '';
  form.elements.amount.value = '';
  byId('filter').value = '';
  byId('search').value = '';
  updateTracker();
  status.textContent = `Added ${merchant} · ${money(transaction.amount)}.`;
  form.elements.merchant.focus();
});

document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
});
window.addEventListener('hashchange', () => render(true));
render();
