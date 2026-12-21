'use strict';
const {launch,pageFor,fs,root,path}=require('./browser.cjs');
const {story,dual,veteran,seek,frame}=require('./showcase.cjs');
const A=require('node:assert/strict');
async function snap(p,name,ms=310){
  await p.mouse.move(4,4);await p.capture('!'+name+'.png',ms);A.deepEqual(p.errors,[]);
}
async function panels(b){
 const p=await pageFor(b);
 await snap(p,'01-主界面',720);
 await p.click('#mapBtn');await p.click('[data-zone="1"]');await snap(p,'02-战区选择');
 await p.click('#close');await p.click('#journeyBtn');await snap(p,'03-三境远征');
 await p.click('#close');await p.click('#rushBtn');await snap(p,'04-首领连战');
 await p.load(veteran(true));await p.click('#gearBtn');await p.click('[data-gear="4"]');await snap(p,'05-战术装备');
 await p.click('#fitting');await snap(p,'06-套装试穿',560);
 await p.click('#backProfile');await p.click('[data-gear="8"]');await p.click('#compare');await snap(p,'07-换装对比');
 await p.click('#compareBack');await p.click('[data-open="core"]');await snap(p,'08-核心强化');
 await p.click('[data-open="signs"]');await snap(p,'09-初始词条');await p.click('#recommended');await snap(p,'10-推荐配装');
 await p.click('#backAdvice');await p.click('[data-open="map"]');await p.click('#pact');await snap(p,'11-挑战契约');
 await p.click('#pactBack');await p.click('#depthBtn');await snap(p,'12-裂隙阶梯');
 await p.close();
}
async function fights(b){
 const p=await pageFor(b);
 await story(p,3);const s=await p.tick(66,'relic');A.equal(s.special,'relic');await snap(p,'13-遗物选择');
 for(const [i,t,title] of [[0,291.02,'14-深海轨炮'],[1,155.05,'15-千面天狐'],[2,171.47,'16-港湾星雨'],[3,184.23,'17-冰原拔刀'],[4,206.10,'18-沙海黑洞'],[5,216.58,'19-海底纸鹤'],[6,240.84,'20-熔火月弓'],[7,255.09,'21-王座音浪']]){
   await story(p,i);await seek(p,t);A.equal((await frame(p,t)).state,'play');await snap(p,title,110);
 }
 await dual(p);await seek(p,155.44);await frame(p,155.44);
 A(await p.isVisible('#twinBoss'));await snap(p,'22-双首领',145);
 A.equal((await p.tick(350)).state,'win');await snap(p,'23-裂隙结算');
 await p.click('#damageBtn');await snap(p,'28-伤害统计');
 await p.click('[data-chart="boss"]');await snap(p,'29-首领伤害');await p.click('#exitReport');
 await story(p,1);A.equal((await p.tick(246)).state,'win');
 await snap(p,'30-首通解锁');
 const items=p.locator('[data-loot]');
 await items.first().click();await p.click('#lootEquip');
 await items.last().click();await snap(p,'31-结算换装');await p.click('#lootBack');
 await p.close();
}
async function touch(b){
 const p=await pageFor(b,390,844,true);
 await snap(p,'24-手机首页',680);await p.tap('#mapBtn');await snap(p,'25-手机选关');
 await p.tap('#close');await p.tap('#journeyBtn');await snap(p,'26-手机远征');
 await story(p,4);await seek(p,206.10);await frame(p,206.10);await snap(p,'27-手机实战');
 await p.close();
}
(async()=>{
  fs.mkdirSync(path.join(root,'实机截图'),{recursive:true});
  const b=await launch();
  try{await panels(b);await fights(b);await touch(b);console.log('OK',fs.readdirSync(path.join(root,'实机截图')).length,'screenshots')}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

