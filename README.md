# Ask My Data

A small sales analyst that asks which number you mean before calculating it. See the metric, date range, scope and parameterized SQL behind each answer.

**[Live demo](https://panglezym.github.io/ask-my-data/)** · [Download offline](https://github.com/panglezym/ask-my-data/releases/download/v0.1.1/ask-my-data.html) · [Sample orders](examples/orders.csv)

![Net sales by region with a transparent query plan](docs/preview.png)

## Ask a question

Select **Sales last month**. The same fictional November orders yield three legitimate answers.

| Basis | Calculation | USD |
| --- | --- | ---: |
| Order value | Amount ordered | 21,600 |
| Payments | Amount paid | 19,800 |
| Net sales | 19,800 paid less 2,500 refunded | 17,300 |

Try **North payments last month**, **Net sales in 2026-10** or **Order value this month**. Switch to the North manager role to restrict the result to North. The November net total becomes $10,600. Missing periods return no data. A fully refunded order can return zero.

## Verify in SQLite

Use Node.js 24+ with the built-in SQLite module. No packages or network access are required.

~~~sh
node cli.js examples/orders.csv "Sales last month"
node cli.js examples/orders.csv "Sales last month" analyst net
node cli.js examples/orders.csv "Net sales last month" north
node --test tests/*.test.js
~~~

The CLI selects from allowlisted expressions and binds dates and regions as parameters. It loads scoped rows into a fresh in-memory database, enables SQLite query-only mode, runs the plan, then checks the group totals against the browser evaluator. The CLI exits with 2 for clarification and 1 for invalid input. Each query runs locally. The browser uses JavaScript to evaluate the same plan and displays the SQL for inspection.

## Input contract

Supply a simple CSV with the exact header from [the sample](examples/orders.csv), one row per unique order ID and no quoted fields. Use ISO order dates in 2000–2099, North or West, and whole USD amounts up to nine digits with refund ≤ paid ≤ ordered. The browser accepts up to 10,000 rows and 1 MiB. All activity is attributed to the order month. Relative dates use the latest date in the full dataset. A partial month may be incomplete.

This is a constrained English query engine. It handles one month, one sales basis and an optional region. It does not send data to a model, accept arbitrary SQL or connect to production systems. Roles simulate access policies for a person who already possesses the CSV. They provide no authentication or file security. Use sanitized data.

Rebuild the standalone HTML with `python3 -B tools/build.py` using Python 3.9+. The example rows are fictional and shared with Decision Room.

## License

Source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE.md). Commercial use requires separate permission from [panglezym](https://github.com/panglezym). [Request a commercial license](https://github.com/panglezym/ask-my-data/issues/new?title=Commercial%20license%20inquiry) with a brief, non-confidential description of the intended use.

## More from the same author

[Score a forecast](https://panglezym.github.io/decision-room/) · [Follow @panglezym on GitHub](https://github.com/panglezym)
