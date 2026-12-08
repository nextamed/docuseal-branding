import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Widerruf-Link nach § 356a BGB: Einbindung ohne Layout-Overrides, zentraler Text,
// Mail-Override mit unverändertem Upstream-Teil.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const views = path.join(root, 'overrides/app/views');
const read = rel => readFileSync(path.join(views, rel), 'utf8');

const partial = read('shared/_okorn_widerruf.html.erb');
const mailPartial = read('submitter_mailer/_okorn_widerruf.html.erb');

test('central partial links to the withdrawal page with the required label', () => {
  assert.match(partial, /ENV\.fetch\('OKORN_WIDERRUF_URL', 'https:\/\/okorn\.biz\/widerruf'\)/);
  assert.match(partial, />Vertrag widerrufen<\/a>/);
  assert.match(partial, /target="_blank" rel="noopener noreferrer"/, 'Signing slug must not leak via Referer');
  assert.match(partial, /\?vertrag=OKV-#\{okorn_widerruf_vorgang\.to_i\}/, 'Contract number prefill must be numeric only');
  assert.match(partial, /unless @okorn_widerruf_ausgegeben/, 'Rendered at most once per page');
  assert.doesNotMatch(partial, /<script/i, 'Link must work without JavaScript');
});

test('all recipient banners render the partial, the branding stays', () => {
  for (const rel of ['start_form/_docuseal_logo.html.erb', 'submit_form/_docuseal_logo.html.erb']) {
    const view = read(rel);
    assert.match(view, /render 'shared\/okorn_widerruf'/, rel);
    assert.match(view, /render 'shared\/logo'/, rel);
    assert.match(view, /OKorn Immobilien/, rel);
  }
  assert.match(read('submissions/_preview_tags.html.erb'), /render 'shared\/okorn_widerruf'/);
});

test('no layout or attribution override is needed for the link', () => {
  for (const rel of ['layouts/form.html.erb', 'layouts/plain.html.erb', 'layouts/mailer.html.erb', 'shared/_attribution.html.erb']) {
    assert.equal(existsSync(path.join(views, rel)), false, `must not be overridden: ${rel}`);
  }
});

test('documents copy mail keeps the upstream body and appends the withdrawal paragraph', () => {
  const view = read('submitter_mailer/documents_copy_email.html.erb');
  const lines = view.split('\n');
  const upstream = lines.slice(0, 13).join('\n') + '\n';
  // SHA-256 von app/views/submitter_mailer/documents_copy_email.html.erb in DocuSeal 3.2.4 und 3.3.1.
  assert.equal(createHash('sha256').update(upstream).digest('hex'), '388a1610dd2f09b2d5016c35f5b0c53a86794cb2b2a3e7aa8ecd09490931907a');
  assert.match(view, /render 'submitter_mailer\/okorn_widerruf', submitter: @submitter/);
  assert.match(mailPartial, /OKV-#\{submitter\.submission_id\.to_i\}/);
  assert.match(mailPartial, />Vertrag widerrufen<\/a>/);
  assert.match(mailPartial, /Ihre Vertragsnummer:/);
});

test('customer-facing text has no dash punctuation or English leftovers', () => {
  for (const text of [partial, mailPartial]) {
    const visible = text.replace(/<%[\s\S]*?%>/g, '');
    assert.doesNotMatch(visible, / [–—] /, 'no dash as punctuation');
    assert.doesNotMatch(visible, /withdraw|cancel contract/i);
  }
});
