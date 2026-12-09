import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Widerruf-Link nach § 356a BGB: kleiner Link im Footer unter der unveränderten Attribution,
// Mail-Override mit unverändertem Upstream-Teil, transparentes Logo.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const views = path.join(root, 'overrides/app/views');
const read = rel => readFileSync(path.join(views, rel), 'utf8');
const sha = text => createHash('sha256').update(text).digest('hex');

const partial = read('shared/_okorn_widerruf.html.erb');
const mailPartial = read('submitter_mailer/_okorn_widerruf.html.erb');

// Upstream-Dateien, an die nur eine Zeile angehängt ist: Zeilenzahl und SHA-256 in DocuSeal 3.2.4
// (in 3.3.1 unverändert). Schlägt der Test an, den Upstream-Teil vom neuen Tag übernehmen.
const appended = {
  'submit_form/completed.html.erb': [55, 'f2abf7ffaaee0979409fc43d24ef544834575a473a2c0d4e179d2e279708f61a'],
  'submissions_preview/completed.html.erb': [44, '85a860257ee1a84855fcdc72f0b906e8fba998f8787535b83004715422222aed'],
  'start_form/completed.html.erb': [36, '7bf936c8738de91882139ae0fd5428fccbbfd9e92c74abf4633d8dbbfa8b52e1'],
  'submitter_mailer/documents_copy_email.html.erb': [13, '388a1610dd2f09b2d5016c35f5b0c53a86794cb2b2a3e7aa8ecd09490931907a'],
};

test('central partial is a small footer link with the required label', () => {
  assert.match(partial, /ENV\.fetch\('OKORN_WIDERRUF_URL', 'https:\/\/okorn\.biz\/widerruf'\)/);
  assert.match(partial, />Vertrag widerrufen<\/a>/);
  assert.match(partial, /target="_blank" rel="noopener noreferrer"/, 'Signing slug must not leak via Referer');
  assert.match(partial, /\?vertrag=OKV-#\{okorn_widerruf_vorgang\.to_i\}/, 'Contract number prefill must be numeric only');
  assert.match(partial, /unless @okorn_widerruf_ausgegeben/, 'Rendered at most once per page');
  assert.match(partial, /font-size: 13px/, 'Footer size, not a banner');
  assert.doesNotMatch(partial, /background:/, 'No button styling');
  assert.doesNotMatch(partial, /<script/i, 'Link must work without JavaScript');
});

test('footer link follows the untouched attribution on signing and completion pages', () => {
  const show = read('submit_form/show.html.erb');
  assert.match(show, /render 'shared\/attribution', link_path: '\/start', account: @submitter\.account, with_style: false %>\n(?:.*\n){2}\s*<%= render 'shared\/okorn_widerruf', abstand_unten: 32 %>/);
  for (const [rel, [lines, hash]] of Object.entries(appended)) {
    const view = read(rel).split('\n');
    assert.equal(sha(view.slice(0, lines).join('\n') + '\n'), hash, `upstream part of ${rel} changed`);
  }
  for (const rel of ['submit_form/completed.html.erb', 'submissions_preview/completed.html.erb', 'start_form/completed.html.erb']) {
    const view = read(rel);
    const attribution = view.lastIndexOf("render 'shared/attribution'");
    const link = view.lastIndexOf("render 'shared/okorn_widerruf'");
    assert.ok(attribution > 0 && link > attribution, `${rel}: link after attribution`);
  }
});

test('banners stay unchanged and no layout, attribution or empty hook is overridden', () => {
  for (const rel of ['start_form/_docuseal_logo.html.erb', 'submit_form/_docuseal_logo.html.erb']) {
    assert.doesNotMatch(read(rel), /okorn_widerruf/, rel);
  }
  for (const rel of ['layouts/form.html.erb', 'layouts/plain.html.erb', 'layouts/mailer.html.erb',
    'shared/_attribution.html.erb', 'shared/_powered_by.html.erb', 'submissions/_preview_tags.html.erb']) {
    assert.equal(existsSync(path.join(views, rel)), false, `must not be overridden: ${rel}`);
  }
});

test('documents copy mail appends contract number and link', () => {
  const view = read('submitter_mailer/documents_copy_email.html.erb');
  assert.match(view, /render 'submitter_mailer\/okorn_widerruf', submitter: @submitter/);
  assert.match(mailPartial, /OKV-#\{submitter\.submission_id\.to_i\}/);
  assert.match(mailPartial, />Vertrag widerrufen<\/a>/);
  assert.match(mailPartial, /Ihre Vertragsnummer:/);
});

test('logo has a transparent background', () => {
  const png = readFileSync(path.join(root, 'overrides/public/logo.png'));
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.equal(png[25], 6, 'PNG colour type must be RGBA');
});

test('customer-facing text has no dash punctuation or English leftovers', () => {
  for (const text of [partial, mailPartial]) {
    const visible = text.replace(/<%[\s\S]*?%>/g, '');
    assert.doesNotMatch(visible, / [–—] /, 'no dash as punctuation');
    assert.doesNotMatch(visible, /withdraw|cancel contract/i);
  }
});
