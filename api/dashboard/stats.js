import { requireUser, supabaseAdmin, json, method, planLimits } from "../../lib/server.js";
export default async function handler(req,res) {
  if (!method(req,res,["GET"])) return;
  try {
    const user=await requireUser(req), db=supabaseAdmin();
    const [{data:profile,error:pErr},{data:quizzes,error:qErr}] = await Promise.all([
      db.from("profiles").select("plan").eq("id",user.id).maybeSingle(),
      db.from("quizzes").select("id,source_title,question_count,score,created_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(50)
    ]);
    if(pErr) throw pErr; if(qErr) throw qErr;
    const plan=profile?.plan || "free";
    const start=new Date(); start.setDate(1); start.setHours(0,0,0,0);
    const {count,error:cErr}=await db.from("usage_events").select("id",{count:"exact",head:true}).eq("user_id",user.id).gte("created_at",start.toISOString());
    if(cErr) throw cErr;
    return json(res,200,{plan,limit:planLimits(plan).monthly,used:count || 0,quizCount:quizzes.length,averageScore:quizzes.length ? Math.round(quizzes.reduce((a,q)=>a+(q.score ?? 0),0)/quizzes.length) : 0,recent:quizzes});
  } catch(e) { return json(res,e.status || 500,{error:e.message || "Could not load dashboard."}); }
}
