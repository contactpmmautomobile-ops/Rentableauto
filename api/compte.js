import { base, utilisateur } from "./_commun.js";
// Suppression définitive du compte connecté et de toutes ses données
export default async function handler(req, res) {
  if (req.method !== "DELETE") return res.status(405).json({ erreur: "methode" });
  try {
    const u = await utilisateur(req);
    if (!u) return res.status(401).json({ erreur: "connexion" });
    const [abo] = await base(`/rest/v1/subscriptions?select=stripe_subscription_id&user_id=eq.${u.id}`);
    if (abo?.stripe_subscription_id) return res.status(409).json({ erreur: "abonnement" });
    await base(`/auth/v1/admin/users/${u.id}`, { method: "DELETE" });
    res.status(200).json({ ok: true });
  } catch (e) { console.error(e.message); res.status(500).json({ erreur: "serveur" }); }
}
