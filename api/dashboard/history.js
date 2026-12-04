import { requireUser, supabaseAdmin, json, method } from "../../lib/server.js";
export default async function handler(req,res) {
  if(!method(req,res,["GET"])) return;
  try { const user=await requireUser(req), db=supabaseAdmin();
    const {data,error}=await db.from("quizzes").select("id,source_title,source_type,question_count,score,created_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(100);
    if(error) throw error; return json(res,200,{quizzes:data || []});
  } catch(e){ return json(res,e.status || 500,{error:e.message || "Could not load quiz history."}); }
}
