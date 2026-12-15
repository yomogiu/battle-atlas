require('./catalog.cjs').sync();
// Build the hosted copy with a single script request and versioned assets.
// Development and the offline packager both read the modular version in dist.
const fs=require('node:fs'),crypto=require('node:crypto'),vm=require('node:vm');
process.chdir(__dirname);
const hash=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,10);
const style=fs.readFileSync('dist/style.css','utf8');
let js='';
const html=fs.readFileSync('dist/index.html','utf8').replace(/<script src="([^"]+)"><\/script>/g,(_,f)=>{
  js+=fs.readFileSync('dist/'+f,'utf8')+'\n;\n';
  return '';
});
new vm.Script(js);
fs.mkdirSync('out',{recursive:true});
fs.cpSync('dist/fonts','out/fonts',{recursive:true});
fs.writeFileSync('out/style.css',style);
fs.writeFileSync('out/atlas.js',js);
fs.writeFileSync('out/index.html',html.replace('href="style.css"','href="style.css?v='+hash(style)+'"')
  .replace('</body>',()=>'<script src="atlas.js?v='+hash(js)+'"></script>\n</body>'));
