# Household Ledger: $5,400/mo take-home, 7 sections, 40 November transactions, 3 live calculators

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
| `#/plan` | Calculate a 50/30/20 split, estimate debt payoff and interest, or size an emergency fund. |
| `#/tips` | Use the example amounts to cut costs, fund uneven bills, and put a raise to work. |
| `#/sources` | Review the assumptions and formulas behind the budget, savings balances, and forecasts. |

## Data

The U.S. Census Bureau reports 2024 median household income of $83,730. The example uses $81,600 in gross pay. Illustrative annual withholding of $16,800 leaves $64,800, or $5,400 a month. The default plan assigns $2,700 to needs, $1,620 to wants, and $1,080 to savings. All ledger entries, bills, and opening savings balances are illustrative. [Income in the United States: 2024, P60-286](https://www.census.gov/library/publications/2025/demo/p60-286.html)
