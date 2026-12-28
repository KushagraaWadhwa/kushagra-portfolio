import {readFileSync, readdirSync, lstatSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {Script} from 'node:vm';
import assert from 'node:assert/strict';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const read = file => readFileSync(join(dist, file), 'utf8');
const files = new Set(readdirSync(dist, {recursive:true}).map(p=>p.replaceAll('\\','/')));
const page = read('index.html');
const styles = read('style.css');
const scripts = ['app.js','graphics.js','portrait.js'];
for(const name of scripts) new Script(read(name), {filename:name});
const code = scripts.map(read).join('\n');
const refs = [
  ...Array.from(page.matchAll(/(?:src|href)="([^"]+)"/g), m=>m[1]),
  ...Array.from(styles.matchAll(/url\(([^)]+)\)/g), m=>m[1]),
  ...Array.from(code.matchAll(/['"](assets\/[^'"]+)['"]/g), m=>m[1])
];
const ids = Array.from(page.matchAll(/\sid="([^"]+)"/g), m=>m[1]);
assert.equal(new Set(ids).size, ids.length, 'Duplicate HTML IDs');
for (const ref of refs) {
  if (/^(https:|mailto:)/.test(ref)) continue;
  if (ref.startsWith('#')) assert(ids.includes(ref.slice(1)), 'Missing anchor '+ref);
  else assert(files.has(ref), 'Missing file '+ref);
}
const documents = new Set([
  'assets/Kushagra-Wadhwa-Software-public.pdf', 'assets/Kushagra-Wadhwa-AI-public.pdf',
  'assets/iitm-programming-public.pdf','assets/iitm-data-science-public.pdf',
  'assets/iitm-programming-public.png','assets/iitm-data-science-public.png'
]);
for(const file of documents) assert(files.has(file) && refs.includes(file), 'Missing public copy '+file);
for(const file of files) {
  const info=lstatSync(join(dist,file));
  if(info.isDirectory()) continue;
  assert(info.isFile() && info.size && !file.split('/').some(p=>p.startsWith('.')), 'Unexpected file '+file);
  if(/\.pdf$|\/iitm-.*\.png$/i.test(file)) assert(documents.has(file),'Unexpected document '+file);
  if(file.endsWith('.pdf')) assert.equal(readFileSync(join(dist,file)).subarray(0,5).toString(),'%PDF-');
  if(file!=='index.html' && !file.endsWith('-LICENSE.txt')) assert(refs.includes(file),'Unreferenced file '+file);
}
assert(!/localhost|127\.0\.0\.1|file:\/\/|PRIVATE KEY|github_pat_|ghp_[a-zA-Z0-9]{20}/i.test(page+styles+code));
console.log('Passed script, asset, link and public document checks.');
