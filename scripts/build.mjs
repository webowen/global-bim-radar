import {build} from 'esbuild';
import {mkdir,copyFile} from 'node:fs/promises';
await mkdir('build',{recursive:true});await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});
await build({entryPoints:['src/client.js'],bundle:true,format:'esm',minify:true,outfile:'build/client.js'});
await build({entryPoints:['src/server.js'],bundle:true,format:'esm',minify:true,outfile:'dist/server/index.js',loader:{'.html':'text','.md':'text'},plugins:[{name:'client-text',setup(b){b.onLoad({filter:/build\/client\.js$/},async a=>({contents:await (await import('node:fs/promises')).readFile(a.path,'utf8'),loader:'text'}));}}]});
await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
