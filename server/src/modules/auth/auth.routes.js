import { Router } from "express";
import { and,eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { branches,memberships,organizations,sessions,users } from "../../db/schema/index.js";
import { createOpaqueToken,hashPassword,sha256,verifyPassword } from "../../lib/crypto.js";
import { slugify } from "../../lib/slugify.js";
import { env } from "../../config/env.js";
import { requireAuth,requireCsrf } from "../../middleware/auth.js";
import { requireDatabase } from "../../middleware/require-database.js";
export const authRouter=Router();

const registerSchema=z.object({
 ownerName:z.string().trim().min(2).max(160),businessName:z.string().trim().min(2).max(180),
 email:z.string().trim().email().max(255),phone:z.string().trim().max(30).optional(),
 password:z.string().min(10).max(128)
});
const loginSchema=z.object({email:z.string().trim().email().max(255),password:z.string().min(1).max(128),organizationSlug:z.string().max(100).optional()});
const cookieOptions=(httpOnly,maxAge)=>({httpOnly,secure:env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge,...(env.COOKIE_DOMAIN?{domain:env.COOKIE_DOMAIN}:{})});

async function createSession({userId,organizationId,branchId,req,res}){
 const token=createOpaqueToken(),csrf=createOpaqueToken();
 await db.insert(sessions).values({
  userId,activeOrganizationId:organizationId,activeBranchId:branchId,
  tokenHash:sha256(token),csrfTokenHash:sha256(csrf),
  expiresAt:new Date(Date.now()+env.SESSION_TTL_DAYS*86400000),
  ipAddress:req.ip?.slice(0,64),userAgent:req.get("user-agent")?.slice(0,500)
 });
 const maxAge=env.SESSION_TTL_DAYS*86400000;
 res.cookie("salon_session",token,cookieOptions(true===false?false:true,maxAge));
 res.cookie("salon_csrf",csrf,cookieOptions(false,maxAge));
}

authRouter.post("/register",requireDatabase,async(req,res,next)=>{
 try{
  const input=registerSchema.parse(req.body),email=input.email.toLowerCase();
  const [existing]=await db.select({id:users.id}).from(users).where(eq(users.email,email)).limit(1);
  if(existing)return res.status(409).json({error:{code:"EMAIL_EXISTS",message:"This email already has an account."}});
  const passwordHash=await hashPassword(input.password);
  const orgSlug=`${slugify(input.businessName)}-${Math.random().toString(36).slice(2,7)}`;
  const result=await db.transaction(async tx=>{
   const [org]=await tx.insert(organizations).values({name:input.businessName,slug:orgSlug,email,phone:input.phone||null}).returning();
   const [branch]=await tx.insert(branches).values({organizationId:org.id,name:"Main Branch",slug:"main",phone:input.phone||null,isDefault:true}).returning();
   const [user]=await tx.insert(users).values({name:input.ownerName,email,phone:input.phone||null,passwordHash}).returning({id:users.id,name:users.name,email:users.email});
   await tx.insert(memberships).values({organizationId:org.id,userId:user.id,branchId:branch.id,role:"owner",status:"active"});
   return {org,branch,user};
  });
  await createSession({userId:result.user.id,organizationId:result.org.id,branchId:result.branch.id,req,res});
  res.status(201).json({data:{user:result.user,organization:{id:result.org.id,name:result.org.name,slug:result.org.slug},branch:{id:result.branch.id,name:result.branch.name},role:"owner"}});
 }catch(error){
  if(error instanceof z.ZodError)return res.status(400).json({error:{code:"VALIDATION_ERROR",details:error.issues}});
  if(error.code==="23505")return res.status(409).json({error:{code:"ACCOUNT_CONFLICT",message:"This account already exists."}});
  next(error);
 }
});
authRouter.post("/login",requireDatabase,async(req,res,next)=>{
 try{
  const input=loginSchema.parse(req.body),email=input.email.toLowerCase();
  const [user]=await db.select().from(users).where(and(eq(users.email,email),eq(users.isActive,true))).limit(1);
  if(!user||!(await verifyPassword(input.password,user.passwordHash)))return res.status(401).json({error:{code:"INVALID_CREDENTIALS",message:"Email or password is incorrect."}});
  const membershipsRows=await db.select({
   organizationId:memberships.organizationId,branchId:memberships.branchId,role:memberships.role,
   organizationName:organizations.name,organizationSlug:organizations.slug
  }).from(memberships).innerJoin(organizations,eq(organizations.id,memberships.organizationId))
   .where(and(eq(memberships.userId,user.id),eq(memberships.status,"active")));
  const selected=membershipsRows.find(x=>!input.organizationSlug||x.organizationSlug===input.organizationSlug);
  if(!selected)return res.status(403).json({error:{code:"NO_ACTIVE_MEMBERSHIP",message:"No active salon membership found."}});
  await createSession({userId:user.id,organizationId:selected.organizationId,branchId:selected.branchId,req,res});
  await db.update(users).set({lastLoginAt:new Date(),updatedAt:new Date()}).where(eq(users.id,user.id));
  res.json({data:{user:{id:user.id,name:user.name,email:user.email},organization:{id:selected.organizationId,name:selected.organizationName,slug:selected.organizationSlug},role:selected.role}});
 }catch(error){
  if(error instanceof z.ZodError)return res.status(400).json({error:{code:"VALIDATION_ERROR",details:error.issues}});
  next(error);
 }
});
authRouter.get("/me",requireDatabase,requireAuth,(req,res)=>res.json({data:req.auth}));
authRouter.post("/logout",requireDatabase,requireAuth,requireCsrf,async(req,res,next)=>{
 try{
  await db.delete(sessions).where(eq(sessions.id,req.auth.sessionId));
  const opts={path:"/",...(env.COOKIE_DOMAIN?{domain:env.COOKIE_DOMAIN}:{})};
  res.clearCookie("salon_session",opts);res.clearCookie("salon_csrf",opts);res.status(204).end();
 }catch(error){next(error);}
});
