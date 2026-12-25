import { cpSync, mkdirSync } from "node:fs";
mkdirSync("public/fonts", { recursive: true });
cpSync("node_modules/@supabase/supabase-js/dist/umd/supabase.js", "public/supabase.js");
for (const [f, ws] of [["barlow", [400, 500, 600]], ["barlow-condensed", [600, 700]]])
  for (const w of ws) { const n = `${f}-latin-${w}-normal.woff2`; cpSync(`node_modules/@fontsource/${f}/files/${n}`, `public/fonts/${n}`); }
