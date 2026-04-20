/**
 * Lexplorer — Universal Regulation Parser
 *
 * Converts all regulation source data to canonical RegulationData JSON.
 * Sources:
 *   - GDPR/AI Act: existing JS data files (ExistingStuff)
 *   - DORA: markdown file (dora-explorer-deploy)
 *
 * Output: packages/data/{gdpr,ai-act,dora}.json + regulations.json (index)
 *
 * Run: npm run parse (from monorepo root)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const DATA_OUT = path.join(ROOT, 'packages/data');

const EXISTING = path.resolve(
  __dirname,
  '../../ExistingStuff (GDPR AI Act)/src/data'
);
const DORA_MD = path.resolve(
  __dirname,
  '../../../../scratch/gas_project/dora-explorer-deploy/data/dora.md'
);

// ── Shared utilities ──────────────────────────────────────────────────────────

function romanToInt(s) {
  const map = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let result = 0;
  for (let i = 0; i < s.length; i++) {
    const cur = map[s[i]];
    const nxt = map[s[i + 1]];
    if (nxt && cur < nxt) result -= cur;
    else result += cur;
  }
  return result;
}

function extractArticleRefs(text) {
  const refs = new Set();
  const pattern = /\bArticles?\s+(\d+)/g;
  let m;
  while ((m = pattern.exec(text)) !== null) refs.add(parseInt(m[1], 10));
  return Array.from(refs).sort((a, b) => a - b);
}

/**
 * Parse a flat article content string into structured paragraphs.
 * Handles: numbered paragraphs, lettered points (a)(b), roman sub-points (i)(ii).
 */
function parseArticleContent(content) {
  if (!content) return [{ id: '', number: null, text: '', points: [] }];

  const lines = content.split('\n');
  const paragraphs = [];
  let curPara = null;
  let curPoint = null;
  let curSub = null;

  const blocks = [];
  let buf = [];
  for (const line of lines) {
    if (line.trim() === '') {
      if (buf.length) { blocks.push(buf.join('\n')); buf = []; }
    } else {
      buf.push(line);
    }
  }
  if (buf.length) blocks.push(buf.join('\n'));

  for (const block of blocks) {
    const lines2 = block.split('\n');
    const firstLine = lines2[0];
    const rest = lines2.slice(1).map(l => l.trim()).join(' ');
    const fullText = rest ? firstLine.trim() + ' ' + rest : firstLine.trim();

    // Numbered paragraph "1. ..."
    const paraMatch = fullText.match(/^(\d+)\.\s+([\s\S]+)/);
    if (paraMatch) {
      curPoint = null; curSub = null;
      curPara = { id: '', number: parseInt(paraMatch[1], 10), text: paraMatch[2].trim(), points: [] };
      paragraphs.push(curPara);
      continue;
    }

    // Roman sub-point (indented)
    const subMatch = firstLine.match(/^\s{3,}\(([ivxlcdm]+)\)\s+([\s\S]+)/i);
    if (subMatch) {
      curSub = { id: '', label: subMatch[1].toLowerCase(), text: (subMatch[2].trim() + (rest ? ' ' + rest : '')).trim() };
      if (curPoint) curPoint.subPoints.push(curSub);
      continue;
    }

    // Letter point "(a) ..."
    const pointMatch = fullText.match(/^\(([a-z])\)\s+([\s\S]+)/);
    if (pointMatch) {
      curSub = null;
      curPoint = { id: '', label: pointMatch[1], text: pointMatch[2].trim(), subPoints: [] };
      if (!curPara) { curPara = { id: '', number: null, text: '', points: [] }; paragraphs.push(curPara); }
      curPara.points.push(curPoint);
      continue;
    }

    // Numbered definition item "(1) 'term' means ..."
    const numItemMatch = fullText.match(/^\((\d+)\)\s+([\s\S]+)/);
    if (numItemMatch) {
      curSub = null;
      curPoint = { id: '', label: numItemMatch[1], text: numItemMatch[2].trim(), subPoints: [], isDefinition: true };
      if (!curPara) { curPara = { id: '', number: null, text: '', points: [] }; paragraphs.push(curPara); }
      curPara.points.push(curPoint);
      continue;
    }

    // Continuation text
    if (curSub) curSub.text += ' ' + fullText;
    else if (curPoint) curPoint.text += ' ' + fullText;
    else if (curPara) curPara.text += (curPara.text ? ' ' : '') + fullText;
    else { curPara = { id: '', number: null, text: fullText, points: [] }; paragraphs.push(curPara); }
  }

  return paragraphs.length ? paragraphs : [{ id: '', number: null, text: content, points: [] }];
}

function assignArticleIds(articles) {
  for (const article of articles) {
    for (const para of article.paragraphs) {
      const paraKey = para.number != null ? `para-${para.number}` : 'intro';
      para.id = `${article.id}-${paraKey}`;
      for (const point of (para.points || [])) {
        point.id = `${para.id}-${point.label}`;
        for (const sub of (point.subPoints || [])) {
          sub.id = `${point.id}-${sub.label}`;
        }
      }
    }
  }
}

function buildArticleMap(articles) {
  const map = {};
  for (const a of articles) map[a.number] = a;
  return map;
}

function buildRecitalMap(recitals) {
  const map = {};
  for (const r of recitals) map[r.number] = r;
  return map;
}

function extractDefinitions(articles) {
  const defArticle = articles.find(a => a.number === 3 || a.number === 4);
  if (!defArticle) return [];
  const defs = [];
  for (const para of defArticle.paragraphs) {
    for (const point of (para.points || [])) {
      if (!point.isDefinition) continue;
      const num = parseInt(point.label, 10);
      if (isNaN(num)) continue;
      const termMatch = point.text.match(/^['']([^'']+)['']\s+means\s+(.*)/s);
      if (termMatch) {
        defs.push({ id: `definition-${num}`, number: num, term: termMatch[1].trim(), text: `means ${termMatch[2].trim()}`, fullText: point.text });
      } else {
        defs.push({ id: `definition-${num}`, number: num, term: `Definition ${num}`, text: point.text, fullText: point.text });
      }
    }
  }
  return defs;
}

// ── GDPR converter ────────────────────────────────────────────────────────────

async function convertGDPR() {
  console.log('\n📖 Converting GDPR...');

  const { gdprMetadata, chapters: rawChapters, articleRecitalMappings } = await import(
    path.join(EXISTING, 'gdprData.js')
  );
  const { gdprRecitals: rawRecitals } = await import(
    path.join(EXISTING, 'gdprRecitals.js')
  );
  // Articles exported per chapter
  const art = await import(path.join(EXISTING, 'gdprArticles.js'));
  const allRawArticles = [
    ...(art.chapterI || []),
    ...(art.chapterII || []),
    ...(art.chapterIII || []),
    ...(art.chapterIV || []),
    ...(art.chapterV || []),
    ...(art.chapterV_remaining || []),
    ...(art.chapterVI || []),
    ...(art.chapterVII || []),
    ...(art.chapterVIII || []),
    ...(art.chapterIX || []),
    ...(art.chapterX || []),
    ...(art.chapterXI || []),
  ].filter(Boolean);

  // Build article number → chapter mapping from articleRange
  function getChapterId(artNum) {
    for (const ch of rawChapters) {
      const [lo, hi] = ch.articleRange;
      if (artNum >= lo && artNum <= hi) return `chapter-${ch.romanNumeral.toLowerCase()}`;
    }
    return 'chapter-unknown';
  }
  function getSectionId(artNum) {
    for (const ch of rawChapters) {
      const [lo, hi] = ch.articleRange;
      if (artNum < lo || artNum > hi) continue;
      for (const sec of (ch.sections || [])) {
        const [slo, shi] = sec.articleRange;
        if (artNum >= slo && artNum <= shi) {
          return `chapter-${ch.romanNumeral.toLowerCase()}-s${sec.number}`;
        }
      }
    }
    return undefined;
  }

  const articles = allRawArticles.map(raw => {
    const paragraphs = parseArticleContent(raw.content || '');
    const art = {
      id: `article-${raw.number}`,
      number: raw.number,
      title: raw.title,
      chapterId: getChapterId(raw.number),
      sectionId: getSectionId(raw.number),
      paragraphs,
      recitalRefs: articleRecitalMappings[raw.number] || [],
    };
    return art;
  });
  assignArticleIds(articles);

  const recitals = rawRecitals.map(r => ({
    id: `recital-${r.number}`,
    number: r.number,
    text: r.text,
    articleRefs: extractArticleRefs(r.text),
  }));

  // Build chapters with articles nested
  const articleMap = buildArticleMap(articles);
  const chapters = rawChapters.map((ch, ci) => {
    const [lo, hi] = ch.articleRange;
    const chId = `chapter-${ch.romanNumeral.toLowerCase()}`;
    const chArticles = articles.filter(a => a.number >= lo && a.number <= hi);

    const sections = (ch.sections || []).map((sec, si) => {
      const [slo, shi] = sec.articleRange;
      const secId = `${chId}-s${sec.number}`;
      return {
        id: secId,
        title: sec.title,
        articles: chArticles.filter(a => a.number >= slo && a.number <= shi),
      };
    });

    const defaultSection = {
      id: `${chId}-s1`,
      title: '',
      articles: sections.length === 0 ? chArticles : [],
    };

    return {
      id: chId,
      number: ci + 1,
      romanNumeral: ch.romanNumeral,
      title: ch.title,
      sections: sections.length > 0 ? sections : [defaultSection],
    };
  });

  const definitions = extractDefinitions(articles);

  const data = {
    metadata: {
      id: 'gdpr',
      shortName: 'GDPR',
      fullName: 'Regulation (EU) 2016/679 — General Data Protection Regulation',
      number: '(EU) 2016/679',
      type: 'regulation',
      publicationDate: '2016-05-04',
      applicationDate: '2018-05-25',
      ojReference: 'OJ L 119, 4.5.2016, p. 1',
      sourceUrl: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32016R0679',
      totalArticles: articles.length,
      totalRecitals: recitals.length,
      totalChapters: chapters.length,
      color: 'blue',
      icon: '🔒',
    },
    chapters,
    recitals,
    definitions,
    annexes: [],
    articleMap: buildArticleMap(articles),
    recitalMap: buildRecitalMap(recitals),
  };

  fs.writeFileSync(path.join(DATA_OUT, 'gdpr.json'), JSON.stringify(data, null, 2));
  console.log(`   ✅ GDPR: ${articles.length} articles, ${recitals.length} recitals, ${definitions.length} definitions`);
  return data;
}

// ── AI Act converter ──────────────────────────────────────────────────────────

async function convertAIAct() {
  console.log('\n🤖 Converting EU AI Act...');

  const { euAIActMetadata, chapters: rawChapters, articleRecitalMappings, annexes: rawAnnexes } = await import(
    path.join(EXISTING, 'euAIActData.js')
  );
  const { recitals: rawRecitals } = await import(
    path.join(EXISTING, 'euAIActRecitals.js')
  );
  const art1 = await import(path.join(EXISTING, 'euAIActArticles.js'));
  const art2 = await import(path.join(EXISTING, 'euAIActArticlesPart2.js'));
  const art3 = await import(path.join(EXISTING, 'euAIActArticlesPart3.js'));

  // Collect all raw article arrays
  const allRawArticles = [];
  for (const mod of [art1, art2, art3]) {
    for (const [key, val] of Object.entries(mod)) {
      if (Array.isArray(val) && val.length && val[0]?.number !== undefined) {
        allRawArticles.push(...val);
      }
    }
  }
  // Deduplicate by article number
  const seen = new Set();
  const dedupedArticles = allRawArticles.filter(a => {
    if (seen.has(a.number)) return false;
    seen.add(a.number);
    return true;
  }).sort((a, b) => a.number - b.number);

  // Build chapter/section lookup from rawChapters
  // rawChapters has: { romanNumeral, title, articleRange, sections: [{number, title, articleRange}] }
  function getChapterId(artNum) {
    for (const ch of rawChapters) {
      const [lo, hi] = ch.articleRange;
      if (artNum >= lo && artNum <= hi) return `chapter-${ch.romanNumeral.toLowerCase()}`;
    }
    return 'chapter-unknown';
  }
  function getSectionId(artNum) {
    for (const ch of rawChapters) {
      const [lo, hi] = ch.articleRange;
      if (artNum < lo || artNum > hi) continue;
      for (const sec of (ch.sections || [])) {
        const [slo, shi] = sec.articleRange;
        if (artNum >= slo && artNum <= shi) {
          return `chapter-${ch.romanNumeral.toLowerCase()}-s${sec.number}`;
        }
      }
    }
    return undefined;
  }

  const articles = dedupedArticles.map(raw => {
    const paragraphs = parseArticleContent(raw.content || '');
    return {
      id: `article-${raw.number}`,
      number: raw.number,
      title: raw.title,
      chapterId: getChapterId(raw.number),
      sectionId: getSectionId(raw.number),
      paragraphs,
      recitalRefs: articleRecitalMappings[raw.number] || [],
    };
  });
  assignArticleIds(articles);

  const recitals = rawRecitals.map(r => ({
    id: `recital-${r.number}`,
    number: r.number,
    text: r.text,
    articleRefs: extractArticleRefs(r.text),
  }));

  const chapters = rawChapters.map((ch, ci) => {
    const [lo, hi] = ch.articleRange;
    const chId = `chapter-${ch.romanNumeral.toLowerCase()}`;
    const chArticles = articles.filter(a => a.number >= lo && a.number <= hi);

    const sections = (ch.sections || []).map(sec => {
      const [slo, shi] = sec.articleRange;
      const secId = `${chId}-s${sec.number}`;
      return {
        id: secId,
        title: sec.title,
        articles: chArticles.filter(a => a.number >= slo && a.number <= shi),
      };
    });

    return {
      id: chId,
      number: ci + 1,
      romanNumeral: ch.romanNumeral,
      title: ch.title,
      sections: sections.length > 0 ? sections : [{ id: `${chId}-s1`, title: '', articles: chArticles }],
    };
  });

  const annexes = (rawAnnexes || []).map((a, i) => ({
    id: `annex-${i + 1}`,
    title: a.title || `Annex ${i + 1}`,
    content: a.content || a.description || '',
  }));

  const definitions = extractDefinitions(articles);

  const data = {
    metadata: {
      id: 'ai-act',
      shortName: 'EU AI Act',
      fullName: 'Regulation (EU) 2024/1689 — Artificial Intelligence Act',
      number: '(EU) 2024/1689',
      type: 'regulation',
      publicationDate: '2024-07-12',
      applicationDate: '2026-08-02',
      ojReference: 'OJ L 2024/1689, 12.7.2024',
      sourceUrl: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=OJ:L_202401689',
      totalArticles: articles.length,
      totalRecitals: recitals.length,
      totalChapters: chapters.length,
      color: 'purple',
      icon: '🤖',
    },
    chapters,
    recitals,
    definitions,
    annexes,
    articleMap: buildArticleMap(articles),
    recitalMap: buildRecitalMap(recitals),
  };

  fs.writeFileSync(path.join(DATA_OUT, 'ai-act.json'), JSON.stringify(data, null, 2));
  console.log(`   ✅ AI Act: ${articles.length} articles, ${recitals.length} recitals, ${annexes.length} annexes`);
  return data;
}

// ── DORA markdown parser ──────────────────────────────────────────────────────

function parseDoraRecitals(lines) {
  const recitals = [];
  let current = null;
  for (const line of lines) {
    const m = line.match(/^\((\d+)\)\s+(.*)/);
    if (m) {
      if (current) recitals.push(current);
      current = { id: `recital-${m[1]}`, number: parseInt(m[1], 10), text: m[2].trim(), articleRefs: [] };
    } else if (current) {
      const t = line.trim();
      if (t) current.text += ' ' + t;
    }
  }
  if (current) recitals.push(current);
  for (const r of recitals) r.articleRefs = extractArticleRefs(r.text);
  return recitals;
}

function parseDoraBody(lines) {
  const chapters = [];
  let curChapter = null, curSection = null, curArticle = null;
  let articleLines = [], waitingForTitle = false;
  const allArticles = [];

  function finalizeArticle() {
    if (!curArticle) return;
    curArticle.paragraphs = parseArticleContent(articleLines.join('\n'));
    if (curSection) curSection.articles.push(curArticle);
    allArticles.push(curArticle);
    articleLines = []; curArticle = null; waitingForTitle = false;
  }
  function ensureSection() {
    if (!curChapter) return;
    if (!curSection) {
      curSection = { id: `${curChapter.id}-s1`, title: '', articles: [] };
      curChapter.sections.push(curSection);
    }
  }

  for (const line of lines) {
    const chMatch = line.match(/^## CHAPTER ([IVXLCDM]+)\s*$/);
    if (chMatch) {
      finalizeArticle();
      curChapter = { id: `chapter-${chMatch[1].toLowerCase()}`, romanNumeral: chMatch[1], number: romanToInt(chMatch[1]), title: '', sections: [] };
      chapters.push(curChapter); curSection = null;
      continue;
    }
    const secMatch = line.match(/^### \*(.+?)\*\s*$/);
    if (secMatch) {
      finalizeArticle(); ensureSection();
      if (curSection && !curSection.title) {
        curSection.title = secMatch[1];
        if (curChapter && !curChapter.title) curChapter.title = secMatch[1];
      } else if (curChapter) {
        curSection = { id: `${curChapter.id}-s${curChapter.sections.length + 1}`, title: secMatch[1], articles: [] };
        curChapter.sections.push(curSection);
      }
      continue;
    }
    const artNumMatch = line.match(/^#### \*Article (\d+)\*\s*$/);
    if (artNumMatch) {
      finalizeArticle(); ensureSection();
      const num = parseInt(artNumMatch[1], 10);
      curArticle = { id: `article-${num}`, number: num, title: '', chapterId: curChapter?.id || '', sectionId: curSection?.id || '', paragraphs: [], recitalRefs: [] };
      waitingForTitle = true;
      continue;
    }
    if (waitingForTitle) {
      const titleMatch = line.match(/^#### \*\*(.+?)\*\*\s*$/);
      if (titleMatch) { if (curArticle) curArticle.title = titleMatch[1]; waitingForTitle = false; continue; }
    }
    if (curArticle) articleLines.push(line);
  }
  finalizeArticle();
  assignArticleIds(allArticles);

  // Build recital refs
  return { chapters, allArticles };
}

async function convertDORA() {
  console.log('\n🏦 Converting DORA...');

  if (!fs.existsSync(DORA_MD)) {
    console.warn(`   ⚠️  dora.md not found at ${DORA_MD}, skipping.`);
    return null;
  }

  const raw = fs.readFileSync(DORA_MD, 'utf8');
  const lines = raw.split('\n');

  let recitalLines = [], bodyLines = [];
  let phase = 'PREAMBLE';

  for (const line of lines) {
    if (phase === 'PREAMBLE' && line.trim() === 'Whereas:') { phase = 'RECITALS'; continue; }
    if (phase === 'RECITALS' && line.trim().startsWith('HAVE ADOPTED')) { phase = 'POST_RECITALS'; continue; }
    if (phase === 'POST_RECITALS' && line.trim() === '---') { phase = 'FOOTNOTES'; continue; }
    if (phase === 'FOOTNOTES' && line.trim() === '---') { phase = 'BODY'; continue; }
    if (phase === 'RECITALS') recitalLines.push(line);
    else if (phase === 'BODY') bodyLines.push(line);
  }

  const recitals = parseDoraRecitals(recitalLines);
  const { chapters, allArticles } = parseDoraBody(bodyLines);

  // Build recital → article reverse index
  const byArticle = new Map();
  for (const rec of recitals) {
    for (const artNum of rec.articleRefs) {
      if (!byArticle.has(artNum)) byArticle.set(artNum, []);
      byArticle.get(artNum).push(rec.number);
    }
  }
  for (const article of allArticles) {
    article.recitalRefs = byArticle.get(article.number) || [];
  }

  const definitions = extractDefinitions(allArticles);

  const data = {
    metadata: {
      id: 'dora',
      shortName: 'DORA',
      fullName: 'Regulation (EU) 2022/2554 — Digital Operational Resilience Act',
      number: '(EU) 2022/2554',
      type: 'regulation',
      publicationDate: '2022-12-27',
      applicationDate: '2025-01-17',
      ojReference: 'OJ L 333, 27.12.2022, p. 1',
      sourceUrl: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32022R2554',
      totalArticles: allArticles.length,
      totalRecitals: recitals.length,
      totalChapters: chapters.length,
      color: 'green',
      icon: '🏦',
    },
    chapters,
    recitals,
    definitions,
    annexes: [],
    articleMap: buildArticleMap(allArticles),
    recitalMap: buildRecitalMap(recitals),
  };

  fs.writeFileSync(path.join(DATA_OUT, 'dora.json'), JSON.stringify(data, null, 2));
  console.log(`   ✅ DORA: ${allArticles.length} articles, ${recitals.length} recitals, ${definitions.length} definitions`);
  return data;
}

// ── Regulations index ─────────────────────────────────────────────────────────

function writeIndex(regulations) {
  const index = regulations
    .filter(Boolean)
    .map(r => r.metadata);
  fs.writeFileSync(path.join(DATA_OUT, 'regulations.json'), JSON.stringify(index, null, 2));
  console.log(`\n📋 Wrote regulations index (${index.length} regulations)`);
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log('🔍 Lexplorer — Regulation Parser');
  console.log('================================');

  fs.mkdirSync(DATA_OUT, { recursive: true });

  const results = await Promise.all([
    convertGDPR(),
    convertAIAct(),
    convertDORA(),
  ]);

  writeIndex(results);
  console.log('\n✅ All done. Files written to packages/data/\n');
}

main().catch(err => { console.error(err); process.exit(1); });
