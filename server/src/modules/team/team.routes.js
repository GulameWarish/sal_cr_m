import { Router } from "express";
import { and,desc,eq,gt,isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { branches,invitations,memberships,users,auditLogs } from "../../db/schema/index.js";
import { createOpaqueToken,hashPassword,sha256,verifyPassword } from "../../lib/crypto.js";
import { env } from "../../config/env.js";
import { requireAuth,requireCsrf,requireRoles } from "../../middleware/auth.js";
import { requireDatabase } from "../../middleware/require-database.js";
export const teamRouter=Router();

teamRouter.get("/",requireDatabase,requireAuth,requireCsrf,requireRoles("owner","admin","manager"),async(req,res,next)=>{
 try{
  const rows=await db.select({id:memberships.id,userId:users.id,name:users.name,email:users.email,phone:users.phone,role:memberships.role,status:memberships.status,branchId:branches.id,branchName:branches.name,createdAt:memberships.createdAt,lastLoginAt:users.lastLoginAt})
   .from(memberships).innerJoin(users,eq(memberships.userId,users.id)).leftJoin(branches,eq(memberships.branchId,branches.id))
   .where(eq(memberships.organizationId,req.auth.organization.id)).orderBy(desc(memberships.createdAt));
  res.json({data:rows});
 }catch(error){next(error)}
});
teamRouter.post("/invitations",requireDatabase,requireAuth,requireCsrf,requireRoles("owner","admin","manager"),async(req,res,next)=>{
 try{
  const input=z.object({email:z.string().trim().email().max(255),role:z.enum(["admin","manager","receptionist","staff"]),branchId:z.string().uuid().optional().nullable()}).parse(req.body);
  if(req.auth.role==="manager"&&["admin","manager"].includes(input.role))return res.status(403).json({error:{code:"ROLE_GRANT_DENIED",message:"Managers can invite receptionist or staff roles only."}});
  if(input.branchId){
   const [branch]=await db.select({id:branches.id}).from(branches).where(and(eq(branches.id,input.branchId),eq(branches.organizationId,req.auth.organization.id),eq(branches.isActive,true))).limit(1);
   if(!branch)return res.status(400).json({error:{code:"INVALID_BRANCH",message:"Branch does not belong to this salon."}});
  }
  const email=input.email.toLowerCase();
  const [existing]=await db.select({id:memberships.id}).from(memberships).innerJoin(users,eq(memberships.userId,users.id)).where(and(eq(memberships.organizationId,req.auth.organization.id),eq(users.email,email))).limit(1);
  if(existing)return res.status(409).json({error:{code:"ALREADY_MEMBER",message:"This person is already a salon member."}});
  const rawToken=createOpaqueToken();
  const [invite]=await db.insert(invitations).values({organizationId:req.auth.organization.id,branchId:input.branchId||null,email,role:input.role,tokenHash:sha256(rawToken),expiresAt:new Date(Date.now()+7*86400000),invitedBy:req.auth.user.id}).returning({id:invitations.id,email:invitations.email,role:invitations.role,expiresAt:invitations.expiresAt});
  const inviteUrl=`${env.APP_BASE_URL}/?invite=${encodeURIComponent(rawToken)}`;
  await db.insert(auditLogs).values({organizationId:req.auth.organization.id,userId:req.auth.user.id,action:"team.invitation_created",entityType:"invitation",entityId:invite.id,metadata:{email,role:input.role}});
  res.status(201).json({data:{...invite,inviteUrl}});
 }catch(error){if(error instanceof z.ZodError)return res.status(400).json({error:{code:"VALIDATION_ERROR",details:error.issues}});next(error)}
});
teamRouter.post("/accept-invitation",requireDatabase,async(req,res,next)=>{
 try{
  const input=z.object({token:z.string().min(20).max(200),name:z.string().trim().min(2).max(160),password:z.string().min(10).max(128),currentPassword:z.string().min(1).max(128).optional()}).parse(req.body);
  const [invite]=await db.select().from(invitations).where(and(eq(invitations.tokenHash,sha256(input.token)),isNull(invitations.acceptedAt),gt(invitations.expiresAt,new Date()))).limit(1);
  if(!invite)return res.status(400).json({error:{code:"INVITATION_INVALID",message:"Invitation expired or already used."}});
  const [existingUser]=await db.select().from(users).where(eq(users.email,invite.email)).limit(1);
  let user;
  if(existingUser){
   if(!input.currentPassword||!(await verifyPassword(input.currentPassword,existingUser.passwordHash)))return res.status(409).json({error:{code:"ACCOUNT_EXISTS",message:"This email already has an account. Enter its current password to accept the invitation."}});
   user=existingUser;
  }else{
   const [created]=await db.insert(users).values({name:input.name,email:invite.email,passwordHash:await hashPassword(input.password)}).returning();
   user=created;
  }
  const result=await db.transaction(async tx=>{
   const [member]=await tx.insert(memberships).values({organizationId:invite.organizationId,userId:user.id,branchId:invite.branchId,role:invite.role,status:"active"}).returning();
   await tx.update(invitations).set({acceptedAt:new Date()}).where(eq(invitations.id,invite.id));
   return member;
  });
  res.status(201).json({data:{membershipId:result.id,organizationId:invite.organizationId,role:invite.role,email:invite.email,message:"Invitation accepted. You can now sign in."}});
 }catch(error){
  if(error instanceof z.ZodError)return res.status(400).json({error:{code:"VALIDATION_ERROR",details:error.issues}});
  if(error.code==="23505")return res.status(409).json({error:{code:"MEMBERSHIP_EXISTS",message:"This membership already exists."}});
  next(error);
 }
});
teamRouter.patch("/:membershipId",requireDatabase,requireAuth,requireCsrf,requireRoles("owner","admin"),async(req,res,next)=>{
 try{
  const input=z.object({role:z.enum(["admin","manager","receptionist","staff"]).optional(),status:z.enum(["active","suspended"]).optional(),branchId:z.string().uuid().nullable().optional()}).refine(v=>Object.keys(v).length>0).parse(req.body);
  const [current]=await db.select().from(memberships).where(and(eq(memberships.id,req.params.membershipId),eq(memberships.organizationId,req.auth.organization.id))).limit(1);
  if(!current)return res.status(404).json({error:{code:"MEMBERSHIP_NOT_FOUND",message:"Team member not found."}});
  if(current.role==="owner")return res.status(403).json({error:{code:"OWNER_PROTECTED",message:"Owner membership cannot be changed."}});
  if(input.branchId){
   const [branch]=await db.select({id:branches.id}).from(branches).where(and(eq(branches.id,input.branchId),eq(branches.organizationId,req.auth.organization.id))).limit(1);
   if(!branch)return res.status(400).json({error:{code:"INVALID_BRANCH",message:"Branch does not belong to this salon."}});
  }
  const [updated]=await db.update(memberships).set({...input,updatedAt:new Date()}).where(eq(memberships.id,current.id)).returning();
  await db.insert(auditLogs).values({organizationId:req.auth.organization.id,userId:req.auth.user.id,action:"team.membership_updated",entityType:"membership",entityId:current.id,metadata:input});
  res.json({data:updated});
 }catch(error){if(error instanceof z.ZodError)return res.status(400).json({error:{code:"VALIDATION_ERROR",details:error.issues}});next(error)}
});
