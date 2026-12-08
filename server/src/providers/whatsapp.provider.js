import { env } from "../config/env.js";

export function whatsAppConfigured(){
 return Boolean(process.env.WHATSAPP_ACCESS_TOKEN&&process.env.WHATSAPP_PHONE_NUMBER_ID&&process.env.WHATSAPP_GRAPH_VERSION);
}

export async function sendApprovedWhatsAppTemplate({to,templateName,language="en",components=[]}){
 if(!whatsAppConfigured()){
  const error=new Error("WhatsApp Business API is not configured. No message was sent.");
  error.code="WHATSAPP_NOT_CONFIGURED";throw error;
 }
 const recipient=String(to||"").replace(/[^0-9]/g,"");
 if(recipient.length<10||recipient.length>15){
  const error=new Error("Recipient phone number must be in international E.164 format.");
  error.code="INVALID_RECIPIENT";throw error;
 }
 const url=`https://graph.facebook.com/${process.env.WHATSAPP_GRAPH_VERSION}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
 const response=await fetch(url,{
  method:"POST",
  headers:{Authorization:`Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,"Content-Type":"application/json"},
  body:JSON.stringify({
   messaging_product:"whatsapp",recipient_type:"individual",to:recipient,type:"template",
   template:{name:templateName,language:{code:language},components}
  }),
  signal:AbortSignal.timeout(15000)
 });
 const result=await response.json().catch(()=>({}));
 if(!response.ok){
  const message=result.error?.message||"WhatsApp provider rejected the message.";
  const error=new Error(message);error.code="WHATSAPP_PROVIDER_ERROR";throw error;
 }
 const messageId=result.messages?.[0]?.id;
 if(!messageId)throw new Error("WhatsApp provider did not return a message ID.");
 return {messageId};
}
