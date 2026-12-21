'use strict';
// Optional authoring tool. The checked-in thumbnails can be used without FFmpeg.
const fs = require('node:fs'), path = require('node:path');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
process.chdir(path.join(__dirname,'..'));
const names = ['deepseek','gpt','gemini','claude','grok','qwen','kimi','doubao',
  'map-a','map-b','spire','ode-a','ode-b','treasure','forge','path-a','path-b'];
const previews={};
for (const name of names){
  const file = 'assets/'+name+'.webp';
  const width = name.startsWith('path-')?192:/^(ode-|treasure|forge)/.test(name)?256:name==='spire'?512:name.startsWith('map-')?384:400;
  const q = /^(ode-|treasure|forge|map-)/.test(name)?54:name.startsWith('path-')?48:69;
  const mini = execFileSync(process.env.FFMPEG||'ffmpeg',
    ['-loglevel','error','-i',file,'-frames:v','1','-vf','scale='+width+':-2:flags=lanczos',
     '-c:v','libwebp','-compression_level','6','-q:v',String(q),'-f','webp','pipe:1']);
  previews[name]={
    source:createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
    content:mini.toString('base64')
  };
  console.log(name,mini.length);
}
fs.writeFileSync('web/previews.json',JSON.stringify(previews,null,2)+'\n');
