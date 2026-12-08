import { Router } from "express";
import { and,desc,eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { branches,memberships,sessions } from "../../db/schema/index.js";
import { requireAuth,requireCsrf,requireRoles } from "../../middleware/auth.js";
export const branchesRouter=Router();
branchesRouter.use(requireAuth,requireCsrf);
branchesRouter.get("/",async(req,res,next)=>{
 try{
  const rows=await db.select().from(branches).where(and(eq(branches.organizationId,req.auth.organization.id),eq(branches.isActive,true))).orderBy(desc(branches.isDefault));
  res.json({data:rows});
 }catch(error){next(error)}
});
branchesRouter.post("/",requireRoles("owner","admin"),async(req,res,next)=>{
 try{
  const input=z.object({name:z.string().trim().min(2).max(160),phone:z.string().max(30).optional(),email:z.string().email().optional().or(z.literal("")),address:z.string().max(500).optional(),city:z.string().max(100).optional(),state:z.string().max(100).optional(),postalCode:z.string().max(20).optional()}).parse(req.body);
  const slug=input.name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,80)+"-"+Date.now().toString().slice(-5);
  const [created]=await db.insert(branches).values({organizationId:req.auth.organization.id,name:input.name,slug,phone:input.phone||null,email:input.email||null,address:input.address||null,city:input.city||null,state:input.state||null,postalCode:input.postalCode||null}).returning();
  res.status(201).json({data:created});
 }catch(error){if(error instanceof z.ZodError)return res.status(400).json({error:{code:"VALIDATION_ERROR",details:error.issues}});next(error)}
});
branchesRouter.post("/:id/activate",async(req,res,next)=>{
 try{
  const [branch]=await db.select({id:branches.id}).from(branches).where(and(eq(branches.id,req.params.id),eq(branches.organizationId,req.auth.organization.id),eq(branches.isActive,true))).limit(1);
  if(!branch)return res.status(404).json({error:{code:"BRANCH_NOT_FOUND",message:"Branch not found."}});
  if(!["owner","admin"].includes(req.auth.role)){
   const [membership]=await db.select({id:memberships.id}).from(memberships).where(and(eq(memberships.userId,req.auth.user.id),eq(memberships.organizationId,req.auth.organization.id),eq(memberships.branchId,branch.id),eq(memberships.status,"active"))).limit(1);
   if(!membership)return res.status(403).json({error:{code:"BRANCH_ACCESS_DENIED",message:"You do not have access to this branch."}});
  }
  await db.update(sessions).set({activeBranchId:branch.id}).where(eq(sessions.id,req.auth.sessionId));
  res.json({data:{activeBranchId:branch.id}});
 }catch(error){next(error)}
});
