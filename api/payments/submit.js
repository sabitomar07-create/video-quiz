import { requireUser, supabaseAdmin, json, method } from "../../lib/server.js";
const PLANS=["pro","premium"];
export default async function handler(req,res){
 if(!method(req,res,["POST"])) return;
 try{
  const user=await requireUser(req),{plan,method:paymentMethod,reference,amount}=req.body||{};
  if(!PLANS.includes(plan)||!["vodafone_cash","instapay"].includes(paymentMethod)||typeof reference!=="string"||reference.trim().length<5||reference.length>120) return json(res,400,{error:"Choose a plan and payment method, and enter a valid transfer reference."});
  const expected=({pro:Number(process.env.PRO_PRICE_EGP),premium:Number(process.env.PREMIUM_PRICE_EGP)})[plan];
  if(!Number.isFinite(expected)||expected<=0) return json(res,503,{error:"Plan prices have not been configured yet."});
  if(Number(amount)!==expected) return json(res,400,{error:"The submitted amount does not match the configured plan price."});
  const db=supabaseAdmin();
  const {data,error}=await db.from("payment_requests").insert({user_id:user.id,plan,payment_method:paymentMethod,reference:reference.trim(),amount_egp:expected,status:"pending"}).select("id,status,created_at").single();
  if(error) throw error;
  return json(res,201,{request:data,message:"Transfer submitted. Your plan activates after an administrator verifies the payment."});
 }catch(e){return json(res,e.status||500,{error:e.message||"Could not submit payment request."});}
}
