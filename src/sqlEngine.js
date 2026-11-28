import initSqlJs from "sql.js";
import wasmUrl from "sql.js/dist/sql-wasm.wasm?url";

let databasePromise;

export function getCourseDatabase() {
  if (!databasePromise) {
    databasePromise = initSqlJs({ locateFile: () => wasmUrl }).then(SQL => {
      const db = new SQL.Database();
      db.run(`CREATE TABLE customers (
        id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT NOT NULL, region TEXT NOT NULL
      )`);
      db.run(`CREATE TABLE orders (
        id INTEGER PRIMARY KEY, order_date TEXT NOT NULL, customer_id INTEGER NOT NULL,
        product TEXT NOT NULL, category TEXT NOT NULL, quantity INTEGER NOT NULL,
        unit_price REAL NOT NULL, discount REAL NOT NULL, status TEXT NOT NULL
      )`);
      const customerRows = [
        [1,"Alder Co","London","West"], [2,"Birch Ltd","Manchester","North"],
        [3,"Cedar Group","Bristol","South"], [4,"Delta Inc","London","West"],
        [5,"Elm Studio","Leeds","North"], [6,"Fern Retail","Cardiff","Wales"]
      ];
      const orderRows = [
        [1001,"2025-01-05",1,"Desk","Office",2,150,0.10,"Shipped"],
        [1002,"2025-01-12",2,"Chair","Office",4,85,0.00,"Shipped"],
        [1003,"2025-02-02",3,"Monitor","Tech",2,210,0.05,"Shipped"],
        [1004,"2025-02-14",4,"Keyboard","Tech",3,45,0.00,"Pending"],
        [1005,"2025-03-03",5,"Notebook","Stationery",10,5,0.10,"Shipped"],
        [1006,"2025-03-18",1,"Monitor","Tech",1,210,0.00,"Shipped"],
        [1007,"2025-04-09",2,"Desk","Office",1,150,0.05,"Returned"],
        [1008,"2025-04-20",3,"Pen Set","Stationery",8,12,0.00,"Shipped"],
        [1009,"2025-05-07",3,"Chair","Office",2,85,0.10,"Shipped"],
        [1010,"2025-05-22",4,"Webcam","Tech",2,70,0.10,"Pending"],
        [1011,"2025-06-01",5,"Desk","Office",2,150,0.00,"Shipped"]
      ];
      const insertCustomer = db.prepare("INSERT INTO customers (id,name,city,region) VALUES (?,?,?,?)");
      customerRows.forEach(row => insertCustomer.run(row));
      insertCustomer.free();
      const insertOrder = db.prepare("INSERT INTO orders (id,order_date,customer_id,product,category,quantity,unit_price,discount,status) VALUES (?,?,?,?,?,?,?,?,?)");
      orderRows.forEach(row => insertOrder.run(row));
      insertOrder.free();
      db.run("PRAGMA query_only = ON;");
      return db;
    });
  }
  return databasePromise;
}

export function runCourseQuery(db, query) {
  if (!/^\s*(SELECT|WITH)\b/i.test(query)) {
    throw new Error("Practice queries must start with SELECT or WITH.");
  }
  const results = db.exec(query);
  if (!results.length) return { columns: [], values: [] };
  const result = results[results.length - 1];
  return { columns: result.columns, values: result.values };
}
