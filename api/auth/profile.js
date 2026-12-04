import { requireUser, supabaseAdmin, json, method } from "../../lib/server.js";
export default async function handler(req,res) {
  if (!method(req,res,["GET"])) return;
  try {
    const user = await requireUser(req);
    const db = supabaseAdmin();
    const { data: profile, error } = await db.from("profiles").select("id,email,display_name,plan,created_at").eq("id",user.id).maybeSingle();
    if (error) throw error;
    return json(res,200,{ user:{ id:user.id,email:user.email }, profile:profile || { id:user.id,email:user.email,plan:"free" } });
  } catch(e) { return json(res,e.status || 500,{error:e.message || "Could not load profile."}); }
}
