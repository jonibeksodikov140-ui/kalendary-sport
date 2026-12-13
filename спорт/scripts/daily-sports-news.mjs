import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const newsPath = resolve(root, 'content', 'news.json');
const geminiKey = process.env.GEMINI_API_KEY;
const geminiModel = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

if (!geminiKey) {
  throw new Error('Missing GEMINI_API_KEY secret. Add it in GitHub repository Actions secrets.');
}

const sports = [
  { id: 'bodibuilding', ru: 'Бодибилдинг', en: 'Bodybuilding', queryEn: 'bodybuilding', queryRu: 'бодибилдинг' },
  { id: 'boxing', ru: 'Бокс', en: 'Boxing', queryEn: 'boxing', queryRu: 'бокс' },
  { id: 'fresstayl_wrestling', ru: 'Вольная борьба', en: 'Freestyle wrestling', queryEn: 'freestyle wrestling', queryRu: 'вольная борьба' },
  { id: 'gayds_+30', ru: 'Фитнес 30+', en: 'Fitness over 30', queryEn: 'fitness health adults over 30', queryRu: 'фитнес здоровье после 30' },
  { id: 'grbling', ru: 'Грэпплинг', en: 'Grappling', queryEn: 'grappling submission wrestling', queryRu: 'грэпплинг' },
  { id: 'greco-romanwrestling', ru: 'Греко-римская борьба', en: 'Greco-Roman wrestling', queryEn: 'Greco-Roman wrestling', queryRu: 'греко-римская борьба' },
  { id: 'kik-boxing', ru: 'Кикбоксинг', en: 'Kickboxing', queryEn: 'kickboxing', queryRu: 'кикбоксинг' },
  { id: 'MMA', ru: 'MMA', en: 'MMA', queryEn: 'MMA mixed martial arts', queryRu: 'MMA смешанные единоборства' },
  { id: 'muay-thai', ru: 'Муай тай', en: 'Muay Thai', queryEn: 'Muay Thai', queryRu: 'муай тай тайский бокс' },
  { id: 'taekwando', ru: 'Таэквондо', en: 'Taekwondo', queryEn: 'taekwondo', queryRu: 'таэквондо' },
  { id: 'fitnes', ru: 'Фитнес', en: 'Fitness', queryEn: 'fitness training gym', queryRu: 'фитнес тренировки' },
  { id: 'futball', ru: 'Футбол', en: 'Football', queryEn: 'football soccer', queryRu: 'футбол' },
  { id: 'basketball', ru: 'Баскетбол', en: 'Basketball', queryEn: 'basketball', queryRu: 'баскетбол' }
];

const trustedSources = [
  'reuters', 'associated press', 'ap news', 'bbc', 'espn', 'the guardian', 'sky sports',
  'olympics', 'fifa', 'uefa', 'fiba', 'world athletics', 'world boxing', 'ufc',
  'nba', 'nfl', 'mlb', 'nhl', 'world rugby', 'formula 1', 'motorsport',
  'матч тв', 'чемпионат', 'спорт-экспресс', 'спорт экспресс', 'рбк спорт',
  'тасс', 'риа новости', 'риа спорт', 'sports.ru', 'одноклассники спорт'
];

const requestHeaders = {
  'User-Agent': 'SportClubDailyNews/1.0 (editorial news digest)',
  Accept: 'application/rss+xml, application/xml, text/xml, */*'
};

function decodeXml(value = '') {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function textFromHtml(value = '') {
  return decodeXml(value)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tagText(block, tag) {
  const escapedTag = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = block.match(new RegExp(`<${escapedTag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escapedTag}>`, 'i'));
  return match ? textFromHtml(match[1]) : '';
}

function parseFeed(xml) {
  return [...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)].map(([, item]) => {
    const sourceMatch = item.match(/<source\b([^>]*)>([\s\S]*?)<\/source>/i);
    const sourceName = sourceMatch ? textFromHtml(sourceMatch[2]) : '';
    const pubDate = tagText(item, 'pubDate');
    const parsedDate = pubDate ? new Date(pubDate) : null;
    return {
      title: tagText(item, 'title'),
      link: tagText(item, 'link'),
      description: tagText(item, 'description').slice(0, 900),
      sourceName,
      sourceHome: sourceMatch?.[1].match(/\burl=["']([^"']+)["']/i)?.[1] || '',
      publishedAt: parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : ''
    };
  });
}

function isTrusted(sourceName = '') {
  const normalized = sourceName.toLocaleLowerCase();
  return trustedSources.some(source => normalized.includes(source));
}

async function fetchFeed(query, language) {
  const config = language === 'ru'
    ? { hl: 'ru', gl: 'RU', ceid: 'RU:ru' }
    : { hl: 'en-US', gl: 'US', ceid: 'US:en' };
  const params = new URLSearchParams({
    q: `${query} when:1d`,
    ...config
  });
  const response = await fetch(`https://news.google.com/rss/search?${params}`, {
    headers: requestHeaders,
    signal: AbortSignal.timeout(20000)
  });
  if (!response.ok) throw new Error(`Google News RSS returned HTTP ${response.status}`);
  return parseFeed(await response.text());
}

async function findLicensedImage(sport, title) {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: '6',
    gsrsearch: `filetype:bitmap ${sport.en} ${title.slice(0, 90)}`,
    prop: 'imageinfo',
    iiprop: 'url|extmetadata',
    iiurlwidth: '1200',
    format: 'json'
  });
  const response = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, {
    headers: { ...requestHeaders, Accept: 'application/json' },
    signal: AbortSignal.timeout(20000)
  });
  if (!response.ok) throw new Error(`Wikimedia Commons returned HTTP ${response.status}`);
  const data = await response.json();
  const pages = Object.values(data.query?.pages || {});

  for (const page of pages) {
    const info = page.imageinfo?.[0];
    const metadata = info?.extmetadata || {};
    const license = textFromHtml(metadata.LicenseShortName?.value || '');
    const allowed = /^(?:CC0(?:\s|$)|Public domain$|CC BY(?:\s|$)|CC BY-SA(?:\s|$)|CC-BY(?:\s|$)|CC-BY-SA(?:\s|$))/i.test(license);
    if (!info?.thumburl || !allowed) continue;

    const artist = textFromHtml(metadata.Artist?.value || metadata.Credit?.value || '');
    return {
      url: info.thumburl,
      alt: page.title.replace(/^File:/, '').replace(/\.[^.]+$/, ''),
      sourceUrl: `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title.replaceAll(' ', '_'))}`,
      license,
      licenseUrl: metadata.LicenseUrl?.value || '',
      artist
    };
  }
  return null;
}

async function summarizeWithGemini(sport, item) {
  const prompt = [
    'You are an assistant editor preparing a factual sports-news digest from the supplied source metadata.',
    'Write original short summaries in Russian and English. Do not copy sentences from the source.',
    'Use only facts directly supported by the headline and excerpt. Do not invent dates, scores, quotes, names, or context.',
    'If the item is not clearly about the requested sport or lacks enough information for a factual summary, return {"relevant":false}.',
    'Return only valid JSON with keys relevant, titleRu, summaryRu, titleEn, summaryEn.',
    'Keep each summary to 2-3 short sentences, no more than 70 words per language.',
    `Sport: ${sport.en} (${sport.ru})`,
    `Publisher: ${item.sourceName}`,
    `Original headline: ${item.title}`,
    `Excerpt: ${item.description || '(no excerpt supplied)'}`
  ].join('\n\n');

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
        }),
        signal: AbortSignal.timeout(45000)
      }
    );
    if (response.ok) {
      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('');
      if (!text) throw new Error('Gemini returned an empty summary.');
      const result = JSON.parse(text);
      if (!result.relevant) return null;
      if (![result.titleRu, result.summaryRu, result.titleEn, result.summaryEn].every(value => typeof value === 'string' && value.trim())) {
        throw new Error('Gemini response did not include both language summaries.');
      }
      return result;
    }

    const detail = await response.text();
    if (response.status !== 429 && response.status < 500) {
      throw new Error(`Gemini API returned HTTP ${response.status}: ${detail.slice(0, 500)}`);
    }
    if (attempt === 2) throw new Error(`Gemini API failed after retries: HTTP ${response.status}`);
    await new Promise(resolveDelay => setTimeout(resolveDelay, 1500 * (attempt + 1)));
  }
  return null;
}

async function mapWithConcurrency(items, limit, callback) {
  const results = new Array(items.length);
  let nextIndex = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await callback(items[index]);
    }
  });
  await Promise.all(workers);
  return results;
}

async function getDailyCandidates() {
  const cutoff = Date.now() - 36 * 60 * 60 * 1000;
  const candidates = [];
  let successfulFeeds = 0;
  for (const sport of sports) {
    const feedResults = await Promise.allSettled([
      fetchFeed(sport.queryEn, 'en'),
      fetchFeed(sport.queryRu, 'ru')
    ]);
    successfulFeeds += feedResults.filter(result => result.status === 'fulfilled').length;
    const items = feedResults.flatMap((result, index) => {
      if (result.status === 'rejected') {
        console.error(`RSS error for ${sport.id} (${index === 0 ? 'English' : 'Russian'}): ${result.reason.message}`);
        return [];
      }
      return result.value;
    });
    const seen = new Set();
    const candidate = items
      .filter(item => item.title && item.link && isTrusted(item.sourceName))
      .filter(item => item.publishedAt && new Date(item.publishedAt).getTime() >= cutoff)
      .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
      .find(item => {
        const key = item.link.split('?')[0];
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    if (candidate) candidates.push({ sport, item: candidate });
    else console.log(`No recent trusted RSS story found for ${sport.id}.`);
  }
  if (!successfulFeeds) throw new Error('All Google News RSS requests failed; no news feed could be checked.');
  return candidates;
}

async function main() {
  const candidates = await getDailyCandidates();
  if (!candidates.length) {
    console.log('No qualifying sports stories found today; no draft will be generated.');
    return;
  }

  const existing = JSON.parse(await readFile(newsPath, 'utf8'));
  if (!Array.isArray(existing)) throw new Error('content/news.json must contain a JSON array.');
  const knownSources = new Set(existing.map(article => article.sourceUrl).filter(Boolean));
  let preparationErrors = 0;
  const fresh = await mapWithConcurrency(candidates, 3, async ({ sport, item }) => {
    if (knownSources.has(item.link)) return null;
    try {
      const summary = await summarizeWithGemini(sport, item);
      if (!summary) {
        console.log(`Skipped irrelevant or insufficient source: ${item.title}`);
        return null;
      }
      const image = await findLicensedImage(sport, item.title).catch(error => {
        console.error(`No licensed image lookup for ${sport.id}: ${error.message}`);
        return null;
      });
      const id = createHash('sha256').update(item.link).digest('hex').slice(0, 16);
      return {
        id,
        title: summary.titleRu.trim(),
        summary: summary.summaryRu.trim(),
        body: summary.summaryRu.trim(),
        titleEn: summary.titleEn.trim(),
        summaryEn: summary.summaryEn.trim(),
        bodyEn: summary.summaryEn.trim(),
        sport: sport.id,
        image,
        publishedAt: item.publishedAt,
        sourceName: item.sourceName,
        sourceUrl: item.link,
        sourceHome: item.sourceHome
      };
    } catch (error) {
      preparationErrors += 1;
      console.error(`Could not prepare ${sport.id} story "${item.title}": ${error.message}`);
      return null;
    }
  });

  const articles = fresh.filter(Boolean);
  if (!articles.length) {
    if (preparationErrors) throw new Error(`Could not prepare any story; ${preparationErrors} article preparation error(s) occurred.`);
    console.log('Sources were found, but no articles passed summary checks; no draft will be generated.');
    return;
  }

  const publishedUrls = new Set(existing.map(article => article.sourceUrl).filter(Boolean));
  const unique = articles.filter(article => {
    if (publishedUrls.has(article.sourceUrl)) return false;
    publishedUrls.add(article.sourceUrl);
    return true;
  });
  const updated = [...unique, ...existing];
  await writeFile(newsPath, `${JSON.stringify(updated, null, 2)}\n`, 'utf8');
  console.log(`Prepared ${unique.length} bilingual draft article(s) across ${sports.length} sports.`);
}

await main();
