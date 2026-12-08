import { app } from "./app.js";
import { env } from "./config/env.js";
import { pool } from "./db/index.js";
const server=app.listen(env.PORT,"0.0.0.0",()=>{console.log(`Salon CRM API running at http://localhost:${env.PORT}`);console.log(pool?"Database configured":"Database deferred until final phase");});
async function shutdown(signal){
 console.log(`${signal}: closing server`);
 server.close(async(error)=>{
  if(error){console.error("HTTP shutdown:",error.message);process.exitCode=1;}
  try{await pool?.end();}catch(e){console.error("Pool shutdown:",e.message);process.exitCode=1;}
  process.exit();
 });
 setTimeout(()=>process.exit(1),10000).unref();
}
process.on("SIGINT",()=>shutdown("SIGINT"));process.on("SIGTERM",()=>shutdown("SIGTERM"));
