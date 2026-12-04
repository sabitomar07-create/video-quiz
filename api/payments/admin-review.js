import { requireUser, supabaseAdmin, json, method } from "../../lib/server.js";
export default async function handler(req,res){
 if(!method(req,res,["POST"])) return;
 try{
  const actor=await requireUser(req),admins=(process.env.BILLING_ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
  if(!actor.email||!admins.includes(actor.email.toLowerCase())) return json(res,403,{error:"Administrator access required."});
  const {requestId,decision}=req.body||{};
  if(typeof requestId!=="string"||!["approve","reject"].includes(decision)) return json(res,400,{error:"Invalid review request."});
  const db=supabaseAdmin();
  const {data:request,error}=await db.from("payment_requests").select("id,user_id,plan,status").eq("id",requestId).single();
  if(error||!request) return json(res,404,{error:"Payment request not found."});
  if(request.status!=="pending") return json(res,409,{error:"This payment request has already been reviewed."});
  const status=decision==="approve"?"approved":"rejected";
  const {error:updateError}=await db.from("payment_requests").update({status,reviewed_by:actor.id,reviewed_at:new Date().toISOString()}).eq("id",requestId).eq("status","pending");
  if(updateError) throw updateError;
  if(decision==="approve"){
   const {error:profileError}=await db.from("profiles").update({plan:request.plan}).eq("id",request.user_id);
   if(profileError) throw profileError;
   await db.from("subscriptions").insert({user_id:request.user_id,plan:request.plan,status:"active",provider: "manual_transfer",payment_request_id:request.id});
  }
  return json(res,200,{id:requestId,status});
 }catch(e){return json(res,e.status||500,{error:e.message||"Could not review payment."});}
}
