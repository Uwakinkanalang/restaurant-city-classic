import { readFile } from "node:fs/promises";
import pg from "pg";
const {Pool}=pg;
if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL is required to run migrations.");
const pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:{rejectUnauthorized:false},max:1});
try{const sql=await readFile(new URL("../migrations/001_init.sql",import.meta.url),"utf8");await pool.query(sql);console.log("Restaurant City database schema is up to date.");}
finally{await pool.end();}
