import { and,eq,gt } from "drizzle-orm";
import { db,databaseConfigured } from "../db/index.js";
import { sessions,memberships,users,organizations,branches } from "../db/schema/index.js";
import { sha256 } from "../lib/crypto.js";
function cookie(req,name){
 for(const segment of (req.headers.cookie||"").split(";")) {
  const [key,...value]=segment.trim().split("=");
  if(key===name)return decodeURIComponent(value.join("="));
 }
 return null;
}
export async function requireAuth(req,res,next){
 try {
  if(!databaseConfigured||!db)return res.status(503).json({error:{code:"DATABASE_NOT_CONFIGURED",message:"Authentication is awaiting final database integration."}});
  const token=cookie(req,"salon_session");
  if(!token)return res.status(401).json({error:{code:"UNAUTHENTICATED",message:"Please sign in."}});
  const [row]=await db.select({
   sessionId:sessions.id,userId:users.id,name:users.name,email:users.email,
   organizationId:organizations.id,organizationName:organizations.name,organizationSlug:organizations.slug,
   branchId:branches.id,branchName:branches.name,role:memberships.role,csrfTokenHash:sessions.csrfTokenHash
  }).from(sessions).innerJoin(users,eq(sessions.userId,users.id))
   .innerJoin(memberships,and(eq(memberships.userId,users.id),eq(memberships.organizationId,sessions.activeOrganizationId),eq(memberships.status,"active")))
   .innerJoin(organizations,eq(organizations.id,memberships.organizationId))
   .leftJoin(branches,eq(branches.id,sessions.activeBranchId))
   .where(and(eq(sessions.tokenHash,sha256(token)),gt(sessions.expiresAt,new Date()))).limit(1);
  if(!row){
   const opts={path:"/"};
   res.clearCookie("salon_session",opts);res.clearCookie("salon_csrf",opts);
   return res.status(401).json({error:{code:"SESSION_EXPIRED",message:"Your session has expired. Please sign in again."}});
  }
  req.auth={
   sessionId:row.sessionId,user:{id:row.userId,name:row.name,email:row.email},
   organization:{id:row.organizationId,name:row.organizationName,slug:row.organizationSlug},
   branch:row.branchId?{id:row.branchId,name:row.branchName}:null,
   role:row.role,csrfTokenHash:row.csrfTokenHash
  };
  next();
 }catch(error){next(error);}
}
export function requireRoles(...allowed){
 return (req,res,next)=>{
  if(!req.auth||!allowed.includes(req.auth.role))return res.status(403).json({error:{code:"FORBIDDEN",message:"You do not have permission to perform this action."}});
  next();
 };
}
export function requireCsrf(req,res,next){
 if(["GET","HEAD","OPTIONS"].includes(req.method))return next();
 const token=cookie(req,"salon_csrf"),header=req.get("x-csrf-token");
 if(!token||!header||token!==header||sha256(header)!==req.auth?.csrfTokenHash)
  return res.status(403).json({error:{code:"CSRF_INVALID",message:"Request verification failed. Refresh and try again."}});
 next();
}
