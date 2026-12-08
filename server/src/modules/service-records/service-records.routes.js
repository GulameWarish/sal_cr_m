import { Router } from "express";
import { and,desc,eq,gt,lt,sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { customers,staff,serviceRecords } from "../../db/schema/index.js";
import { requireAuth,requireCsrf,requireRoles } from "../../middleware/auth.js";
export const serviceRecordsRouter=Router();
serviceRecordsRouter.use(requireAuth,requireCsrf);
serviceRecordsRouter.get("/",async(req,res,next)=>{
 try{
  const filters=[eq(serviceRecords.organizationId,req.auth.organization.id)];
  if(req.query.customerId)filters.push(eq(serviceRecords.customerId,String(req.query.customerId)));
  if(req.query.from)filters.push(gt(serviceRecords.performedAt,new Date(String(req.query.from))));
  if(req.query.to)filters.push(lt(serviceRecords.performedAt,new Date(String(req.query.to))));
  const rows=await db.select({
   id:serviceRecords.id,customerId:customers.id,customerName:customers.fullName,
   staffId:staff.id,staffName:staff.displayName,serviceSummary:serviceRecords.serviceSummary,
   notes:serviceRecords.notes,productsUsed:serviceRecords.productsUsed,
   beforePhotoUrl:serviceRecords.beforePhotoUrl,afterPhotoUrl:serviceRecords.afterPhotoUrl,
   customerRating:serviceRecords.customerRating,performedAt:serviceRecords.performedAt
  }).from(serviceRecords).innerJoin(customers,eq(serviceRecords.customerId,customers.id))
   .leftJoin(staff,eq(serviceRecords.staffId,staff.id))
   .where(and(...filters)).orderBy(desc(serviceRecords.performedAt)).limit(200);
  res.json({data:rows});
 }catch(error){next(error)}
});
serviceRecordsRouter.post("/",requireRoles("owner","admin","manager","receptionist","staff"),async(req,res,next)=>{
 try{
  const input=z.object({
   customerId:z.string().uuid(),staffId:z.string().uuid().optional().nullable(),
   serviceSummary:z.string().trim().min(2).max(2000),notes:z.string().max(5000).optional(),
   productsUsed:z.array(z.object({name:z.string().max(160),quantity:z.number().positive().optional()})).default([]),
   beforePhotoUrl:z.string().url().optional().or(z.literal("")),afterPhotoUrl:z.string().url().optional().or(z.literal("")),
   customerRating:z.number().int().min(1).max(5).optional(),
   performedAt:z.string().datetime().optional()
  }).parse(req.body);
  const orgId=req.auth.organization.id;
  const [customer]=await db.select({id:customers.id}).from(customers).where(and(eq(customers.id,input.customerId),eq(customers.organizationId,orgId))).limit(1);
  if(!customer)return res.status(400).json({error:{code:"INVALID_CUSTOMER",message:"Customer does not belong to this salon."}});
  if(input.staffId){
   const [member]=await db.select({id:staff.id}).from(staff).where(and(eq(staff.id,input.staffId),eq(staff.organizationId,orgId))).limit(1);
   if(!member)return res.status(400).json({error:{code:"INVALID_STAFF",message:"Staff member does not belong to this salon."}});
  }
  const result=await db.transaction(async tx=>{
   const [record]=await tx.insert(serviceRecords).values({
    organizationId:orgId,customerId:input.customerId,staffId:input.staffId||null,
    serviceSummary:input.serviceSummary,notes:input.notes||null,productsUsed:input.productsUsed,
    beforePhotoUrl:input.beforePhotoUrl||null,afterPhotoUrl:input.afterPhotoUrl||null,
    customerRating:input.customerRating??null,performedAt:input.performedAt?new Date(input.performedAt):new Date()
   }).returning();
   await tx.update(customers).set({totalVisits:sql`${customers.totalVisits} + 1`, lastVisitAt:record.performedAt,updatedAt:new Date()})
    .where(eq(customers.id,input.customerId));
   return record;
  });
  res.status(201).json({data:result});
 }catch(error){
  if(error instanceof z.ZodError)return res.status(400).json({error:{code:"VALIDATION_ERROR",details:error.issues}});
  next(error);
 }
});
