export const courseLessons = [
  {
    id:"select-basics", level:"Beginner", title:"Meet the data: tables and SELECT", time:"15 min",
    objective:"Read a table and choose the columns you need.",
    explanation:"A database stores related records in tables. Each row is one record and each column is an attribute. SELECT names the columns you want to see; FROM names the table. SQL keywords are case-insensitive, but uppercase keywords make queries easier to scan.",
    example:"SELECT name, city\nFROM customers\nORDER BY id;",
    challenge:"Return every customer name and city, ordered by customer ID.",
    starterQuery:"SELECT name\nFROM customers;",
    hint:"Select both name and city from customers, then order by id.",
    solution:"SELECT name, city FROM customers ORDER BY id;",
    expectedColumns:["name","city"],
    expectedRows:[["Alder Co","London"],["Birch Ltd","Manchester"],["Cedar Group","Bristol"],["Delta Inc","London"],["Elm Studio","Leeds"],["Fern Retail","Cardiff"]]
  },
  {
    id:"filter-rows", level:"Beginner", title:"Filter rows with WHERE", time:"18 min",
    objective:"Keep only records that meet a condition.",
    explanation:"WHERE filters records before they are returned. Text values use single quotes. Comparison operators include =, <>, >, >=, < and <=. SQL evaluates the condition for each row and keeps the rows that match.",
    example:"SELECT name, city\nFROM customers\nWHERE region = 'West';",
    challenge:"List the name and city of customers in the West region.",
    starterQuery:"SELECT name, city\nFROM customers;",
    hint:"Add a WHERE condition for region = 'West'.",
    solution:"SELECT name, city FROM customers WHERE region = 'West' ORDER BY id;",
    expectedColumns:["name","city"],
    expectedRows:[["Alder Co","London"],["Delta Inc","London"]]
  },
  {
    id:"conditions", level:"Beginner", title:"Combine conditions and match patterns", time:"20 min",
    objective:"Use AND, OR, IN and LIKE to express useful filters.",
    explanation:"AND requires every condition to be true; OR needs at least one. IN is a compact way to match a list of values. LIKE searches text patterns: % matches any number of characters and _ matches one character. Use parentheses when mixing AND and OR.",
    example:"SELECT id, product\nFROM orders\nWHERE status = 'Shipped' AND category = 'Tech'\nORDER BY id;",
    challenge:"Find shipped Technology orders. Return the order ID and product, in ID order.",
    starterQuery:"SELECT id, product\nFROM orders\nWHERE status = 'Shipped';",
    hint:"Add an AND condition for category = 'Tech'.",
    solution:"SELECT id, product FROM orders WHERE status = 'Shipped' AND category = 'Tech' ORDER BY id;",
    expectedColumns:["id","product"],
    expectedRows:[[1003,"Monitor"],[1006,"Monitor"]]
  },
  {
    id:"sort-limit", level:"Beginner", title:"Sort results and find the top records", time:"18 min",
    objective:"Sort by a column and limit the number of rows.",
    explanation:"ORDER BY controls result order. Add DESC for largest-to-smallest or newest-to-oldest; ASC is the default. LIMIT returns only the first N rows after sorting. Always include a tie-breaker when ties could make the result unstable.",
    example:"SELECT id, quantity * unit_price AS gross_sales\nFROM orders\nORDER BY gross_sales DESC, id\nLIMIT 3;",
    challenge:"Show the three highest net sales. Calculate quantity × unit price × (1 − discount), name the result net_sales and sort from highest to lowest.",
    starterQuery:"SELECT id, quantity * unit_price AS gross_sales\nFROM orders\nORDER BY gross_sales DESC\nLIMIT 3;",
    hint:"Apply the discount in your expression, sort by the alias net_sales, and keep three rows.",
    solution:"SELECT id, ROUND(quantity * unit_price * (1 - discount), 2) AS net_sales FROM orders ORDER BY net_sales DESC, id LIMIT 3;",
    expectedColumns:["id","net_sales"],
    expectedRows:[[1003,399],[1002,340],[1011,300]]
  },
  {
    id:"expressions", level:"Beginner", title:"Create calculated columns", time:"20 min",
    objective:"Calculate new values and give them clear names.",
    explanation:"SQL expressions combine numbers, operators and columns. AS gives a calculated value a readable alias. ROUND(value, 2) keeps two decimal places. Expressions are evaluated for every selected row, so you can calculate revenue, margin or discount without changing the stored table.",
    example:"SELECT product,\n       ROUND(quantity * unit_price * (1 - discount), 2) AS net_sales\nFROM orders;",
    challenge:"Calculate net sales for order 1001 and return product and net_sales.",
    starterQuery:"SELECT product, quantity * unit_price AS net_sales\nFROM orders\nWHERE id = 1001;",
    hint:"Multiply quantity by unit_price and by (1 - discount), then round to two places.",
    solution:"SELECT product, ROUND(quantity * unit_price * (1 - discount), 2) AS net_sales FROM orders WHERE id = 1001;",
    expectedColumns:["product","net_sales"],
    expectedRows:[["Desk",270]]
  },
  {
    id:"aggregates", level:"Beginner", title:"Summarise with aggregate functions", time:"22 min",
    objective:"Turn many rows into useful summary metrics.",
    explanation:"COUNT counts records, SUM adds values, AVG calculates a mean, and MIN and MAX find extremes. Aggregates ignore NULL values in most calculations. Use ROUND to make a result easier to report.",
    example:"SELECT COUNT(*) AS shipped_orders,\n       ROUND(AVG(quantity * unit_price * (1 - discount)), 2) AS avg_sales\nFROM orders\nWHERE status = 'Shipped';",
    challenge:"For shipped orders, return their count and average net sales rounded to two decimals.",
    starterQuery:"SELECT COUNT(*) AS shipped_orders\nFROM orders;",
    hint:"Use COUNT(*) and AVG(net sales expression) with a shipped status filter.",
    solution:"SELECT COUNT(*) AS shipped_orders, ROUND(AVG(quantity * unit_price * (1 - discount)), 2) AS avg_sales FROM orders WHERE status = 'Shipped';",
    expectedColumns:["shipped_orders","avg_sales"],
    expectedRows:[[8,226.63]]
  },
  {
    id:"group-by", level:"Intermediate", title:"Group records and filter summaries", time:"25 min",
    objective:"Compare metrics across categories with GROUP BY and HAVING.",
    explanation:"GROUP BY creates one group for each distinct value, then aggregates each group. WHERE filters individual rows before grouping; HAVING filters the grouped results after aggregation. Every selected column must either be grouped or aggregated.",
    example:"SELECT category, ROUND(SUM(quantity * unit_price * (1 - discount)), 2) AS revenue\nFROM orders\nWHERE status <> 'Returned'\nGROUP BY category\nHAVING SUM(quantity) >= 5\nORDER BY revenue DESC;",
    challenge:"Find revenue by category for non-returned orders. Include only categories with at least five units and sort revenue highest first.",
    starterQuery:"SELECT category, SUM(quantity) AS units\nFROM orders\nGROUP BY category;",
    hint:"Filter out Returned before grouping; use HAVING for SUM(quantity) >= 5.",
    solution:"SELECT category, ROUND(SUM(quantity * unit_price * (1 - discount)), 2) AS revenue FROM orders WHERE status <> 'Returned' GROUP BY category HAVING SUM(quantity) >= 5 ORDER BY revenue DESC;",
    expectedColumns:["category","revenue"],
    expectedRows:[["Office",1063],["Tech",870],["Stationery",141]]
  },
  {
    id:"inner-joins", level:"Intermediate", title:"Connect tables with INNER JOIN", time:"25 min",
    objective:"Combine customer details with their orders.",
    explanation:"A relational database splits information across tables to reduce duplication. JOIN connects rows using a key relationship. INNER JOIN returns matching rows from both sides. Use table aliases to keep long queries readable, and qualify columns that exist in multiple tables.",
    example:"SELECT c.name, COUNT(o.id) AS order_count\nFROM customers AS c\nJOIN orders AS o ON o.customer_id = c.id\nGROUP BY c.id, c.name;",
    challenge:"Calculate shipped net sales per customer, exclude returned orders, and show the three highest customer totals.",
    starterQuery:"SELECT c.name, COUNT(o.id) AS order_count\nFROM customers c\nJOIN orders o ON o.customer_id = c.id\nGROUP BY c.id, c.name;",
    hint:"Join customer id to orders.customer_id, sum net sales, exclude returned orders and sort with LIMIT 3.",
    solution:"SELECT c.name, ROUND(SUM(o.quantity * o.unit_price * (1 - o.discount)), 2) AS revenue FROM customers c INNER JOIN orders o ON o.customer_id = c.id WHERE o.status = 'Shipped' GROUP BY c.id, c.name ORDER BY revenue DESC LIMIT 3;",
    expectedColumns:["name","revenue"],
    expectedRows:[["Cedar Group",648],["Alder Co",480],["Elm Studio",345]]
  },
  {
    id:"left-joins", level:"Intermediate", title:"Keep unmatched records with LEFT JOIN", time:"22 min",
    objective:"Find customers who have not placed an order.",
    explanation:"LEFT JOIN keeps every row from the left table and attaches matching rows from the right. If no match exists, right-side columns are NULL. COUNT(right_table.id) counts matches, while COUNT(*) still counts the preserved left row.",
    example:"SELECT c.name, COUNT(o.id) AS order_count\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nGROUP BY c.id, c.name;",
    challenge:"Return customers who have no orders, along with an order_count of zero.",
    starterQuery:"SELECT c.name, COUNT(o.id) AS order_count\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nGROUP BY c.id, c.name;",
    hint:"Keep the LEFT JOIN and filter grouped results with HAVING COUNT(o.id) = 0.",
    solution:"SELECT c.name, COUNT(o.id) AS order_count FROM customers c LEFT JOIN orders o ON o.customer_id = c.id GROUP BY c.id, c.name HAVING COUNT(o.id) = 0;",
    expectedColumns:["name","order_count"],
    expectedRows:[["Fern Retail",0]]
  },
  {
    id:"case-when", level:"Intermediate", title:"Build business labels with CASE", time:"22 min",
    objective:"Turn numeric rules into categories that are easy to interpret.",
    explanation:"CASE evaluates conditions from top to bottom and returns the value for the first match. Put the most specific or highest threshold first. ELSE handles values that do not match; without ELSE, unmatched rows become NULL.",
    example:"SELECT id,\n  CASE WHEN net_sales >= 300 THEN 'High'\n       WHEN net_sales >= 150 THEN 'Medium'\n       ELSE 'Low' END AS sales_band\nFROM order_values;",
    challenge:"Label orders 1001, 1004 and 1005 as High (net sales ≥ 300), Medium (≥ 150) or Low.",
    starterQuery:"SELECT id, product,\n  CASE WHEN quantity * unit_price >= 300 THEN 'High'\n       ELSE 'Low' END AS sales_band\nFROM orders\nWHERE id IN (1001, 1004, 1005)\nORDER BY id;",
    hint:"Base the CASE expression on quantity * unit_price * (1 - discount), then add a Medium threshold at 150.",
    solution:"SELECT id, product, CASE WHEN quantity * unit_price * (1 - discount) >= 300 THEN 'High' WHEN quantity * unit_price * (1 - discount) >= 150 THEN 'Medium' ELSE 'Low' END AS sales_band FROM orders WHERE id IN (1001, 1004, 1005) ORDER BY id;",
    expectedColumns:["id","product","sales_band"],
    expectedRows:[[1001,"Desk","Medium"],[1004,"Keyboard","Low"],[1005,"Notebook","Low"]]
  },
  {
    id:"subqueries", level:"Advanced", title:"Compare records with a subquery", time:"25 min",
    objective:"Use a query result as an input to another query.",
    explanation:"A scalar subquery returns one value, such as an overall average. The outer query can compare each row with that value. Subqueries are powerful for benchmarks, but a common table expression may be clearer when the logic has multiple steps.",
    example:"SELECT id, net_sales\nFROM order_values\nWHERE net_sales > (SELECT AVG(net_sales) FROM order_values);",
    challenge:"Return each order's ID and net sales when its net sales is greater than the average across all orders.",
    starterQuery:"SELECT id, quantity * unit_price AS net_sales\nFROM orders;",
    hint:"Use a subquery in WHERE that computes AVG(quantity * unit_price * (1 - discount)).",
    solution:"SELECT id, ROUND(quantity * unit_price * (1 - discount), 2) AS net_sales FROM orders WHERE quantity * unit_price * (1 - discount) > (SELECT AVG(quantity * unit_price * (1 - discount)) FROM orders) ORDER BY id;",
    expectedColumns:["id","net_sales"],
    expectedRows:[[1001,270],[1002,340],[1003,399],[1006,210],[1011,300]]
  },
  {
    id:"ctes", level:"Advanced", title:"Break analysis into steps with CTEs", time:"25 min",
    objective:"Name an intermediate result and make a multi-step query easier to read.",
    explanation:"A common table expression (CTE) starts with WITH and behaves like a temporary named result for one query. Use a CTE to separate row-level calculations from grouping or ranking. This makes assumptions visible and reduces repeated expressions.",
    example:"WITH order_values AS (\n  SELECT *, quantity * unit_price * (1 - discount) AS net_sales\n  FROM orders\n)\nSELECT * FROM order_values WHERE net_sales > 200;",
    challenge:"Calculate shipped monthly net revenue. Return YYYY-MM and revenue in month order.",
    starterQuery:"SELECT strftime('%Y-%m', order_date) AS month,\n       COUNT(*) AS orders\nFROM orders\nGROUP BY month\nORDER BY month;",
    hint:"Use a CTE for shipped rows and their net_sales, then group that result by strftime('%Y-%m', order_date).",
    solution:"WITH shipped AS (SELECT order_date, quantity * unit_price * (1 - discount) AS net_sales FROM orders WHERE status = 'Shipped') SELECT strftime('%Y-%m', order_date) AS month, ROUND(SUM(net_sales), 2) AS revenue FROM shipped GROUP BY month ORDER BY month;",
    expectedColumns:["month","revenue"],
    expectedRows:[["2025-01",610],["2025-02",399],["2025-03",255],["2025-04",96],["2025-05",153],["2025-06",300]]
  },
  {
    id:"window-functions", level:"Advanced", title:"Rank records with window functions", time:"30 min",
    objective:"Calculate rankings while keeping row-level detail.",
    explanation:"Window functions calculate across related rows without collapsing them into one group. OVER defines the window; PARTITION BY restarts the calculation for each group, and ORDER BY sets the ranking order. ROW_NUMBER gives unique positions; RANK preserves ties.",
    example:"SELECT category, product, net_sales,\n  ROW_NUMBER() OVER (PARTITION BY category ORDER BY net_sales DESC) AS category_rank\nFROM order_values;",
    challenge:"Rank Technology orders by net sales and show the top three with their product and rank.",
    starterQuery:"SELECT category, product,\n  ROW_NUMBER() OVER (ORDER BY id) AS category_rank\nFROM orders\nWHERE category = 'Tech';",
    hint:"Use a CTE to calculate net_sales. Partition by category and order by net_sales descending, then limit to three.",
    solution:"WITH order_values AS (SELECT category, product, id, quantity * unit_price * (1 - discount) AS net_sales FROM orders) SELECT category, product, ROUND(net_sales, 2) AS net_sales, ROW_NUMBER() OVER (PARTITION BY category ORDER BY net_sales DESC, id) AS category_rank FROM order_values WHERE category = 'Tech' ORDER BY category_rank LIMIT 3;",
    expectedColumns:["category","product","net_sales","category_rank"],
    expectedRows:[["Tech","Monitor",399,1],["Tech","Monitor",210,2],["Tech","Webcam",126,3]]
  },
  {
    id:"date-analysis", level:"Advanced", title:"Analyze trends over time", time:"25 min",
    objective:"Extract useful time periods and compare metrics over time.",
    explanation:"Date functions vary by database. In this SQLite practice environment, strftime extracts a year or month from an ISO-formatted date. Grouping by month reveals trends. Check whether a period includes partial months before comparing it with a full month.",
    example:"SELECT strftime('%Y-%m', order_date) AS month,\n       SUM(quantity * unit_price) AS gross_sales\nFROM orders\nGROUP BY month\nORDER BY month;",
    challenge:"Calculate shipped order counts by month, from earliest to latest.",
    starterQuery:"SELECT strftime('%Y-%m', order_date) AS month,\n       COUNT(*) AS orders\nFROM orders\nGROUP BY month\nORDER BY month;",
    hint:"Add WHERE status = 'Shipped' before grouping by month.",
    solution:"SELECT strftime('%Y-%m', order_date) AS month, COUNT(*) AS orders FROM orders WHERE status = 'Shipped' GROUP BY month ORDER BY month;",
    expectedColumns:["month","orders"],
    expectedRows:[["2025-01",2],["2025-02",1],["2025-03",2],["2025-04",1],["2025-05",1],["2025-06",1]]
  },
  {
    id:"capstone", level:"Advanced", title:"Capstone: turn questions into analysis", time:"40 min",
    objective:"Combine filtering, joins, aggregation and ranking to answer a business question.",
    explanation:"A good analysis starts with a clear question and a defined metric. Here, find the two customers with the highest shipped net revenue. Exclude returns, calculate discounts consistently, aggregate at customer level, then sort the result. Verify the query before presenting its conclusion.",
    example:"WITH shipped AS (...)\nSELECT customer, SUM(net_sales) AS revenue\nFROM shipped\nGROUP BY customer\nORDER BY revenue DESC\nLIMIT 2;",
    challenge:"Return the two customers with the highest shipped net revenue and their revenue, highest first.",
    starterQuery:"SELECT c.name, COUNT(o.id) AS order_count\nFROM customers c\nJOIN orders o ON o.customer_id = c.id\nGROUP BY c.id, c.name;",
    hint:"Join customers to orders, filter to Shipped, sum the discounted line sales, group by customer, and limit to two.",
    solution:"SELECT c.name, ROUND(SUM(o.quantity * o.unit_price * (1 - o.discount)), 2) AS revenue FROM customers c JOIN orders o ON o.customer_id = c.id WHERE o.status = 'Shipped' GROUP BY c.id, c.name ORDER BY revenue DESC LIMIT 2;",
    expectedColumns:["name","revenue"],
    expectedRows:[["Cedar Group",648],["Alder Co",480]]
  }
];

export const practiceTables = [
  {name:"customers", description:"One row per customer: id, name, city, region."},
  {name:"orders", description:"One row per order: id, order_date, customer_id, product, category, quantity, unit_price, discount, status."}
];
