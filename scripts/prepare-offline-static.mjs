import {cp,mkdir,rm} from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const files=["index.html", "terms.html", "privacy.html", "styles.css", "app.js", "favicon.svg", "assets/", "lib/", "docs/"];
await rm('dist',{recursive:true,force:true});
await mkdir('dist',{recursive:true});
for(const file of files) await cp(file,file==='public/'?'dist':path.join('dist',file),{recursive:true});

execFileSync(process.execPath,['scripts/export-public-meals.mjs','dist'],{stdio:'inherit'});
