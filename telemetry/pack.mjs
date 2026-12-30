// Only ship the static resources the dashboard needs, never a repo directory.
import {mkdir, copyFile} from 'node:fs/promises';
const base = new URL('../', import.meta.url), out = new URL('dist/dashboard/',base);
for(const name of ['stats/index.html','stats/dashboard.js','stats/dashboard.css','stats/data.js','assets/title.png','route.js']){
  const dest = new URL(name,out);
  await mkdir(new URL('.',dest),{recursive:true});
  await copyFile(new URL(name,base),dest);
}
