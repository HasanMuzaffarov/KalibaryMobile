'use strict';
/* Two-player mini games. They share the page's canvas (1200 x 640 world), sounds and beaver art.
   Loaded before the main script, so nothing here touches it until a game starts. */
let curMini=null,M2=null,mScore=[0,0];
const held2=[{},{}];

const MT={
 uz:{football:'Futbol',basketball:'Basketbol',snake:'Snake',poker:'Video poker',blackjack:'Blackjack',tetris:'Tetris',boss:'Boss',next:'Keyingi',dealer:'Diler',deal:'ALMASHTIR',ready:'TAYYOR',hold:'Kartani ushlab qolish uchun bosing',bwin:'Boss yengildi!',blose:'Boss g‘alaba qozondi',bust:'Oshib ketdi',draw:'Durang',goal:'GOL!',hands:['Katta karta','Juftlik','Ikki juftlik','Uchlik','Strit','Flesh','Full xaus','Kare','Strit flesh','Royal flesh']},
 ru:{football:'Футбол',basketball:'Баскетбол',snake:'Змейка',poker:'Видеопокер',blackjack:'Блэкджек',tetris:'Тетрис',boss:'Босс',next:'Далее',dealer:'Дилер',deal:'ЗАМЕНИТЬ',ready:'ГОТОВО',hold:'Нажмите на карту, чтобы оставить',bwin:'Босс побеждён!',blose:'Босс победил',bust:'Перебор',draw:'Ничья',goal:'ГОЛ!',hands:['Старшая карта','Пара','Две пары','Тройка','Стрит','Флеш','Фулл-хаус','Каре','Стрит-флеш','Роял-флеш']},
 en:{football:'Football',basketball:'Basketball',snake:'Snake',poker:'Video poker',blackjack:'Blackjack',tetris:'Tetris',boss:'Boss',next:'Next',dealer:'Dealer',deal:'DRAW',ready:'READY',hold:'Tap a card to keep it',bwin:'Boss defeated!',blose:'The boss wins',bust:'Bust',draw:'Draw',goal:'GOAL!',hands:['High card','Pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush','Royal flush']}};
const MN=()=>MT[cfg.lang]||MT.uz;
const PNAME=i=>T().p+' '+(i+1);

/* ---------- touch buttons ---------- */
// [player, key, text, centre x (share of width), centre y (share of height), width, height] sizes in "units"
const cross=(p,keys)=>{const left=p===0,cx=left?1.6:-1.6,out=[];
 for(const[k,t,dx,dy]of keys)out.push([p,k,t,[left?0:1,cx+dx],[1,-1.6+dy],1,1]);return out};
const PADS={
 tetris:()=>[0,1].flatMap(p=>cross(p,[['u','↻',0,-1],['l','←',-1,0],['r','→',1,0],['d','↓',0,1]])),
 snake:()=>[0,1].flatMap(p=>cross(p,[['u','↑',0,-1],['l','←',-1,0],['r','→',1,0],['d','↓',0,1]])),
 blackjack:()=>[[0,'h','HIT',[0,0],.16],[0,'s','STAND',[0,0],.36],[1,'h','HIT',[0,0],.64],[1,'s','STAND',[0,0],.84]].map(([p,k,t,,fx])=>[p,k,t,[fx,0],[1,-.75],2.4,1.1]),
 poker:()=>[0,1].map(p=>[p,'h',MN().deal,[p?.75:.25,0],[1,-.75],3.6,1.1]),
 football:()=>[0,1].flatMap(p=>sport(p,'⚽')),
 basketball:()=>[0,1].flatMap(p=>sport(p,'🏀')),
 boss:()=>[0,1].flatMap(p=>sport(p,'💥'))};
function sport(p,icon){const s=p?-1:1,x=p?1:0;return[
 [p,p?'r':'l',p?'→':'←',[x,s*.75],[1,-.8],1.2,1.2],[p,p?'l':'r',p?'←':'→',[x,s*2.1],[1,-.8],1.2,1.2],
 [p,'u','JUMP',[x,s*3.7],[1,-.8],1.5,1.2],[p,'f',icon,[x,s*.9],[1,-2.3],1.4,1.4]]}

function padBox(){let box=document.getElementById('miniPads');if(!box){box=document.createElement('div');box.id='miniPads';document.body.appendChild(box)}return box}
function buildMiniPads(){const box=padBox();box.textContent='';if(!curMini)return;
 const u=Math.min(52,innerHeight*.125,innerWidth*.062);
 for(const[p,k,text,[fx,ox],[fy,oy],w,h]of PADS[curMini]()){const b=document.createElement('button');b.className='mpad';b.textContent=text;
  const bw=w*u,bh=h*u;b.style.cssText=`left:${fx*innerWidth+ox*u-bw/2}px;top:${fy*innerHeight+oy*u-bh/2}px;width:${bw}px;height:${bh}px;background:${p?'#c2562b':'#1e88a8'};font-size:${u*(text.length>2?.34:.55)}px`;
  b.dataset.p=p;b.dataset.k=k;
  b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}b.classList.add('press');miniKey(p,k,true)};
  b.onpointerup=b.onpointercancel=()=>{b.classList.remove('press');miniKey(p,k,false)};
  box.appendChild(b)}}
function showMiniPads(on){const box=padBox();box.style.display=on?'block':'none';if(!on){held2[0]={};held2[1]={};box.querySelectorAll('.press').forEach(n=>n.classList.remove('press'))}}
function miniKey(p,k,down){const was=held2[p][k];held2[p][k]=down;if(state!=='mini'||!M2||!M2.press)return;
 if(down&&!was)M2.press(p,k);
 // football and basketball: letting go of the joystick kicks or shoots
 else if(!down&&was&&(k==='l'||k==='r')&&(curMini==='football'||curMini==='basketball')&&!held2[p].l&&!held2[p].r)M2.press(p,'f')}

/* ---------- common ---------- */
function startMini(name){curMini=name;mScore=[0,0];M2=GAMES[name]();state='mini';beavers=[];parts=[];shake=0;show(null);buildMiniPads();showMiniPads(true)}
function endMini(text){state='win';$('winText').textContent=text;document.querySelector('[data-go=again]').style.display='';show('sWin')}
function miniPoint(p,goal){mScore[p]++;sfx(700,.2,'sine',1200);if(mScore[p]>=goal){endMini(PNAME(p)+' '+T().win);return true}return false}
function miniUpdate(){frame++;for(const q of parts){q.x+=q.vx;q.y+=q.vy;q.vy+=.35;q.t--}parts=parts.filter(q=>q.t>0);M2.update()}
function miniDraw(){x.save();M2.draw();for(const q of parts)oval(x,q.x,q.y,4,4,q.c);x.restore()}
function backdrop(a,b){const m=innerWidth/view.s,n=innerHeight/view.s,g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect((W-m)/2,(H-n)/2,m,n)}
const scoreText=(sep,y)=>label(mScore[0]+sep+mScore[1],W/2,y||46,40);

/* ---------- playing cards ---------- */
const RANKS=['2','3','4','5','6','7','8','9','10','J','Q','K','A'],SUITS=['♠','♥','♦','♣'];
function deck(){const d=[];for(let r=0;r<13;r++)for(let s=0;s<4;s++)d.push({r,s});for(let i=d.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[d[i],d[j]]=[d[j],d[i]]}return d}
function card(c,a,b,w,hidden){const h=w*1.4;rr(x,a+3,b+4,w,h,8,'#0004');rr(x,a,b,w,h,8,hidden?'#8a5a2b':'#fff');
 if(hidden){rr(x,a+6,b+6,w-12,h-12,5,'#c98d4f');return}
 x.fillStyle=c.s===1||c.s===2?'#d32f2f':'#111';x.textAlign='center';x.font='800 '+w*.36+'px system-ui';x.fillText(RANKS[c.r],a+w/2,b+h*.4);x.font=w*.5+'px system-ui';x.fillText(SUITS[c.s],a+w/2,b+h*.82)}
function blackjackValue(cards){let v=0,aces=0;for(const c of cards){if(c.r===12){v+=11;aces++}else v+=Math.min(10,c.r+2)}while(v>21&&aces){v-=10;aces--}return v}
function pokerRank(cards){const rs=cards.map(c=>c.r).sort((a,b)=>b-a),count={};rs.forEach(r=>count[r]=(count[r]||0)+1);
 const groups=Object.keys(count).map(Number).sort((a,b)=>count[b]-count[a]||b-a),shape=groups.map(r=>count[r]).join(''),flush=cards.every(c=>c.s===cards[0].s),low=rs.join()==='12,3,2,1,0';
 const straight=shape==='11111'&&(rs[0]-rs[4]===4||low);let cat=0;
 if(straight&&flush)cat=!low&&rs[0]===12?9:8;else if(shape==='41')cat=7;else if(shape==='32')cat=6;else if(flush)cat=5;else if(straight)cat=4;else if(shape==='311')cat=3;else if(shape==='221')cat=2;else if(shape==='2111')cat=1;
 return{cat,key:[cat,...(low?[3,2,1,0,-1]:groups)]}}
const compare=(a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){const d=(a[i]??-1)-(b[i]??-1);if(d)return Math.sign(d)}return 0};

const GAMES={
/* ---------- blackjack: both players against the dealer ---------- */
blackjack(){let d,h,dealer,done,wait,msg;
 const deal=()=>{d=deck();h=[[d.pop(),d.pop()],[d.pop(),d.pop()]];dealer=[d.pop(),d.pop()];done=[false,false];wait=0;msg=['',''];for(const p of[0,1])if(blackjackValue(h[p])===21)done[p]=true};
 deal();
 const settle=()=>{while(blackjackValue(dealer)<17)dealer.push(d.pop());const dv=blackjackValue(dealer);
  for(const p of[0,1]){const v=blackjackValue(h[p]);if(v>21)msg[p]=MN().bust;else if(dv>21||v>dv){msg[p]='+1';mScore[p]++}else msg[p]=v===dv?MN().draw:'✖'}wait=180;sfx(600,.25,'sine',900)};
 return{press(p,k){if(wait||done[p])return;if(k==='h'){h[p].push(d.pop());sfx(420,.06,'square');if(blackjackValue(h[p])>=21)done[p]=true}else done[p]=true},
  update(){if(wait){if(--wait===0){const[a,b]=mScore;if(Math.max(a,b)>=5&&a!==b)endMini(PNAME(a>b?0:1)+' '+T().win);else deal()}}else if(done[0]&&done[1])settle()},
  draw(){backdrop('#1b6b45','#0e3d28');rr(x,W/2-3,190,6,450,3,'#fff5');scoreText(' : ',40);
   label(MN().dealer+(wait?'  '+blackjackValue(dealer):''),W/2,80,22);dealer.forEach((c,i)=>card(c,W/2-dealer.length*38+i*76,92,68,!wait&&i>0));
   for(const p of[0,1]){const cx=p?900:300,step=Math.min(84,360/h[p].length);h[p].forEach((c,i)=>card(c,cx-(step*(h[p].length-1)+80)/2+i*step,280,80));
    label(PNAME(p)+': '+blackjackValue(h[p]),cx,250,26,PC[p]);label(wait?msg[p]:done[p]?'✓':'',cx,450,34,'#ffcf5c')}}}},

/* ---------- video poker: better hand wins the point ---------- */
poker(){let d,h,keep,done,wait,res;
 const deal=()=>{d=deck();h=[0,1].map(()=>[0,1,2,3,4].map(()=>d.pop()));keep=[Array(5).fill(false),Array(5).fill(false)];done=[false,false];wait=0;res=null};deal();
 const cx=(p,i)=>(p?625:35)+i*108,cy=250;
 return{press(p){if(wait||done[p])return;h[p]=h[p].map((c,i)=>keep[p][i]?c:d.pop());done[p]=true;sfx(520,.1,'square',300)},
  tap(a,b){if(wait)return;for(const p of[0,1])for(let i=0;i<5;i++)if(!done[p]&&a>=cx(p,i)&&a<cx(p,i)+100&&b>=cy-20&&b<cy+150){keep[p][i]=!keep[p][i];sfx(700,.05,'sine')}},
  update(){if(wait){if(--wait===0){const[a,b]=mScore;if(Math.max(a,b)>=5&&a!==b)endMini(PNAME(a>b?0:1)+' '+T().win);else deal()}}
   else if(done[0]&&done[1]){res=h.map(pokerRank);const c=compare(res[0].key,res[1].key);if(c)mScore[c>0?0:1]++;res.win=c;wait=200;sfx(600,.25,'sine',900)}},
  draw(){backdrop('#3b2a63','#1d1438');scoreText(' : ');label(MN().hold,W/2,90,20,'#ffcf5c');
   for(const p of[0,1]){const mid=cx(p,2)+50;label(PNAME(p),mid,180,28,PC[p]);
    h[p].forEach((c,i)=>{const up=keep[p][i]&&!wait?18:0;card(c,cx(p,i),cy-up,100);if(keep[p][i]&&!done[p])label('✓',cx(p,i)+50,cy+170,26,'#ffcf5c')});
    label(MN().hands[pokerRank(h[p]).cat],mid,470,24);if(done[p]&&!wait)label('✓',mid,510,30,'#ffcf5c');if(wait&&res)label(res.win===0?MN().draw:(res.win>0?0:1)===p?'+1':'✖',mid,520,36,'#ffcf5c')}}}},

/* ---------- tetris: clearing two or more lines sends rows to the rival ---------- */
tetris(){const C=10,R=20,S=27,BX=[268,662],BY=76;
 const SHAPES=[[[0,1],[1,1],[2,1],[3,1]],[[0,0],[0,1],[1,1],[2,1]],[[2,0],[0,1],[1,1],[2,1]],[[1,0],[2,0],[1,1],[2,1]],[[1,0],[2,0],[0,1],[1,1]],[[1,0],[0,1],[1,1],[2,1]],[[0,0],[1,0],[1,1],[2,1]]];
 const SIZE=[4,3,3,4,3,3,3],COL=['#4dd0e1','#5c8dff','#ffa726','#ffee58','#66bb6a','#ba68c8','#ef5350','#8d99a6'];
 let B,over=0;
 const piece=t=>({t,c:SHAPES[t].map(q=>q.slice()),x:3,y:0});
 const rnd=()=>Math.random()*7|0;
 const fits=(g,p,dx,dy,cells)=>(cells||p.c).every(([a,b])=>{const i=p.x+a+dx,j=p.y+b+dy;return i>=0&&i<C&&j<R&&(j<0||!g[j][i])});
 const fresh=()=>({g:Array.from({length:R},()=>Array(C).fill(0)),p:piece(rnd()),n:rnd(),t:0,rep:0,lines:0});
 const reset=()=>{B=[fresh(),fresh()]};reset();
 const lose=p=>{over=60;sfx(120,.4,'sawtooth',50);miniPoint(1-p,3)};
 function lock(p){const s=B[p];for(const[a,b]of s.p.c)if(s.p.y+b>=0)s.g[s.p.y+b][s.p.x+a]=s.p.t+1;
  const left=s.g.filter(row=>row.some(v=>!v)),n=R-left.length;
  if(n){while(left.length<R)left.unshift(Array(C).fill(0));s.g=left;s.lines+=n;sfx(500,.18,'square',1000);
   const o=B[1-p];for(let i=1;i<n;i++){const hole=Math.random()*C|0;o.g.shift();o.g.push(Array.from({length:C},(_,c)=>c===hole?0:8));if(!fits(o.g,o.p,0,0))o.p.y--}}
  s.p=piece(s.n);s.n=rnd();s.t=0;held2[p].d=false;if(!fits(s.g,s.p,0,0))lose(p)}
 const move=(p,dx)=>{const s=B[p];if(fits(s.g,s.p,dx,0))s.p.x+=dx};
 return{press(p,k){const s=B[p];if(over)return;
   if(k==='l'||k==='r'){move(p,k==='l'?-1:1);s.rep=0}
   if(k==='u'){const n=SIZE[s.p.t],turned=s.p.c.map(([a,b])=>[n-1-b,a]);for(const kick of[0,-1,1,-2,2])if(fits(s.g,s.p,kick,0,turned)){s.p.c=turned;s.p.x+=kick;sfx(600,.04,'sine');break}}},
  update(){if(over){if(--over===0)reset();return}
   for(const p of[0,1]){if(over)return;const s=B[p],k=held2[p];
    if(k.l!==k.r&&(k.l||k.r)){if(++s.rep>12&&s.rep%4===0)move(p,k.l?-1:1)}
    const speed=k.d?3:Math.max(8,34-s.lines);
    if(++s.t>=speed){s.t=0;if(fits(s.g,s.p,0,1))s.p.y++;else lock(p)}}},
  draw(){backdrop('#1c2440','#0d1224');scoreText('  |  ',40);
   for(const p of[0,1]){const s=B[p],ox=BX[p],cell=(i,j,v)=>{rr(x,ox+i*S+1,BY+j*S+1,S-2,S-2,4,COL[v-1]);rr(x,ox+i*S+4,BY+j*S+4,S-8,4,1,'#fff6')};
    rr(x,ox-4,BY-4,C*S+8,R*S+8,8,PC[p]);x.fillStyle='#0b0f1e';x.fillRect(ox,BY,C*S,R*S);
    s.g.forEach((row,j)=>row.forEach((v,i)=>{if(v)cell(i,j,v)}));
    for(const[a,b]of s.p.c)if(s.p.y+b>=0)cell(s.p.x+a,s.p.y+b,s.p.t+1);
    const nx=p?950:150;rr(x,nx,BY,100,80,8,'#0b0f1e');label(MN().next,nx+50,BY+104,18);
    for(const[a,b]of SHAPES[s.n])rr(x,nx+14+a*19,BY+20+b*19,17,17,3,COL[s.n])}}}},

/* ---------- snake: two fields side by side, first to 10 apples ---------- */
snake(){const N=18,S=24,OX=[150,618],OY=92;let t=0,A;
 const food=s=>{let f;do f=[Math.random()*N|0,Math.random()*N|0];while(s.body.some(q=>q[0]===f[0]&&q[1]===f[1]));return f};
 const fresh=()=>{const s={body:[[5,9],[4,9],[3,9]],dir:[1,0],next:[1,0]};s.food=food(s);return s};A=[fresh(),fresh()];
 return{press(p,k){const s=A[p],v={l:[-1,0],r:[1,0],u:[0,-1],d:[0,1]}[k];if(v&&(v[0]!==-s.dir[0]||v[1]!==-s.dir[1]))s.next=v},
  update(){if(++t%9)return;for(const p of[0,1]){const s=A[p];s.dir=s.next;const h=[s.body[0][0]+s.dir[0],s.body[0][1]+s.dir[1]],eat=h[0]===s.food[0]&&h[1]===s.food[1];
    const rest=eat?s.body:s.body.slice(0,-1);
    if(h[0]<0||h[1]<0||h[0]>=N||h[1]>=N||rest.some(q=>q[0]===h[0]&&q[1]===h[1])){mScore[p]=Math.max(0,mScore[p]-2);A[p]=fresh();sfx(150,.3,'sawtooth',60);continue}
    s.body=[h,...rest];if(eat){s.food=food(s);if(miniPoint(p,10))return}}},
  draw(){backdrop('#16392a','#0c2318');scoreText('  |  ',50);
   for(const p of[0,1]){const s=A[p],ox=OX[p];rr(x,ox-5,OY-5,N*S+10,N*S+10,8,PC[p]);x.fillStyle='#10281d';x.fillRect(ox,OY,N*S,N*S);
    oval(x,ox+s.food[0]*S+12,OY+s.food[1]*S+12,9,9,'#ff5252');
    s.body.forEach((q,i)=>rr(x,ox+q[0]*S+1,OY+q[1]*S+1,S-2,S-2,i?6:10,i?'#8bc34a':'#dcedc8'));
    const[hx,hy]=s.body[0];oval(x,ox+hx*S+12+s.dir[0]*4,OY+hy*S+12+s.dir[1]*4,3,3,'#111');label(PNAME(p),ox+N*S/2,OY+N*S+34,22,PC[p])}}}},

/* ---------- ball games ---------- */
football(){return ballGame(false)},
basketball(){return ballGame(true)},

/* ---------- boss: two beavers against a skull ---------- */
boss(){const G=540,HP=220;let P,boss,shots,bones,t=0,end=0,won=false;
 P=[0,1].map(i=>({i,x:120+i*110,y:G,vy:0,face:1,hp:4,cd:0,safe:0}));boss={x:950,y:200,hp:HP};shots=[];bones=[];
 const throwBone=(sx,sy,tx,ty,v)=>{const a=Math.atan2(ty-sy,tx-sx);bones.push({x:sx,y:sy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,a:0})};
 return{update(){t++;if(end){if(--end===0)endMini(won?MN().bwin:MN().blose);return}
   for(const p of P){if(p.hp<=0)continue;const k=held2[p.i],dx=(k.r?1:0)-(k.l?1:0);p.x=Math.max(30,Math.min(760,p.x+dx*6));if(dx)p.face=dx;p.run=dx!==0;
    if(k.u&&p.y>=G){p.vy=-14;sfx(330,.1,'sine',520)}p.vy+=.65;p.y=Math.min(G,p.y+p.vy);if(p.y>=G)p.vy=0;
    if(p.cd)p.cd--;if(p.safe)p.safe--;
    if(k.f&&!p.cd){p.cd=11;p.face=1;const a=Math.atan2(boss.y-(p.y-35),boss.x-p.x);shots.push({x:p.x+30,y:p.y-35,vx:Math.cos(a)*15,vy:Math.sin(a)*15});sfx(520,.05,'square',140)}}
   const phase=Math.min(3,Math.floor((HP-boss.hp)/(HP/4)));
   boss.y=230+Math.sin(t/(50-phase*8))*130;boss.x=950+Math.sin(t/90)*(phase*45);
   const alive=P.filter(p=>p.hp>0);
   if(alive.length&&t>90&&t%(78-phase*11)===0){const q=alive[Math.random()*alive.length|0];const spread=phase>=2?[-60,0,60]:[0];for(const s of spread)throwBone(boss.x-60,boss.y+20,q.x+s,q.y-30,6+phase);sfx(200,.15,'triangle',90)}
   if(phase>=3&&t%45===0)bones.push({x:60+Math.random()*700,y:-30,vx:0,vy:7,a:0,skull:true});
   shots=shots.filter(s=>{s.x+=s.vx;s.y+=s.vy;if(Math.hypot(s.x-boss.x,s.y-boss.y)<70){boss.hp--;burst(s.x,s.y,'#eee',3,6);if(boss.hp<=0&&!end){won=true;end=100;burst(boss.x,boss.y,'#fff',60,16);shake=16;sfx(90,.8,'sawtooth',30)}return false}return s.x<W+40&&s.y>-40&&s.y<H});
   bones=bones.filter(b=>{b.x+=b.vx;b.y+=b.vy;b.a+=.25;for(const p of P)if(p.hp>0&&!p.safe&&Math.abs(b.x-p.x)<28&&b.y>p.y-68&&b.y<p.y+4){p.hp--;p.safe=60;shake=8;burst(p.x,p.y-30,'#ff7043',12,8);sfx(180,.15,'square',70);return false}return b.x>-60&&b.y<G+20&&b.y>-60});
   if(!P.some(p=>p.hp>0)&&!end){won=false;end=80}},
  draw(){backdrop('#3a1c4a','#160b22');x.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);shake*=.85;
   x.fillStyle='#4a3a2e';x.fillRect(-300,G,W+600,300);x.fillStyle='#6d5640';x.fillRect(-300,G,W+600,10);
   rr(x,300,34,600,20,8,'#000a');rr(x,303,37,Math.max(1,594*boss.hp/HP),14,6,'#e53935');for(let i=1;i<4;i++)oval(x,300+i*150,44,9,9,boss.hp/HP<=1-i/4?'#555':'#fff');label('💀',930,56,30);
   skull(boss.x,boss.y,1);
   for(const b of bones){if(b.skull)skull(b.x,b.y,.28);else{x.save();x.translate(b.x,b.y);x.rotate(b.a);rr(x,-16,-4,32,8,4,'#f5f0e1');for(const[i,j]of[[-16,-4],[-16,4],[16,-4],[16,4]])oval(x,i,j,5,5,'#f5f0e1');x.restore()}}
   for(const s of shots)rr(x,s.x-8,s.y-3,16,6,3,'#fff176');
   for(const p of P){if(p.hp<=0)continue;x.save();x.translate(p.x,p.y);x.scale(1.25,1.25);if(p.safe%8>3)x.globalAlpha=.4;beaver(x,cfg.skin[p.i],p.face,{mask:cfg.mask[p.i],gun:1,run:p.run});x.restore();label('♥'.repeat(p.hp),p.x,p.y-92,18,PC[p.i])}}}}
};

function skull(a,b,k){x.save();x.translate(a,b);x.scale(k,k);oval(x,0,-6,74,66,'#2b1a10');oval(x,0,-6,70,62,'#f5f0e1');rr(x,-36,34,72,38,10,'#f5f0e1');
 oval(x,-27,-8,19,22,'#1b0f1f');oval(x,27,-8,19,22,'#1b0f1f');oval(x,-27,-6,6,6,'#ff1744');oval(x,27,-6,6,6,'#ff1744');
 x.fillStyle='#1b0f1f';x.beginPath();x.moveTo(0,14);x.lineTo(-9,32);x.lineTo(9,32);x.fill();for(let i=-24;i<=24;i+=16)rr(x,i-2,50,4,22,1,'#1b0f1f');x.restore()}

// side-view football and basketball share players and ball physics
function ballGame(basket){const G=540,GOAL=basket?10:5,HOOP=[{x:1090,y:250},{x:110,y:250}]; // HOOP[p] is where player p scores
 let P,b,wait=0,msg='';
 const reset=()=>{P=[0,1].map(i=>({i,x:i?880:320,y:G,vx:0,vy:0,face:i?-1:1,cool:0}));b={x:W/2,y:200,vx:Math.random()<.5?-3:3,vy:0,hold:-1,by:-1,free:0}};reset();
 const score=(p,n,text)=>{mScore[p]+=n;msg=text;wait=90;burst(b.x,b.y,'#ffcf5c',30,12);sfx(500,.4,'square',1000)};
 return{press(p,k){const q=P[p];if(k!=='f'||wait)return;
   if(!basket){if(Math.abs(b.x-q.x-q.face*30)<70&&Math.abs(b.y-(q.y-30))<80){b.vx=q.face*13+q.vx;b.vy=-10;sfx(200,.12,'triangle',90)}return}
   if(b.hold===p){const h=HOOP[p],n=54,dist=Math.abs(h.x-q.x),sx=q.x,sy=q.y-85,err=(Math.random()-.5)*dist/(q.y<G?9000:4500);
    b.hold=-1;b.by=p;b.free=25;b.x=sx;b.y=sy;b.from=dist;b.vx=(h.x-sx)/n*(1+err);b.vy=(h.y-6-sy-.5*n*(n+1)/2)/n;sfx(420,.12,'sine',700)}
   else if(b.hold>=0&&Math.hypot(P[b.hold].x-q.x,P[b.hold].y-q.y)<75){b.x=P[b.hold].x;b.y=P[b.hold].y-60;b.vx=q.face*5;b.vy=-7;b.by=b.hold;b.hold=-1;b.free=20;sfx(150,.15,'square',60)}},
  update(){if(wait){if(--wait===0){const w=mScore.findIndex(v=>v>=GOAL);if(w>=0)endMini(PNAME(w)+' '+T().win);else reset()}}
   for(const q of P){const k=held2[q.i],dx=(k.r?1:0)-(k.l?1:0);q.vx+=(dx*6-q.vx)*.3;if(dx)q.face=dx;q.x=Math.max(30,Math.min(W-30,q.x+q.vx));
    if(k.u&&q.y>=G){q.vy=-14;sfx(330,.1,'sine',520)}q.vy+=.65;q.y=Math.min(G,q.y+q.vy);if(q.y>=G)q.vy=0;if(q.cool)q.cool--}
   if(b.free)b.free--;
   if(b.hold>=0){const q=P[b.hold];b.x=q.x+q.face*30;b.y=q.y-35;return}
   const was=b.y;b.vy+=basket?.5:.45;b.x+=b.vx;b.y+=b.vy;
   if(b.y>G-20){b.y=G-20;b.vy=Math.abs(b.vy)>3?-b.vy*.7:0;b.vx*=.98}
   if(b.x<20||b.x>W-20){b.x=Math.max(20,Math.min(W-20,b.x));b.vx*=-.8}if(b.y<20){b.y=20;b.vy=Math.abs(b.vy)*.5}
   for(const q of P){const dx=b.x-q.x,dy=b.y-(q.y-32),d=Math.hypot(dx,dy);if(d>=48)continue;
    if(basket){if(!(b.free&&b.by===q.i)&&!wait&&b.free<15){b.hold=q.i;return}}
    else{const nx=dx/(d||1),ny=dy/(d||1);b.x=q.x+nx*48;b.y=q.y-32+ny*48;b.vx=nx*6+q.vx*.9;b.vy=ny*6+Math.min(0,q.vy)*.6-1}}
   if(basket){for(const[i,h]of HOOP.entries()){
      if(!wait&&was<h.y&&b.y>=h.y&&Math.abs(b.x-h.x)<30){const n=b.from>500?3:2;if(b.by===i||b.by===1-i){score(i,n,'+'+n);b.vx*=.2}}
      for(const rx of[h.x-38,h.x+38]){const dx=b.x-rx,dy=b.y-h.y,d=Math.hypot(dx,dy);if(d<24&&d>0){const nx=dx/d,ny=dy/d,dot=b.vx*nx+b.vy*ny;if(dot<0){b.vx-=1.6*dot*nx;b.vy-=1.6*dot*ny;sfx(900,.05,'square')}b.x=rx+nx*24;b.y=h.y+ny*24}}}}
   else{for(const gx of[70,W-70])if(Math.hypot(b.x-gx,b.y-(G-190))<26){b.vy=-Math.abs(b.vy)*.8-2;b.vx=gx<W/2?5:-5}
    if((b.x<70||b.x>W-70)&&b.y<G-190&&b.y+22>G-196&&b.vy>0){b.y=G-218;b.vy*=-.7;b.vx=b.x<W/2?4:-4}
    if(!wait&&b.y>G-190){if(b.x<48)score(1,1,MN().goal);else if(b.x>W-48)score(0,1,MN().goal)}}},
  draw(){backdrop(basket?'#33507a':'#7fd0f0',basket?'#a9c8e8':'#d9f3c4');
   x.fillStyle=basket?'#c98d4f':'#4f9e3f';x.fillRect(-300,G,W+600,300);x.fillStyle='#fff8';x.fillRect(W/2-3,G,6,100);x.fillRect(-300,G,W+600,5);
   if(basket)for(const h of HOOP){const s=h.x<W/2?-1:1;rr(x,h.x+s*52-6,h.y-90,12,130,4,'#eceff1');rr(x,h.x+s*52-4,h.y+40,8,G-h.y-40,2,'#78909c');x.strokeStyle='#ffffffaa';x.lineWidth=2;for(let i=-32;i<=32;i+=16){x.beginPath();x.moveTo(h.x+i,h.y);x.lineTo(h.x+i*.6,h.y+44);x.stroke()}rr(x,h.x-40,h.y-4,80,8,4,'#ff7043')}
   else for(const[gx,s]of[[0,1],[W-70,-1]]){x.strokeStyle='#ffffff88';x.lineWidth=2;for(let i=0;i<=70;i+=14){x.beginPath();x.moveTo(gx+i,G-190);x.lineTo(gx+i,G);x.stroke()}for(let j=G-190;j<G;j+=19){x.beginPath();x.moveTo(gx,j);x.lineTo(gx+70,j);x.stroke()}rr(x,gx,G-196,70,10,4,'#fff')}
   for(const q of P){x.save();x.translate(q.x,q.y);x.scale(1.25,1.25);beaver(x,cfg.skin[q.i],q.face,{mask:cfg.mask[q.i],run:Math.abs(q.vx)>1});x.restore();label(q.i+1+'P',q.x,q.y-92,18,PC[q.i])}
   oval(x,b.x,b.y,22,22,'#2b1a10');oval(x,b.x,b.y,20,20,basket?'#ef7d22':'#fff');x.strokeStyle='#2b1a10';x.lineWidth=2;x.beginPath();
   if(basket){x.moveTo(b.x-20,b.y);x.lineTo(b.x+20,b.y);x.moveTo(b.x,b.y-20);x.lineTo(b.x,b.y+20)}x.stroke();if(!basket){oval(x,b.x,b.y,7,7,'#222');for(let i=0;i<5;i++)oval(x,b.x+Math.cos(i*1.26+b.x/30)*15,b.y+Math.sin(i*1.26+b.x/30)*15,3.5,3.5,'#222')}
   scoreText(' : ');if(wait)label(msg,W/2,170,60,'#ffcf5c')}}}
