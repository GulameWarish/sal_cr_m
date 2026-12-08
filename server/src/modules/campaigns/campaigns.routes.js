import { Router } from "express";
import { and,desc,eq,isNotNull,isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { campaigns,campaignRecipients,customerConsents,customers } from "../../db/schema/index.js";
import { requireAuth,requireCsrf,requireRoles } from "../../middleware/auth.js";
import { sendApprovedWhatsAppTemplate,whatsAppConfigured } from "../../providers/whatsapp.provider.js";

export const campaignsRouter=Router();
campaignsRouter.use(requireAuth,requireCsrf);

const campaignSchema=z.object({
 name:z.string().trim().min(2).max(160),
 channel:z.enum(["whatsapp","sms","email"]),
 subject:z.string().max(200).optional(),
 message:z.string().trim().min(2).max(5000),
 segment:z.object({
  type:z.enum(["all","vip","inactive","birthday_month"]).default("all"),
  daysSinceVisit:z.coerce.number().int().positive().max(730).optional(),
  minimumSpend:z.coerce.number().min(0).optional(),
  templateName:z.string().trim().max(512).optional(),
  templateLanguage:z.string().trim().max(20).default("en"),
  templateComponents:z.array(z.any()).optional()
 }).default({type:"all",templateLanguage:"en"}),
 scheduledAt:z.string().datetime().optional()
});

async function getEligibleRecipients(campaign,orgId){
 const channel=campaign.channel;
 const consentChannel=channel;
 const rows=await db.select({
  id:customers.id,fullName:customers.fullName,phone:customers.phone,email:customers.email,
  lifetimeSpend:customers.lifetimeSpend,lastVisitAt:customers.lastVisitAt,dateOfBirth:customers.dateOfBirth
 }).from(customers).innerJoin(customerConsents,and(
  eq(customerConsents.customerId,customers.id),
  eq(customerConsents.organizationId,orgId),
  eq(customerConsents.channel,consentChannel),
  isNotNull(customerConsents.grantedAt),
  isNull(customerConsents.revokedAt)
 )).where(and(eq(customers.organizationId,orgId),eq(customers.status,"active")));
 const segment=campaign.segment||{type:"all"};
 const today=new Date();
 return rows.filter(customer=>{
  if(segment.type==="vip"&&Number(customer.lifetimeSpend)<Number(segment.minimumSpend??15000))return false;
  if(segment.type==="inactive"){
   const days=Number(segment.daysSinceVisit??60);
   return !customer.lastVisitAt||((today-new Date(customer.lastVisitAt))/86400000)>=days;
  }
  if(segment.type==="birthday_month"){
   if(!customer.dateOfBirth)return false;
   return new Date(customer.dateOfBirth).getUTCMonth()===today.getUTCMonth();
  }
  return true;
 });
}

campaignsRouter.get("/",async(req,res,next)=>{
 try{
  const rows=await db.select().from(campaigns).where(eq(campaigns.organizationId,req.auth.organization.id)).orderBy(desc(campaigns.createdAt)).limit(100);
  res.json({data:rows});
 }catch(error){next(error)}
});

campaignsRouter.post("/",requireRoles("owner","admin","manager"),async(req,res,next)=>{
 try{
  const input=campaignSchema.parse(req.body);
  const segment={...input.segment};
  const [created]=await db.insert(campaigns).values({
   organizationId:req.auth.organization.id,name:input.name,channel:input.channel,
   subject:input.subject||null,message:input.message,segment,
   status:input.scheduledAt?"scheduled":"draft",
   scheduledAt:input.scheduledAt?new Date(input.scheduledAt):null,
   createdBy:req.auth.user.id
  }).returning();
  res.status(201).json({data:created});
 }catch(error){
  if(error instanceof z.ZodError)return res.status(400).json({error:{code:"VALIDATION_ERROR",details:error.issues}});
  next(error);
 }
});

campaignsRouter.post("/:id/preview",requireRoles("owner","admin","manager"),async(req,res,next)=>{
 try{
  const [campaign]=await db.select().from(campaigns).where(and(eq(campaigns.id,req.params.id),eq(campaigns.organizationId,req.auth.organization.id))).limit(1);
  if(!campaign)return res.status(404).json({error:{code:"CAMPAIGN_NOT_FOUND",message:"Campaign not found."}});
  const recipients=await getEligibleRecipients(campaign,req.auth.organization.id);
  res.json({data:{campaignId:campaign.id,channel:campaign.channel,eligibleRecipients:recipients.length,consentRequired:true,providerReady:campaign.channel==="whatsapp"?whatsAppConfigured():false}});
 }catch(error){next(error)}
});

campaignsRouter.post("/:id/send",requireRoles("owner","admin","manager"),async(req,res,next)=>{
 try{
  const [campaign]=await db.select().from(campaigns).where(and(eq(campaigns.id,req.params.id),eq(campaigns.organizationId,req.auth.organization.id))).limit(1);
  if(!campaign)return res.status(404).json({error:{code:"CAMPAIGN_NOT_FOUND",message:"Campaign not found."}});
  if(campaign.channel!=="whatsapp")return res.status(501).json({error:{code:"CHANNEL_NOT_CONFIGURED",message:"SMS and email adapters are not configured yet."}});
  const segment=campaign.segment||{};
  if(!segment.templateName)return res.status(400).json({error:{code:"APPROVED_TEMPLATE_REQUIRED",message:"Enter an approved WhatsApp template name before sending."}});
  if(!whatsAppConfigured())return res.status(503).json({error:{code:"WHATSAPP_NOT_CONFIGURED",message:"WhatsApp Business provider credentials are missing. No messages were sent."}});

  const recipients=await getEligibleRecipients(campaign,req.auth.organization.id);
  const limited=recipients.slice(0,100);
  await db.update(campaigns).set({status:"processing",recipientsCount:limited.length,updatedAt:new Date()}).where(eq(campaigns.id,campaign.id));
  let sent=0,failed=0;
  for(const recipient of limited){
   const [entry]=await db.insert(campaignRecipients).values({campaignId:campaign.id,customerId:recipient.id,status:"pending"}).onConflictDoNothing().returning();
   if(!entry)continue;
   try{
    const providerResult=await sendApprovedWhatsAppTemplate({
     to:recipient.phone,templateName:segment.templateName,
     language:segment.templateLanguage||"en",components:segment.templateComponents||[]
    });
    await db.update(campaignRecipients).set({status:"sent",providerMessageId:providerResult.messageId,sentAt:new Date()}).where(eq(campaignRecipients.id,entry.id));
    sent++;
   }catch(sendError){
    await db.update(campaignRecipients).set({status:"failed",failureReason:sendError.message.slice(0,1000)}).where(eq(campaignRecipients.id,entry.id));
    failed++;
   }
  }
  await db.update(campaigns).set({status:failed===limited.length&&sent===0?"failed":"sent",sentAt:new Date(),updatedAt:new Date()}).where(eq(campaigns.id,campaign.id));
  res.json({data:{campaignId:campaign.id,eligible:recipients.length,processed:sent+failed,sent,failed,limitApplied:recipients.length>100}});
 }catch(error){next(error)}
});
