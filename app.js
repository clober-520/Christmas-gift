'use strict';
const POPULATION = 1_400_000_000;
// Demo debt-pool totals in RMB. Replace these illustrative values with a sourced,
// same-date and same-scope dataset before presenting them as official statistics.
const PACKS = {
  evergrande:{name:'恒大债务',sub:'企业风险 · 债权与清盘',price:28,total:2_400_000_000_000,art:'evergrande',code:'EG-SSR',desc:'恒大债务模拟池'},
  national:{name:'全国债务',sub:'全国非金融部门债务模拟',price:48,total:443_000_000_000_000,art:'government',code:'CN-SSR',desc:'全国债务模拟池'},
  government:{name:'政府债务',sub:'中央与地方政府债务模拟',price:88,total:126_000_000_000_000,art:'government',code:'GOV-SR',desc:'政府债务模拟池'},
  corporate:{name:'企业债务',sub:'非金融企业债务模拟',price:128,total:176_000_000_000_000,art:'infrastructure',code:'COR-SR',desc:'企业债务模拟池'},
  household:{name:'居民债务',sub:'住房 · 消费 · 家庭部门',price:188,total:88_000_000_000_000,art:'household',code:'HOU-R',desc:'居民债务模拟池'}
};
const $=id=>document.getElementById(id);
const fmt=n=>'¥'+Math.round(n).toLocaleString('zh-CN');
const fmt2=n=>'¥'+Number(n).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});
const KEY='debt-gacha-ledger-v3';
let state={wallet:368724.86,selected:'evergrande',quantity:1,ledgers:{},collection:[]};
try{state={...state,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{}
for(const [key,p] of Object.entries(PACKS)){
  const old=state.ledgers[key];
  if(!old || !Number.isFinite(old.remainingTotal) || !Number.isFinite(old.remainingPeople)) state.ledgers[key]={remainingTotal:p.total,remainingPeople:POPULATION,assigned:0};
}
let busy=false,queue=[],currentIndex=0;
function persist(){localStorage.setItem(KEY,JSON.stringify(state))}
function ledger(){return state.ledgers[state.selected]}
function update(){
 const p=PACKS[state.selected],l=ledger();
 $('walletBalance').textContent=Number(state.wallet).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});
 $('qtyValue').textContent=state.quantity;$('totalCost').textContent=(p.price*state.quantity).toLocaleString('zh-CN');
 $('poolTotal').textContent=fmt(p.total);$('poolAssigned').textContent=fmt(l.assigned);$('poolAverage').textContent=fmt2(l.remainingPeople?l.remainingTotal/l.remainingPeople:0);$('poolRemain').textContent='剩余 '+l.remainingPeople.toLocaleString('zh-CN')+' 人';
 $('openPackBtn').disabled=busy||state.wallet<p.price*state.quantity||l.remainingPeople<state.quantity;
 $('collectionCount').textContent=state.collection.length+' 张';
}
function choosePack(key){if(busy)return;state.selected=key;const p=PACKS[key];document.querySelectorAll('.pack-choice').forEach(b=>b.classList.toggle('active',b.dataset.pack===key));$('packGirl').src='assets/'+p.art+'.jpg';$('packGirl').alt=p.name+'动漫角色';$('packTitle').textContent=p.name;$('packSub').textContent=p.sub;$('coverCode').textContent=p.code;$('drawMessage').textContent='已选择 '+p.name+' 卡包。';$('packCover').classList.remove('hidden');$('envelopeScene').classList.add('hidden');$('cardReveal').classList.add('hidden');update();persist()}
function randAmount(key){
 const l=state.ledgers[key];
 if(l.remainingPeople<=1){const last=l.remainingTotal;l.assigned+=last;l.remainingTotal=0;l.remainingPeople=0;return last}
 const avg=l.remainingTotal/l.remainingPeople;
 // Heavy-tailed random multiplier: many small shares, occasional very large shares.
 // Clamp the draw so the remaining population always retains a positive balance.
 let multiplier=6*Math.pow(Math.random(),5); // expected value = 1
 let amount=avg*multiplier;
 const reserveFloor=avg*0.002;
 const maxAllowed=Math.max(0,l.remainingTotal-reserveFloor*(l.remainingPeople-1));
 amount=Math.min(amount,maxAllowed);
 amount=Math.max(0,Math.min(amount,l.remainingTotal));
 // Keep currency at fen precision; the final simulated person receives the exact remainder.
 amount=Math.floor(amount*100)/100;
 l.remainingTotal=Math.max(0,Math.round((l.remainingTotal-amount)*100)/100);
 l.remainingPeople-=1;l.assigned=Math.round((l.assigned+amount)*100)/100;
 return amount;
}
function rarity(amount,baseline){const x=amount/Math.max(1,baseline);return x>=4?['SSR','rarity-ssr']:x>=1.8?['SR','rarity-sr']:['R','rarity-r']}
function buildCard(key,amount,sequence,baseline){const p=PACKS[key],[r,cls]=rarity(amount,baseline);return {id:Date.now()+'-'+sequence+'-'+Math.random().toString(36).slice(2,7),pack:key,name:p.name,amount,baseline,rarity:r,cls,art:p.art,desc:p.desc}}
function cardMarkup(c){return `<article class="debt-card ${c.cls}"><img src="assets/${c.art}.jpg" alt="${c.name}动漫人物卡面"><div class="card-top"><span>${c.rarity} · DEBT CARD</span><span>${c.pack.toUpperCase()}</span></div><div class="card-bottom"><h2>${c.name} · 人均分配卡</h2><div class="amount">${fmt2(c.amount)}</div><div class="base">当前池人均基准：${fmt2(c.baseline)}</div><div class="allocation">模拟随机抽取 1 人 · 本卡金额已从该债务池扣除<br>人物为原创动漫视觉素材，金额为模型分配结果</div></div></article>`}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function showOne(c,i,total){
 $('packCover').classList.add('hidden');$('cardReveal').classList.add('hidden');$('envelopeScene').classList.remove('hidden');$('envelopeLabel').textContent=`拆开第 ${i}/${total} 包`;
 const env=$('envelopeScene').querySelector('.envelope');env.className='envelope';await sleep(80);env.classList.add('shake');await sleep(850);env.classList.remove('shake');env.classList.add('open');await sleep(620);
 $('envelopeScene').classList.add('hidden');$('cardReveal').innerHTML=cardMarkup(c);$('cardReveal').classList.remove('hidden');await sleep(1150);
}
function renderAlbum(){const root=$('cardCollection');if(!state.collection.length){root.innerHTML='<div class="empty-album">抽到的角色卡会保存在这里</div>';return}root.innerHTML=state.collection.slice(-30).reverse().map(c=>`<article class="album-card"><img src="assets/${c.art}.jpg" alt="动漫角色"><div class="album-info"><b>${c.name} · ${c.rarity}</b><span>${fmt2(c.amount)}</span></div></article>`).join('')}
async function openPacks(){if(busy)return;const p=PACKS[state.selected],cost=p.price*state.quantity,l=ledger();if(state.wallet<cost||l.remainingPeople<state.quantity)return;
 busy=true;state.wallet=Math.round((state.wallet-cost)*100)/100;queue=[];
 for(let i=0;i<state.quantity;i++){const baseline=l.remainingPeople?l.remainingTotal/l.remainingPeople:0;const amount=randAmount(state.selected);queue.push(buildCard(state.selected,amount,i,baseline));}
 state.collection.push(...queue);persist();update();renderAlbum();$('drawMessage').textContent=`正在开启 ${queue.length} 包…`;
 for(let i=0;i<queue.length;i++){await showOne(queue[i],i+1,queue.length);$('drawMessage').textContent=`已揭晓 ${i+1}/${queue.length} 张 · ${queue[i].name} ${fmt2(queue[i].amount)}`;}
 $('cardReveal').classList.add('hidden');$('packCover').classList.remove('hidden');$('drawMessage').textContent=`开包完成，获得 ${queue.length} 张卡。账本已同步更新。`;
 busy=false;update();persist();
}
document.querySelectorAll('.pack-choice').forEach(b=>b.addEventListener('click',()=>choosePack(b.dataset.pack)));
$('qtyMinus').addEventListener('click',()=>{if(!busy){state.quantity=Math.max(1,state.quantity-1);update()}});
$('qtyPlus').addEventListener('click',()=>{if(!busy){state.quantity=Math.min(10,state.quantity+1);update()}});
$('openPackBtn').addEventListener('click',openPacks);
$('resetWallet').addEventListener('click',()=>{if(busy)return;state.wallet=368724.86;update();persist();$('drawMessage').textContent='演示余额已重置；债务分配账本不会重置。'});
choosePack(state.selected in PACKS?state.selected:'evergrande');renderAlbum();update();
