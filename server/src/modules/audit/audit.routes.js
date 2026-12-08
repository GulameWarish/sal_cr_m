import { Router } from "express";
import { desc,eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { auditLogs,users } from "../../db/schema/index.js";
import { requireAuth,requireCsrf,requireRoles } from "../../middleware/auth.js";
export const auditRouter=Router();
auditRouter.use(requireAuth,requireCsrf,requireRoles("owner","admin"));
auditRouter.get("/",async(req,res,next)=>{
 try{
  const rows=await db.select({id:auditLogs.id,action:auditLogs.action,entityType:auditLogs.entityType,entityId:auditLogs.entityId,metadata:auditLogs.metadata,createdAt:auditLogs.createdAt,userName:users.name}).from(auditLogs).leftJoin(users,eq(auditLogs.userId,users.id)).where(eq(auditLogs.organizationId,req.auth.organization.id)).orderBy(desc(auditLogs.createdAt)).limit(250);
  res.json({data:rows});
 }catch(error){next(error)}
});
