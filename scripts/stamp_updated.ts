// Pre-render hook (_quarto.yml project.pre-render): writes today's date into the
// "(Site last updated ...)" note in the navbar script, e.g. "1.Dec.2026".
const file = "assets/navbar_title_home.html";
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const d = new Date();
const stamp = `${d.getDate()}.${months[d.getMonth()]}.${d.getFullYear()}`;
const html = Deno.readTextFileSync(file);
const out = html.replace(/\(Site last updated [^)]*\)/, `(Site last updated ${stamp})`);
if (out !== html) Deno.writeTextFileSync(file, out);
