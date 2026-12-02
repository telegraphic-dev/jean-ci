#!/usr/bin/env node
/**
 * Syncs agent-friendly documentation artifacts in docs/ and audits site integrity:
 * - docs/llms-full.txt   (single-fetch concatenated Markdown bundle)
 * - docs/search-index.json (client Cmd+K search + structured JSON agent index)
 * - docs/sitemap.xml     (XML sitemap for HTML & Markdown docs)
 *
 * Usage:
 *   node scripts/sync-docs-agent-files.mjs
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DOCS_DIR = join(ROOT, 'docs');
const BASE_URL = 'https://telegraphic-dev.github.io/jean-ci';

const PAGES = [
  {
    slug: 'index',
    html: 'index.html',
    md: 'index.md',
    section: 'Getting Started',
    title: 'Overview',
    keywords: ['jean-ci', 'oss', 'pr review', 'github app', 'mcp', 'coolify', 'docker compose', 'llms.txt'],
  },
  {
    slug: 'quickstart',
    html: 'quickstart.html',
    md: 'quickstart.md',
    section: 'Getting Started',
    title: 'Quickstart',
    keywords: ['install', 'bootstrap', 'doctor', 'docker compose', 'health', 'security.md', '/review', 'default', 'additive'],
  },
  {
    slug: 'github-app-checklist',
    html: 'github-app-checklist.html',
    md: 'github-app-checklist.md',
    section: 'Getting Started',
    title: 'GitHub App Checklist',
    keywords: ['permissions', 'webhooks', 'issue_comment', 'registry_package', 'workflow_run', 'checks', 'GITHUB_APP_ID', 'gh api /app'],
  },
  {
    slug: 'prompt-handbook',
    html: 'prompt-handbook.html',
    md: 'prompt-handbook.md',
    section: 'PR Reviews',
    title: 'Prompt Handbook',
    keywords: ['schema', 'purpose', 'review instructions', 'verdict criteria', 'pass', 'fail', 'migration-safety', 'tests-and-docs', 'playwright', 'e2e', 'openclaw'],
  },
  {
    slug: 'tool-approvals',
    html: 'tool-approvals.html',
    md: 'tool-approvals.md',
    section: 'PR Reviews',
    title: 'Tool Approvals',
    keywords: ['hermes', 'approve once', 'deny', 'pending_controls', 'restart review', 'timeout', '1800', 'security boundary', 'OPENCLAW_USE_RUNS'],
  },
  {
    slug: 'mcp-and-agents',
    html: 'mcp-and-agents.html',
    md: 'mcp-and-agents.md',
    section: 'Agents & Integrations',
    title: 'MCP Server & Agents',
    keywords: ['mcp', '2026-07-28', 'oauth 2.1', 'pkce', 'dcr', 'cimd', 'antigravity', 'agy plugin', 'mcp apps', 'mcp tasks', 'mcp events', 'skills', 'tools', 'llms.txt'],
  },
  {
    slug: 'api-and-deployments',
    html: 'api-and-deployments.html',
    md: 'api-and-deployments.md',
    section: 'Agents & Integrations',
    title: 'Public API & Deployments',
    keywords: ['openapi', 'rest api', 'local-review', 'coolify', 'deployments.yml', 'coolify.yml', 'smoke-tests', 'ghcr', 'paperclip'],
  },
  {
    slug: 'gateway-security',
    html: 'gateway-security.html',
    md: 'gateway-security.md',
    section: 'Operations',
    title: 'Gateway Security',
    keywords: ['openclaw', 'gateway', 'token', 'rotation', 'pairing_required', 'openclaw devices', 'auth_token_mismatch', 'proxy'],
  },
  {
    slug: 'troubleshooting',
    html: 'troubleshooting.html',
    md: 'troubleshooting.md',
    section: 'Operations',
    title: 'Troubleshooting',
    keywords: ['debug', 'no checks', 'prompt error', 'pairing_required', '403', 'origin', '/review', 'coolify'],
  },
];

function stripTags(html) {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMetaDescription(html) {
  const match = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
  return match ? stripTags(match[1]) : '';
}

function extractHeadings(html) {
  const results = [];
  const regex = /<h([23])\s+[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/gi;
  let m;
  while ((m = regex.exec(html)) !== null) {
    results.push({
      level: Number(m[1]),
      id: m[2],
      text: stripTags(m[3]),
    });
  }
  return results;
}

function extractIds(html) {
  const ids = new Set();
  const regex = /\bid="([^"]+)"/gi;
  let m;
  while ((m = regex.exec(html)) !== null) {
    ids.add(m[1]);
  }
  return ids;
}

// 1. Build docs/llms-full.txt
function buildLlmsFull() {
  const header = [
    '# jean-ci — Full Documentation (llms-full.txt)',
    '',
    `> Canonical docs URL: ${BASE_URL}/`,
    '> Repository: https://github.com/telegraphic-dev/jean-ci',
    '> Version: 0.13.0',
    '',
    'This file concatenates all primary jean-ci Markdown documentation pages for single-request ingestion by LLMs and coding agents.',
    '',
  ].join('\n');

  const sections = PAGES.map((page) => {
    const mdPath = join(DOCS_DIR, page.md);
    const content = readFileSync(mdPath, 'utf8').trim();
    return [
      '================================================================================',
      `SOURCE: ${BASE_URL}/${page.md}`,
      `HTML:   ${BASE_URL}/${page.html === 'index.html' ? '' : page.html}`,
      `SECTION: ${page.section}`,
      '================================================================================',
      '',
      content,
      '',
    ].join('\n');
  });

  writeFileSync(join(DOCS_DIR, 'llms-full.txt'), header + '\n' + sections.join('\n'), 'utf8');
}

// 2. Build docs/search-index.json
function buildSearchIndex() {
  const entries = [];
  for (const page of PAGES) {
    const html = readFileSync(join(DOCS_DIR, page.html), 'utf8');
    const summary = extractMetaDescription(html);
    entries.push({
      kind: 'page',
      title: page.title,
      section: page.section,
      url: `./${page.html}`,
      markdownUrl: `./${page.md}`,
      summary,
      keywords: page.keywords,
    });

    const headings = extractHeadings(html);
    for (const h of headings) {
      entries.push({
        kind: 'section',
        title: `${page.title} — ${h.text}`,
        section: page.section,
        url: `./${page.html}#${h.id}`,
        markdownUrl: `./${page.md}`,
        summary,
        keywords: [...page.keywords, h.text.toLowerCase()],
      });
    }
  }

  const payload = {
    version: '0.13.0',
    baseUrl: `${BASE_URL}/`,
    llmsTxt: `${BASE_URL}/llms.txt`,
    llmsFullTxt: `${BASE_URL}/llms-full.txt`,
    entries,
  };

  writeFileSync(join(DOCS_DIR, 'search-index.json'), JSON.stringify(payload, null, 2) + '\n', 'utf8');
}

// 3. Build docs/sitemap.xml
function buildSitemap() {
  const urls = [];
  for (const page of PAGES) {
    urls.push(page.html === 'index.html' ? `${BASE_URL}/` : `${BASE_URL}/${page.html}`);
    urls.push(`${BASE_URL}/${page.md}`);
  }
  urls.push(
    `${BASE_URL}/llms.txt`,
    `${BASE_URL}/llms-full.txt`,
    `${BASE_URL}/mcp-server.md`,
    `${BASE_URL}/review-tool-approvals.md`,
    `${BASE_URL}/prompt-library/security.md`,
    `${BASE_URL}/prompt-library/migration-safety.md`,
    `${BASE_URL}/prompt-library/tests-and-docs.md`
  );

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => `  <url><loc>${u}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n');

  writeFileSync(join(DOCS_DIR, 'sitemap.xml'), xml, 'utf8');
}

// 4. Audit integrity
function auditDocs() {
  const errors = [];
  const pageIds = new Map();

  for (const page of PAGES) {
    const htmlPath = join(DOCS_DIR, page.html);
    const mdPath = join(DOCS_DIR, page.md);
    if (!existsSync(htmlPath)) errors.push(`Missing HTML file: ${page.html}`);
    if (!existsSync(mdPath)) errors.push(`Missing Markdown twin: ${page.md}`);
    if (existsSync(htmlPath)) {
      const html = readFileSync(htmlPath, 'utf8');
      pageIds.set(page.html, extractIds(html));

      const h1Matches = html.match(/<h1\b[^>]*>/gi) || [];
      if (h1Matches.length !== 1) {
        errors.push(`${page.html}: expected exactly 1 <h1>, found ${h1Matches.length}`);
      }
      if (!html.includes(`type="text/markdown" href="./${page.md}"`)) {
        errors.push(`${page.html}: missing <link rel="alternate" type="text/markdown" href="./${page.md}">`);
      }
      if (!html.includes('href="./llms.txt"')) {
        errors.push(`${page.html}: missing llms.txt reference`);
      }
    }
  }

  // Check all relative href/src links across HTML pages
  for (const page of PAGES) {
    const html = readFileSync(join(DOCS_DIR, page.html), 'utf8');
    const linkRegex = /\b(?:href|src)="(\.\/[^"#]+(?:#[^"]+)?|#[^"]+)"/gi;
    let m;
    while ((m = linkRegex.exec(html)) !== null) {
      const target = m[1];
      if (target.startsWith('#')) {
        const frag = target.slice(1);
        if (!pageIds.get(page.html)?.has(frag)) {
          errors.push(`${page.html}: broken in-page anchor ${target}`);
        }
        continue;
      }
      const [relFile, frag] = target.slice(2).split('#');
      const fullPath = join(DOCS_DIR, relFile);
      if (!existsSync(fullPath)) {
        errors.push(`${page.html}: broken relative link ${target}`);
      } else if (frag && pageIds.has(relFile) && !pageIds.get(relFile).has(frag)) {
        errors.push(`${page.html}: broken cross-page anchor ${target}`);
      }
    }
  }

  // Check llms.txt links
  const llmsTxt = readFileSync(join(DOCS_DIR, 'llms.txt'), 'utf8');
  const llmsLinkRegex = new RegExp(`${BASE_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/([^)\\s]+)`, 'g');
  let lm;
  while ((lm = llmsLinkRegex.exec(llmsTxt)) !== null) {
    const rel = lm[1];
    if (!existsSync(join(DOCS_DIR, rel))) {
      errors.push(`llms.txt: broken URL target ${rel}`);
    }
  }

  if (errors.length) {
    console.error('Docs audit FAILED:\n' + errors.map((e) => `  - ${e}`).join('\n'));
    process.exit(1);
  }
  console.log(`Docs sync & audit PASSED (${PAGES.length} HTML/MD pages, llms-full.txt, search-index.json, sitemap.xml).`);
}

buildLlmsFull();
buildSearchIndex();
buildSitemap();
auditDocs();
