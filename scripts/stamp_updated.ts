// Pre-render hook (_quarto.yml project.pre-render): writes today's date into the
// "Updated dd.mm.yy" note in the navbar script, e.g. "Updated 01.12.26".
const file = "assets/navbar_title_home.html";
const d = new Date();
const p = (n: number) => String(n).padStart(2, "0");
const stamp = `${p(d.getDate())}.${p(d.getMonth() + 1)}.${p(d.getFullYear() % 100)}`;
const html = Deno.readTextFileSync(file);
const out = html.replace(/(id="site-updated"[^>]*>)[^<]*/, `$1Updated ${stamp}`);
if (out !== html) Deno.writeTextFileSync(file, out);
