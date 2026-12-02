/**
 * 产生给搜索引擎和 AI 读的资料（SEO / AEO / GEO），写进 index.html 的 <!-- SEO:... --> 区块，另外写 sitemap.xml、llms.txt。
 * 资料改了（data.js）就重跑：node tools/seo.js
 * 只用名字、职位、作品资料；不放学生电邮、IG。
 */
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
global.window = {};
require(path.join(ROOT, "data.js"));
const { students, works } = window.EXPO_DATA;

const BASE = "https://wffff006.github.io/nian-nian-bu-wang/";
const NAME = "念廿不忘 · 华仁中学第廿届美术与设计科毕业画展";
const NAME_EN = "Nian Nian Bu Wang · The 20th Art & Design Graduation Exhibition, Chinese High School Batu Pahat";
const DESC = "峇株吧辖华仁中学第廿届美术与设计科毕业画展线上展厅：12 位毕业生、" + works.length + " 件作品、3D 陶艺、电子画册、活动回顾与留言墙。实体展览在 BP Mall（2026 年 11 月 7–9 日）和华中展览厅（2026 年 11 月 16–19 日）。";
const SCHOOL = { "@type": "EducationalOrganization", name: "峇株吧辖华仁中学 Chinese High School Batu Pahat", sameAs: ["https://www.instagram.com/artdesignchsbp/"] };
const byId = Object.fromEntries(students.map((s) => [s.id, s]));
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": BASE + "#website", url: BASE, name: NAME, alternateName: NAME_EN, inLanguage: ["zh-Hans", "en"] },
    {
      "@type": "ExhibitionEvent", "@id": BASE + "#exhibition", name: NAME, alternateName: NAME_EN, description: DESC, url: BASE, image: BASE + "og.jpg",
      startDate: "2026-11-07", endDate: "2026-11-19", eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/MixedEventAttendanceMode", organizer: SCHOOL, inLanguage: ["zh-Hans", "en"],
      location: [{ "@type": "Place", name: "BP Mall, Batu Pahat, Johor" }, { "@type": "Place", name: "华中展览厅，峇株吧辖华仁中学（Batu Pahat, Johor）" }, { "@type": "VirtualLocation", url: BASE }],
      subEvent: [
        { "@type": "ExhibitionEvent", name: "念廿不忘 · BP Mall 场", startDate: "2026-11-07T10:00:00+08:00", endDate: "2026-11-09T22:00:00+08:00", location: { "@type": "Place", name: "BP Mall, Batu Pahat, Johor" } },
        { "@type": "ExhibitionEvent", name: "念廿不忘 · 华中展览厅场", startDate: "2026-11-16T07:30:00+08:00", endDate: "2026-11-19T15:00:00+08:00", location: { "@type": "Place", name: "华中展览厅，峇株吧辖华仁中学" } },
      ],
      performer: students.map((s) => ({ "@type": "Person", name: s.name, alternateName: s.en })),
    },
    {
      "@type": "CollectionPage", "@id": BASE + "#works", url: BASE + "#works", name: "作品库 · " + NAME, about: { "@id": BASE + "#exhibition" },
      mainEntity: {
        "@type": "ItemList", numberOfItems: works.length,
        itemListElement: works.map((w, i) => ({
          "@type": "ListItem", position: i + 1,
          item: { "@type": "VisualArtwork", name: w.t, artMedium: w.m || undefined, size: w.size || undefined, description: w.d || undefined,
            creator: byId[w.sid] ? { "@type": "Person", name: byId[w.sid].name, alternateName: byId[w.sid].en } : undefined },
        })),
      },
    },
  ],
};

const head = [
  `<link rel="canonical" href="${BASE}">`,
  `<link rel="alternate" hreflang="zh-Hans" href="${BASE}">`,
  `<link rel="alternate" hreflang="en" href="${BASE}?lang=en">`,
  `<link rel="alternate" hreflang="x-default" href="${BASE}">`,
  `<meta property="og:url" content="${BASE}">`,
  `<meta property="og:image" content="${BASE}og.jpg">`,
  `<meta property="og:locale" content="zh_CN"><meta property="og:locale:alternate" content="en_MY">`,
  `<meta name="robots" content="index,follow,max-image-preview:large">`,
  `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>`,
].join("\n");

// 不跑 JS 的爬虫（很多 AI 爬虫）看得到的文字
const nos = `<noscript><div style="max-width:720px;margin:2rem auto;padding:0 1rem;font-family:serif;line-height:1.7">
<h2>${esc(NAME)}</h2><p>${esc(DESC)}</p>
<h3>毕业生 Graduates</h3><ul>${students.map((s) => `<li>${esc(s.name)} ${esc(s.en)}${s.role ? `（${esc(s.role)}）` : ""}</li>`).join("")}</ul>
<h3>作品 Works（${works.length}）</h3><ul>${works.map((w) => `<li>《${esc(w.t)}》${byId[w.sid] ? " · " + esc(byId[w.sid].name) : ""}${w.m ? " · " + esc(w.m) : ""}${w.size ? " · " + esc(w.size) : ""}</li>`).join("")}</ul>
</div></noscript>`;

let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const put = (s, tag, body, anchor) => {
  const block = `<!-- SEO:${tag} -->\n${body}\n<!-- /SEO:${tag} -->`;
  const re = new RegExp(`<!-- SEO:${tag} -->[\\s\\S]*?<!-- /SEO:${tag} -->`);
  return re.test(s) ? s.replace(re, block) : s.replace(anchor, (m) => (anchor === "</head>" ? block + "\n" + m : m + "\n" + block));
};
// 旧的相对路径 og:image 拿掉，用上面的完整网址
html = html.replace(/<meta property="og:image" content="og\.jpg">\n?/, "");
html = put(html, "HEAD", head, "</head>");
html = put(html, "NOSCRIPT", nos, "<body>");
fs.writeFileSync(path.join(ROOT, "index.html"), html);

fs.writeFileSync(path.join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${BASE}</loc><changefreq>monthly</changefreq><priority>1.0</priority></url>
<url><loc>${BASE}wishes.html</loc><changefreq>weekly</changefreq><priority>0.6</priority></url>
</urlset>
`);

fs.writeFileSync(path.join(ROOT, "llms.txt"), `# ${NAME}

> ${DESC}
> ${NAME_EN}. Online gallery: ${BASE}

## 展览 Exhibition
- BP Mall（Batu Pahat）：2026-11-07 至 11-09，10:00–22:00
- 华中展览厅（峇株吧辖华仁中学）：2026-11-16 至 11-19，07:30–15:00
- 主办：峇株吧辖华仁中学美术与设计科 · Instagram @artdesignchsbp

## 毕业生 Graduates
${students.map((s) => `- ${s.name} ${s.en}${s.role ? `（${s.role}）` : ""}`).join("\n")}

## 页面 Pages
- 线上展厅（作品、3D 陶艺、电子画册、活动回顾、比赛成绩）：${BASE}
- 英文版：${BASE}?lang=en
- 留言墙：${BASE}wishes.html
`);
console.log("OK", students.length, "students,", works.length, "works");
