# Rentableauto, version hébergée

Site statique (`public/`), deux fonctions serveur (`api/`), base et comptes sur Supabase.

## Avant la mise en ligne
1. Fait le 25/12/2026 : migrations Supabase appliquées (complement_v2, ai_budget).
2. Vercel : créer le projet, puis saisir `SUPABASE_SECRET_KEY` et `ANTHROPIC_API_KEY` pour Production. Ne jamais mettre une clé secrète dans le code.
3. Anthropic : fixer un plafond de dépense mensuel sur la clé.
4. Supabase > Authentication > URL Configuration : mettre l'adresse du site en Site URL et en Redirect URL.
5. Supabase > Authentication > SMTP : brancher un service d'envoi. Sans lui, seuls les membres de l'équipe Supabase reçoivent les e-mails.
6. Supabase > Authentication : mot de passe de 10 caractères minimum, confirmation d'e-mail activée.
7. Compléter `public/legal.html`.

## Limites connues
- La limite de 5 véhicules en stock est contrôlée par l'application, pas par la base.
- Le paiement Stripe n'est pas branché : les offres payantes se règlent à la main dans `subscriptions`.
