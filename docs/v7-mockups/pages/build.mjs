/* node docs/v7-mockups/pages/build.mjs <out.html> : the whole mock site as one file, to open in a browser */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';import { dirname, join, relative } from 'node:path';import { fileURLToPath } from 'node:url';import { assemble } from './assemble.mjs';
const root=dirname(fileURLToPath(import.meta.url)),T={},bin=/\.(webp|woff2)$/;
(function walk(d){for(const n of readdirSync(d)){const p=join(d,n);if(statSync(p).isDirectory())walk(p);else T[relative(root,p).split('\\').join('/')]=readFileSync(p,bin.test(n)?'base64':'utf8')}})(root);
const out=process.argv[2];if(!out){console.error('usage: node build.mjs <out.html>');process.exit(1)}writeFileSync(out,assemble(T));console.log(out,Math.round(statSync(out).size/1024)+' kB');
