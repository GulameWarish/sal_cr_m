import "dotenv/config";
import { z } from "zod";
const schema = z.object({
 NODE_ENV:z.enum(["development","test","production"]).default("development"),
 PORT:z.coerce.number().int().positive().default(4000),
 WEB_ORIGIN:z.string().url().default("http://localhost:5173"),
 APP_BASE_URL:z.string().url().default("http://localhost:5173"),
 DATABASE_URL:z.string().optional().or(z.literal("")),
 DATABASE_URL_DIRECT:z.string().optional().or(z.literal("")),
 SESSION_TTL_DAYS:z.coerce.number().int().min(1).max(30).default(7),
 COOKIE_DOMAIN:z.string().optional().or(z.literal(""))
});
const p=schema.safeParse(process.env);
if(!p.success){console.error("Invalid environment configuration:",p.error.flatten().fieldErrors);process.exit(1);}
export const env={...p.data,DATABASE_URL:p.data.DATABASE_URL||undefined,DATABASE_URL_DIRECT:p.data.DATABASE_URL_DIRECT||undefined,COOKIE_DOMAIN:p.data.COOKIE_DOMAIN||undefined};
