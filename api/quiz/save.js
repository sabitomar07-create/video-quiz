import { requireUser, supabaseAdmin, json, method, planLimits } from "../../lib/server.js";
export default async function handler(req,res) {
  if(!method(req,res,["POST"])) return;
  try {
    const user=await requireUser(req), body=req.body || {};
    const questions=Array.isArray(body.questions)?body.questions:[];
    if(!questions.length || questions.length>25) return json(res,400,{error:"Quiz must contain 1–25 questions."});
    const safeQuestions=questions.map(q=>({question:String(q.question||"").slice(0,2000),options:Array.isArray(q.options)?q.options.map(x=>String(x).slice(0,500)).slice(0,4):[],answerIndex:Number(q.answerIndex)||0,explanations:Array.isArray(q.explanations)?q.explanations.map(x=>String(x).slice(0,1000)).slice(0,4):[],seconds:Math.max(0,Number(q.seconds)||0)}));
    const db=supabaseAdmin();
    const {data:profile}=await db.from("profiles").select("plan").eq("id",user.id).maybeSingle();
    const {data,error}=await db.from("quizzes").insert({user_id:user.id,source_type:body.sourceType==="youtube"?"youtube":"upload",source_title:String(body.title||"Untitled quiz").slice(0,180),question_count:safeQuestions.length,score:Number.isFinite(Number(body.score))?Math.max(0,Math.min(100,Number(body.score))):null,quiz_data:{summary:String(body.summary||"").slice(0,5000),questions:safeQuestions}}).select("id").single();
    if(error) throw error;
    const usage=await db.from("usage_events").insert({user_id:user.id,event_type:"quiz_generated",metadata:{quiz_id:data.id,plan:profile?.plan||"free"}});
    if(usage.error) throw usage.error;
    return json(res,201,{id:data.id});
  } catch(e){ return json(res,e.status || 500,{error:e.message || "Could not save quiz."}); }
}
