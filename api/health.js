import { json, method } from "../lib/server.js";
export default async function handler(req,res){
 if(!method(req,res,["GET"])) return;
 const configured={gemini:Boolean(process.env.GEMINI_API_KEY),supabase:Boolean(process.env.SUPABASE_URL&&process.env.SUPABASE_ANON_KEY&&process.env.SUPABASE_SERVICE_ROLE_KEY),blob:Boolean(process.env.BLOB_READ_WRITE_TOKEN),billing:Boolean(process.env.PRO_PRICE_EGP&&process.env.PREMIUM_PRICE_EGP&&process.env.BILLING_ADMIN_EMAILS)};
 return json(res,200,{status:Object.values(configured).every(Boolean)?"ready":"needs_configuration",services:configured});
}
