// Node entry point. Only static, local engine code runs in this context.
// Packs are passed as JSON strings, never interpolated as source code.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'dist',name),'utf8');
const scripts=['js/engine.js','js/art.js','battles/valmy.js','js/actors.js','js/field.js','js/battle-kit.js','js/action.js'];
const core=vm.runInNewContext(scripts.map(read).join('\n;\n')+'\n;({ ...BattleKit, shadowMap, renderMap, camera, positionAt, drawActors, drawBattle, drawRoutes })',{URL,TextEncoder});
module.exports=core;
