import { requireUser, supabaseAdmin, json, method } from "../../lib/server.js";
export default async function handler(req,res){
 if(!method(req,res,["GET"])) return;
 try{const user=await requireUser(req),db=supabaseAdmin();
 const [{data:requests,error:rErr},{data:subscriptions,error:sErr}]=await Promise.all([
 db.from("payment_requests").select("id,plan,payment_method,amount_egp,status,created_at,reviewed_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(20),
 db.from("subscriptions").select("id,plan,status,provider,created_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(10)]);
 if(rErr)throw rErr;if(sErr)throw sErr;return json(res,200,{requests,subscriptions});
 }catch(e){return json(res,e.status||500,{error:e.message||"Could not load payment status."});}
}
