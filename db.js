import mysql from "mysql2/promise";

export const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "Gyana@1505",
  database: "lead_crm_db",
  waitForConnections: true,
  connectionLimit: 10
});