const URL_SB = process.env.SUPABASE_URL, CLE = process.env.SUPABASE_SECRET_KEY || "";
// Les anciennes clés service_role (JWT) demandent aussi l'en-tête Authorization
const entetes = () => ({ apikey: CLE, "content-type": "application/json", ...(CLE.startsWith("eyJ") ? { authorization: "Bearer " + CLE } : {}) });

export async function base(chemin, options = {}) {
  const r = await fetch(URL_SB + chemin, { ...options, headers: { ...entetes(), ...options.headers } });
  if (!r.ok) throw new Error("Supabase " + r.status);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
export async function utilisateur(req) {
  const jeton = /^Bearer (.+)$/.exec(req.headers.authorization || "")?.[1];
  if (!jeton || !URL_SB || !CLE) return null;
  const r = await fetch(URL_SB + "/auth/v1/user", { headers: { apikey: CLE, authorization: "Bearer " + jeton } });
  return r.ok ? r.json() : null;
}
