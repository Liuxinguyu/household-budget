# Household Ledger: $5,400/mo take-home, 8 sections, 40 November transactions, 4 live calculators

[![make.fun bounty](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![make.fun rank](https://make.fun/badge/best-household-budget-site-20261126-1457/liuxinguyu/household-budget/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![make.fun reward](https://make.fun/badge/best-household-budget-site-20261126-1457/liuxinguyu/household-budget/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)

A private, browser-based budget and transaction ledger seeded with a three-month example household. Built for the [make.fun household budget bounty](https://make.fun/bounty/best-household-budget-site-20261126-1457).

## Run locally

With Node.js 22.18 or later, run `node serve.ts` and open `http://127.0.0.1:8080`. The app uses plain HTML, CSS, and JavaScript modules with no build or install step. It loads all assets from the local server and stores your edits in the browser.

Generate the judging artifact with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Pages

| Route | What you can do |
| --- | --- |
| `#/` | Switch among September, October, and November 2026. Check cash, expenses, the savings rate, category spending, upcoming bills, allocation, and spending trends. |
| `#/budget` | Edit category envelopes for the selected month and compare planned amounts with recorded activity. |
| `#/tracker` | Search, filter, sort, or add expenses and savings transfers. The November example starts with 40 transactions. |
| `#/goals` | Check balances and contribution timelines for the emergency fund, vacation, car, and down payment. |
| `#/plan` | Calculate a 50/30/20 split, estimate debt payoff and interest, size an emergency fund, or test a different gross pay against the income ladder. |
| `#/compare` | Compare the example household with the U.S. income ladder (Census P60-286 Table A-1), see what each income rung could budget, compare September–November spending, and project a full year at November's pace. |
| `#/tips` | Use the example amounts to cut costs, fund uneven bills, and put a raise to work. |
| `#/sources` | Review the assumptions and formulas behind the budget, savings balances, and forecasts. |

## Data

The U.S. Census Bureau reports 2024 median household income of $83,730. The example uses $81,600 in gross pay. Illustrative annual withholding of $16,800 leaves $64,800, or $5,400 a month. The default plan assigns $2,700 to needs, $1,620 to wants, and $1,080 to savings. All ledger entries, bills, and opening savings balances are illustrative. [Income in the United States: 2024, P60-286](https://www.census.gov/library/publications/2025/demo/p60-286.html)

The comparison page uses the same report's Table A-1 household-income limits (10th $19,900; 20th $34,510; 30th $49,520; 40th $65,100; median $83,730; 60th $105,500; 70th $135,000; 80th $175,700; 90th $251,000; 95th $335,700). Percentiles between two published limits are interpolated in a straight line; the example's $81,600 sits at about the 49th percentile. Estimated take-home for other income rungs applies the example's 20.6% withholding rate and is labelled illustrative on the page.
