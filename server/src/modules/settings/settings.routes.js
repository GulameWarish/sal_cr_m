import { Router } from "express";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { organizations } from "../../db/schema/index.js";
import { requireAuth,requireCsrf,requireRoles } from "../../middleware/auth.js";
export const settingsRouter=Router();
settingsRouter.use(requireAuth,requireCsrf);
settingsRouter.get("/organization",async(req,res,next)=>{
 try{const [row]=await db.select().from(organizations).where(eq(organizations.id,req.auth.organization.id)).limit(1);res.json({data:row})}
 catch(error){next(error)}
});
settingsRouter.patch("/organization",requireRoles("owner","admin"),async(req,res,next)=>{
 try{
  const input=z.object({name:z.string().trim().min(2).max(180).optional(),email:z.string().email().max(255).optional().nullable(),phone:z.string().max(30).optional().nullable(),currency:z.string().length(3).optional(),timezone:z.string().max(80).optional()}).parse(req.body);
  const [row]=await db.update(organizations).set({...input,updatedAt:new Date()}).where(eq(organizations.id,req.auth.organization.id)).returning();
  res.json({data:row});
 }catch(error){if(error instanceof z.ZodError)return res.status(400).json({error:{code:"VALIDATION_ERROR",details:error.issues}});next(error)}
});
