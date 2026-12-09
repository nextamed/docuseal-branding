import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Widerruf-Link nach § 356a BGB: kleiner, farblich abgesetzter Link im Footer, darunter die
// unveränderte DocuSeal-Attribution (kleiner, heller), Mail-Override mit unverändertem Upstream-Teil,
// transparentes Logo.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const views = path.join(root, 'overrides/app/views');
const read = rel => readFileSync(path.join(views, rel), 'utf8');
const sha = text => createHash('sha256').update(text).digest('hex');

const partial = read('shared/_okorn_widerruf.html.erb');
const mailPartial = read('submitter_mailer/_okorn_widerruf.html.erb');

// Abschlussseiten: Upstream-Datei, in die nur Zeilen mit „okorn“ eingefügt sind. Ohne diese Zeilen
// müssen Zeilenzahl und SHA-256 DocuSeal 3.2.4 entsprechen (in 3.3.1 unverändert). Schlägt der Test an,
// die Datei vom neuen Tag übernehmen und die okorn-Zeilen wieder um die Attribution legen.
const withOkornLines = {
  'submit_form/completed.html.erb': [55, 'f2abf7ffaaee0979409fc43d24ef544834575a473a2c0d4e179d2e279708f61a'],
  'submissions_preview/completed.html.erb': [44, '85a860257ee1a84855fcdc72f0b906e8fba998f8787535b83004715422222aed'],
  'start_form/completed.html.erb': [36, '7bf936c8738de91882139ae0fd5428fccbbfd9e92c74abf4633d8dbbfa8b52e1'],
  'submit_form/awaiting.html.erb': [21, '04e045fffe4584c73a9b06b8003b504fb6280d89aeacc14440bd97b5e57a9dbd'],
  'submit_form/declined.html.erb': [21, '5822e2b7fce08699e025641e20a6c60158abb5311304ed41853ab23d45cf55be'],
  'submit_form/expired.html.erb': [21, '304dc2e743c503c9493ce6dcf915e89fdb73462d1fe9fd3b6c2f1c5073277757'],
  'submit_form/delegated.html.erb': [21, '68b594d05c93d359a76a36ca320fff2bbc2de91818469f886e0594a318723e34'],
  'submit_form/archived.html.erb': [21, '89f56cfc8e4b5f4cb2c571414a249f354079b4fa4dfc6ee29c3d0612dc71f69a'],
};
// Mail: Upstream-Teil am Anfang unverändert, OKorn-Block angehängt.
const appended = {
  'submitter_mailer/documents_copy_email.html.erb': [13, '388a1610dd2f09b2d5016c35f5b0c53a86794cb2b2a3e7aa8ecd09490931907a'],
};

test('central partial is a compact, visibly highlighted footer link with the required label', () => {
  assert.match(partial, /ENV\.fetch\('OKORN_WIDERRUF_URL', 'https:\/\/okorn\.biz\/widerruf'\)/);
  assert.match(partial, />Vertrag widerrufen<\/a>/);
  assert.match(partial, /target="_blank" rel="noopener noreferrer"/, 'Signing slug must not leak via Referer');
  assert.match(partial, /\?vertrag=OKV-#\{okorn_widerruf_vorgang\.to_i\}/, 'Contract number prefill must be numeric only');
  assert.match(partial, /unless @okorn_widerruf_ausgegeben/, 'Rendered at most once per page');
  // § 356a Abs. 1 S. 3 BGB: hervorgehoben platziert. Farbe und Rahmen, nicht gedämpft.
  assert.match(partial, /color: #7a5f1d; border: 1px solid #9c7a27/, 'OKorn gold with border');
  assert.match(partial, /font-weight: 600/);
  assert.doesNotMatch(partial.replace(/<%#[\s\S]*?%>/g, ''), /opacity/, 'Link must not be faded');
  assert.match(partial, /font-size: 14px/, 'Footer size, not a banner');
  assert.doesNotMatch(partial, /background:/, 'No filled banner');
  assert.doesNotMatch(partial, /<script/i, 'Link must work without JavaScript');
});

const footerPattern = account => new RegExp(
  "render 'shared/okorn_widerruf' %>\\n\\s*<div class=\"okorn-attribution\" style=\"font-size: 12px; opacity: 0\\.6;[^\"]*\">\\n"
  + `\\s*<%= render 'shared/attribution', link_path: '/start', account: ${account.replace(/[.@]/g, m => '\\' + m)}[^\\n]*%>\\n`
  + '\\s*</div><%# /okorn-attribution %>');

test('footer: highlighted link first, untouched attribution below it, smaller and lighter', () => {
  assert.match(read('submit_form/show.html.erb'), footerPattern('@submitter.account'));
  assert.match(read('submit_form/show.html.erb'), /okorn-attribution"[^>]*margin-bottom: 32px/, 'room for the mobile signature panel');
  assert.match(read('submit_form/completed.html.erb'), footerPattern('@submitter.account'));
  assert.match(read('start_form/completed.html.erb'), footerPattern('@submitter.account'));
  assert.match(read('submissions_preview/completed.html.erb'), footerPattern('@submission.account'));
  // Alle weiteren Zustände unter /s/<slug>: warten auf die andere Partei, abgelehnt, abgelaufen,
  // weitergeleitet, archiviert. Gerade archiviert kann nach der Unterschrift kommen.
  for (const state of ['awaiting', 'declined', 'expired', 'delegated', 'archived']) {
    assert.match(read(`submit_form/${state}.html.erb`), footerPattern('@submitter.account'), state);
  }
  for (const [rel, [lines, hash]] of Object.entries(withOkornLines)) {
    const upstream = read(rel).split('\n').filter(line => !/okorn/i.test(line));
    assert.equal(upstream.length, lines + 1, `${rel}: only okorn lines added`);
    assert.equal(sha(upstream.join('\n')), hash, `upstream part of ${rel} changed`);
  }
  for (const [rel, [lines, hash]] of Object.entries(appended)) {
    const view = read(rel).split('\n');
    assert.equal(sha(view.slice(0, lines).join('\n') + '\n'), hash, `upstream part of ${rel} changed`);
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
