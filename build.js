/* ---
   MOTORE DI BUILD v2.1 (Production Ready + Design-Aware)
   Strategia: HTML Statico, Zero Dipendenze, SEO-Perfetto.
--- */

const fs = require('fs');
const path = require('path');

// --- 1. Definizione Percorsi ---
const paths = {
  data: path.join(__dirname, '_data', 'articles.json'),
  homeTemplate: path.join(__dirname, '_templates', 'template-home.html'),
  categoryTemplate: path.join(__dirname, '_templates', 'template-category.html'),
  outputDir: __dirname,
  categoryDir: path.join(__dirname, 'categorie')
};
const baseURL = "https://controllozucchero.it"; // ⚠️ IMPORTANTE: Sostituisci

// --- 2. Funzioni Helper ---

function slugify(text) {
  // Rimuove l'emoji iniziale e converte
  const cleanText = text.replace(/^[^\w\s]+\s*/, '');
  return cleanText
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatDate(isoDate) {
  const options = { year: 'numeric', month: 'long', day: 'numeric' };
  return new Date(isoDate).toLocaleDateString('it-IT', options);
}

function createCardHTML(article, isCategoryPage = false) {
  const pathPrefix = isCategoryPage ? '../' : '';
  
  // v2.1: Aggiunto data-category per lo styling CSS
  const categoriesHTML = article.categories.map(cat => 
    `<span class="category-tag" data-category="${cat}">${cat}</span>`
  ).join(' ');

  return `
    <li class="article-card">
      <h2><a href="${pathPrefix}${article.file}">${article.title}</a></h2>
      <div class="meta">
        <strong>📅 ${formatDate(article.date)}</strong> | 
        ${categoriesHTML}
      </div>
      <p>${article.excerpt}</p>
      <a href="${pathPrefix}${article.file}" class="read-more">Leggi Articolo →</a>
    </li>
  `;
}

// --- 3. Funzioni di Build SEO (UPGRADE) ---

async function generateSitemap(articles, allCategories) {
  let sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
  sitemap += `  <url><loc>${baseURL}/</loc><priority>1.0</priority></url>\n`;

  // Pagine statiche
  sitemap += `  <url><loc>${baseURL}/chi-siamo.html</loc><priority>0.5</priority></url>\n`;
  sitemap += `  <url><loc>${baseURL}/contatti.html</loc><priority>0.5</priority></url>\n`;
  sitemap += `  <url><loc>${baseURL}/privacy-policy.html</loc><priority>0.3</priority></url>\n`;

  articles.forEach(article => {
    sitemap += `  <url><loc>${baseURL}/${article.file}</loc><lastmod>${article.date}</lastmod><priority>0.8</priority></url>\n`;
  });

  allCategories.forEach(category => {
    const catSlug = slugify(category);
    sitemap += `  <url><loc>${baseURL}/categorie/${catSlug}.html</loc><priority>0.7</priority></url>\n`;
  });

  sitemap += `</urlset>`;
  await fs.promises.writeFile(path.join(paths.outputDir, 'sitemap.xml'), sitemap);
  console.log("✅ sitemap.xml generato.");
}

async function generateRobotsTxt() {
  const content = `User-agent: *
Allow: /
Sitemap: ${baseURL}/sitemap.xml`;
  await fs.promises.writeFile(path.join(paths.outputDir, 'robots.txt'), content);
  console.log("✅ robots.txt generato.");
}

async function generateRSS(articles) {
  let feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>ControlloZucchero.it Blog</title>
  <link>${baseURL}</link>
  <description>Guide Scientifiche per il Controllo Naturale della Glicemia</description>
  <language>it-it</language>
  <atom:link href="${baseURL}/feed.xml" rel="self" type="application/rss+xml" />\n`;

  // Usa "articles" من json.articles بدلاً من "json.articles"
  const articlesToFeed = articles.slice(0, 20); // استخدام المتغير الصحيح
  
  articlesToFeed.forEach(article => {
    feed += `  <item>
    <title>${article.title}</title>
    <link>${baseURL}/${article.file}</link>
    <description><![CDATA[${article.excerpt}]]></description>
    <pubDate>${new Date(article.date).toUTCString()}</pubDate>
    <guid>${baseURL}/${article.file}</guid>
  </item>\n`;
  });

  feed += `</channel></rss>`;
  await fs.promises.writeFile(path.join(paths.outputDir, 'feed.xml'), feed);
  console.log("✅ feed.xml (RSS) generato.");
}


// --- 4. Funzione Principale (Main Build) ---
async function buildSite() {
  console.log("🚀 Inizio build sito statico (v2.1 Production-Ready)...");
  
  try {
    // تصحيح: قراءة البيانات من الملف
    const articlesData = await fs.promises.readFile(paths.data, 'utf8');
    const json = JSON.parse(articlesData); // تحليل JSON
    const articles = json.articles; // استخراج مصفوفة المقالات
    
    if (!articles || !Array.isArray(articles)) {
        throw new Error("Formato 'articles.json' non corretto. Assicurati che sia un oggetto con una chiave 'articles' che è un array.");
    }

    articles.sort((a, b) => new Date(b.date) - new Date(a.date));
    console.log(`📰 [1/4] Trovati ${articles.length} articoli.`);

    const homeTemplate = await fs.promises.readFile(paths.homeTemplate, 'utf8');
    const categoryTemplate = await fs.promises.readFile(paths.categoryTemplate, 'utf8');

    const allCategories = new Set(articles.flatMap(a => a.categories));
    console.log(`📁 [2/4] Trovate ${allCategories.size} categorie uniche.`);

    // --- Generazione index.html ---
    const homeArticlesHTML = articles.map(article => createCardHTML(article, false)).join('\n');
    const categoryLinksHTML = Array.from(allCategories).map(cat => {
      const catSlug = slugify(cat);
      return `<a href="categorie/${catSlug}.html" class="category-link" data-category="${cat}">${cat}</a>`;
    }).join('\n');

    let finalHomeHTML = homeTemplate
      .replace('', homeArticlesHTML)
      .replace('', categoryLinksHTML); 

    await fs.promises.writeFile(path.join(paths.outputDir, 'index.html'), finalHomeHTML);
    console.log("✅ [3/4] index.html generato.");

    // --- Generazione Pagine Categoria ---
    if (!fs.existsSync(paths.categoryDir)) {
      await fs.promises.mkdir(paths.categoryDir);
    }

    for (const category of allCategories) {
      const categoryArticles = articles.filter(a => a.categories.includes(category));
      const categoryArticlesHTML = categoryArticles.map(article => createCardHTML(article, true)).join('\n');
      
      const categorySlug = slugify(category);
      const cleanCategoryName = category.replace(/^[^\w\s]+\s*/, '');
      
      let finalCategoryHTML = categoryTemplate
        .replace(/{{CATEGORY_NAME}}/g, category)
        .replace(/{{CATEGORY_NAME_CLEAN}}/g, cleanCategoryName)
        .replace('', categoryArticlesHTML);

      await fs.promises.writeFile(path.join(paths.categoryDir, `${categorySlug}.html`), finalCategoryHTML);
    }
    console.log(`✅ [4.A/4] Pagine Categoria generate.`);

    // --- Generazione File SEO ---
    await generateSitemap(articles, allCategories);
    await generateRobotsTxt();
    await generateRSS(articles); // تمرير "articles"
    console.log("✅ [4.B/4] File SEO (Sitemap, Robots, RSS) generati.");

    console.log("\n🏁 Build completato con successo! Pronto per Cloudflare Pages.");

  } catch (error) {
    console.error("❌ ERRORE DURANTE IL BUILD:", error);
    process.exit(1); 
  }
}

// Avvia il build
buildSite();

