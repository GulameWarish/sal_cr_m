import { Router } from "express";
import { and,eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { customerConsents,customers } from "../../db/schema/index.js";
import { requireAuth,requireCsrf,requireRoles } from "../../middleware/auth.js";
export const consentsRouter=Router();
consentsRouter.use(requireAuth,requireCsrf);
consentsRouter.get("/customers/:customerId",async(req,res,next)=>{
 try{
  const [customer]=await db.select({id:customers.id}).from(customers).where(and(eq(customers.id,req.params.customerId),eq(customers.organizationId,req.auth.organization.id))).limit(1);
  if(!customer)return res.status(404).json({error:{code:"CUSTOMER_NOT_FOUND",message:"Customer not found."}});
  const rows=await db.select().from(customerConsents).where(and(eq(customerConsents.organizationId,req.auth.organization.id),eq(customerConsents.customerId,customer.id)));
  res.json({data:rows});
 }catch(error){next(error)}
});
consentsRouter.put("/customers/:customerId",requireRoles("owner","admin","manager","receptionist"),async(req,res,next)=>{
 try{
  const input=z.object({channel:z.enum(["whatsapp","sms","email","photo_storage","service_updates"]),granted:z.boolean(),source:z.string().max(80).default("salon_crm")}).parse(req.body);
  const [customer]=await db.select({id:customers.id}).from(customers).where(and(eq(customers.id,req.params.customerId),eq(customers.organizationId,req.auth.organization.id))).limit(1);
  if(!customer)return res.status(404).json({error:{code:"CUSTOMER_NOT_FOUND",message:"Customer not found."}});
  const now=new Date();
  const [row]=await db.insert(customerConsents).values({
   organizationId:req.auth.organization.id,customerId:customer.id,channel:input.channel,
   grantedAt:input.granted?now:null,revokedAt:input.granted?null:now,source:input.source
  }).onConflictDoUpdate({
   target:[customerConsents.organizationId,customerConsents.customerId,customerConsents.channel],
   set:{grantedAt:input.granted?now:null,revokedAt:input.granted?null:now,source:input.source}
  }).returning();
  res.json({data:row});
 }catch(error){if(error instanceof z.ZodError)return res.status(400).json({error:{code:"VALIDATION_ERROR",details:error.issues}});next(error)}
});
