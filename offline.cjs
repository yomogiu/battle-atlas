require('./catalog.cjs').sync();
const fs=require('node:fs'),path=require('node:path');
const load=f=>fs.readFileSync(path.join(__dirname,'dist',f),'utf8');
const css=load('style.css').replace(/url\((fonts\/[^)]+ttf)\)/g,(_,f)=>
  'url(data:font/ttf;base64,'+fs.readFileSync(path.join(__dirname,'dist',f)).toString('base64')+')');
const licenses=fs.readdirSync(path.join(__dirname,'dist','fonts')).filter(f=>f.endsWith('.txt')).map(f=>load('fonts/'+f)).join('\n');
const output=load('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>\n<!--\n'+licenses+'\n-->')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,f)=>'<script>\n'+load(f)+'\n</script>');
fs.writeFileSync(process.argv[2]||'Battle Atlas.html',output);
