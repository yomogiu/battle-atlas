const packs=require('./catalog.cjs').sync();
const fs=require('node:fs'),path=require('node:path');
const [filename='Battle Atlas.html',start]=process.argv.slice(2);
if(start!==undefined&&start!=='bastille'&&!packs.some(p=>p.id===start))
  throw Error('Unknown opening study. Use an ID listed by node atlas.cjs list.');
const load=f=>fs.readFileSync(path.join(__dirname,'dist',f),'utf8');
const css=load('style.css').replace(/url\((fonts\/[^)]+ttf)\)/g,(_,f)=>
  'url(data:font/ttf;base64,'+fs.readFileSync(path.join(__dirname,'dist',f)).toString('base64')+')');
const licenses=fs.readdirSync(path.join(__dirname,'dist','fonts')).filter(f=>f.endsWith('.txt')).map(f=>load('fonts/'+f)).join('\n');
const output=load('index.html').replace('<body>',start?'<body data-start="'+start+'">':'<body>')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>\n<!--\n'+licenses+'\n-->')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,f)=>'<script>\n'+load(f)+'\n</script>');
fs.writeFileSync(filename,output);
