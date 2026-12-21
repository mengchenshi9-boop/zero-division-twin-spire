'use strict';
// Prefer a user override or an installed local dependency, then the desktop runtime.
const path=require('node:path'),os=require('node:os');
let mod=process.env.PLAYWRIGHT;
if(!mod){
  try{mod=require.resolve('playwright')}
  catch{mod=path.join(os.homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node','node_modules','playwright')}
}
module.exports=require(mod);
