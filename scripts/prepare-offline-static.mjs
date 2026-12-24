import {cp,mkdir,rm,writeFile} from 'node:fs/promises';
import {REVIEWED_RELEASE_REVISION} from '../lib/reviewed-catalog-sync.mjs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {validateRecipeIntake} from './validate-recipe-intake.mjs';
const issues=await validateRecipeIntake();
if(issues.length)throw Error('Recipe publication checks failed:\n'+issues.join('\n'));
const files=["index.html", "terms.html", "privacy.html", "styles.css", "app.js", "favicon.svg", "assets/", "lib/", "docs/"];
await rm('dist',{recursive:true,force:true});
await mkdir('dist',{recursive:true});
for(const file of files) await cp(file,file==='public/'?'dist':path.join('dist',file),{recursive:true});

await writeFile(path.join('dist','plan-revision.json'),JSON.stringify({revision:REVIEWED_RELEASE_REVISION})+'\n');
execFileSync(process.execPath,['scripts/export-public-meals.mjs','dist'],{stdio:'inherit'});
