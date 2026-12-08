import { Router } from "express";
import { databaseConfigured,pool } from "../../db/index.js";
export const healthRouter=Router();
healthRouter.get("/",(_req,res)=>res.json({status:"ok",service:"salon-crm-api",databaseConfigured,timestamp:new Date().toISOString()}));
healthRouter.get("/database",async(_req,res)=>{
 if(!databaseConfigured||!pool)return res.json({status:"not_configured",message:"Database connection is deferred until final integration."});
 try{const r=await pool.query("select current_database() as database,now() as server_time");return res.json({status:"ok",database:r.rows[0].database,serverTime:r.rows[0].server_time});}
 catch(error){console.error("DB health check failed:",error.code??"UNKNOWN_DB_ERROR");return res.status(503).json({status:"error",message:"Database connection failed."});}
});
