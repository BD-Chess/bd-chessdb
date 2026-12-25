/* Flip4M v2.7.0 — BD × AI Lab, 2026-12-25.
 * Rules/physics derived from public/F4M/F4M.html, Git blob
 * fc8993a238c7ceed634329b8f2c31f2cb9fd89da (main 7ba0010f23d448311834cdc30a4e772e0da057ff).
 * Production UI is the rules oracle: action -> settle -> win/full -> decay -> next player.
 * Magnet expiry releases a piece at the NEXT settlement, as in the original UI.
 * The legacy top-left scan precedence for simultaneous lines is deliberately retained.
 * 0-Float deterministic core + rotation threat audit + compact game share codec.
 * DCC / rDCC v4b is a bounded, experimental near-equal-score policy, not a consciousness claim.
 */
(function(root){
'use strict';
const VERSION='2.7.0', RULES='f4m-production-ui-2026-09', N=8, LIFE=6, MATE=1000000;
const SIDES=['top','right','bottom','left'], CW=[3,0,1,2], CCW=[1,2,3,0];
const MAG_CODES=['T','E','B','W'];
// Exact integer center weights: 7 - |3.5 - r| - |3.5 - c| == (14 - |7 - 2r| - |7 - 2c|) >> 1 (0-Float).
const CENTER_W=new Int8Array(64);
for(let r=0;r<N;r++)for(let c=0;c<N;c++){
 const dr=7-2*r, dc=7-2*c;
 CENTER_W[r*N+c]=(14-(dr<0?-dr:dr)-(dc<0?-dc:dc))>>1;
}
const copyGrid=g=>g.map(r=>r.slice());
const copyMag=m=>Object.fromEntries(SIDES.map(k=>[k,m[k].map(v=>v?{p:v.p,life:v.life}:null)]));
const copy=s=>({...s,grid:copyGrid(s.grid),mag:copyMag(s.mag),tokens:{1:{...s.tokens[1]},2:{...s.tokens[2]}}});
function create(tools=2){
 if(![0,2,3].includes(tools))throw Error('Unsupported tool preset');
 return {grid:Array.from({length:N},()=>Array(N).fill(0)),mag:Object.fromEntries(SIDES.map(k=>[k,Array(N).fill(null)])),gravityDir:0,curPlayer:1,tokens:{1:{flip:tools,mag:tools},2:{flip:tools,mag:tools}},ply:0,result:0};
}
function isPinned(r,c,m){return !!((r===0&&m.top[c])||(r===7&&m.bottom[c])||(c===0&&m.left[r])||(c===7&&m.right[r]));}
// The order top, bottom, left, right is the original rule, including opposing/crossing fields.
function physicsStep(g,dir,m){
 const a=copyGrid(g);let changed=false;
 for(let c=0;c<N;c++)if(m.top[c]&&!a[0][c])for(let r=1;r<N;r++)if(a[r][c]){a[0][c]=a[r][c];a[r][c]=0;changed=true;break;}
 for(let c=0;c<N;c++)if(m.bottom[c]&&!a[7][c])for(let r=6;r>=0;r--)if(a[r][c]){a[7][c]=a[r][c];a[r][c]=0;changed=true;break;}
 for(let r=0;r<N;r++)if(m.left[r]&&!a[r][0])for(let c=1;c<N;c++)if(a[r][c]){a[r][0]=a[r][c];a[r][c]=0;changed=true;break;}
 for(let r=0;r<N;r++)if(m.right[r]&&!a[r][7])for(let c=6;c>=0;c--)if(a[r][c]){a[r][7]=a[r][c];a[r][c]=0;changed=true;break;}
 if(dir===0){for(let c=0;c<N;c++)for(let r=6;r>=0;r--)if(a[r][c]&&!a[r+1][c]&&!isPinned(r,c,m)){a[r+1][c]=a[r][c];a[r][c]=0;changed=true;}}
 else if(dir===1){for(let r=0;r<N;r++)for(let c=1;c<N;c++)if(a[r][c]&&!a[r][c-1]&&!isPinned(r,c,m)){a[r][c-1]=a[r][c];a[r][c]=0;changed=true;}}
 else if(dir===2){for(let c=0;c<N;c++)for(let r=1;r<N;r++)if(a[r][c]&&!a[r-1][c]&&!isPinned(r,c,m)){a[r-1][c]=a[r][c];a[r][c]=0;changed=true;}}
 else{for(let r=0;r<N;r++)for(let c=6;c>=0;c--)if(a[r][c]&&!a[r][c+1]&&!isPinned(r,c,m)){a[r][c+1]=a[r][c];a[r][c]=0;changed=true;}}
 return {nextG:a,changed};
}
function settle(g,dir,m){
 // Exact fast path; differentially tested against the original 60-step implementation.
 if(!SIDES.some(k=>m[k].some(Boolean))){
  const a=Array.from({length:N},()=>Array(N).fill(0));
  for(let i=0;i<N;i++){
   const vals=[];for(let j=0;j<N;j++){const v=dir%2?g[i][j]:g[j][i];if(v)vals.push(v);}
   const start=(dir===0||dir===3)?N-vals.length:0;
   for(let j=0;j<vals.length;j++){if(dir%2)a[i][start+j]=vals[j];else a[start+j][i]=vals[j];}
  }return a;
 }
 let a=copyGrid(g);
 for(let n=0;n<60;n++){const x=physicsStep(a,dir,m);if(!x.changed)break;a=x.nextG;}
 return a;
}
function dropTarget(g,dir,i){
 if(!Number.isInteger(i)||i<0||i>=N)return null;
 for(let j=0;j<N;j++){
  const r=dir===0?j:dir===2?7-j:i, c=dir===1?7-j:dir===3?j:i;
  // Deliberately retains legacy first-empty-slot entry, even behind a pinned edge token.
  if(!g[r][c])return {r,c};
 }return null;
}
function winningLines(g){
 const lines=[];
 for(let r=0;r<N;r++)for(let c=0;c<N;c++){
  const p=g[r][c];if(!p)continue;
  for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){
   const rr=r+3*dr,cc=c+3*dc;if(rr<0||rr>=N||cc<0||cc>=N)continue;
   const cells=Array.from({length:4},(_,i)=>[r+i*dr,c+i*dc]);
   if(cells.every(([a,b])=>g[a][b]===p))lines.push({p,cells});
  }
 }return lines;
}
function winner(g){
 // Keep this hot path allocation-free, with the SAME scan order as legacy checkWin.
 for(let r=0;r<N;r++)for(let c=0;c<N;c++){
  const p=g[r][c];if(!p)continue;
  if(c<=4&&g[r][c+1]===p&&g[r][c+2]===p&&g[r][c+3]===p)return p;
  if(r<=4&&g[r+1][c]===p&&g[r+2][c]===p&&g[r+3][c]===p)return p;
  if(r<=4&&c<=4&&g[r+1][c+1]===p&&g[r+2][c+2]===p&&g[r+3][c+3]===p)return p;
  if(r<=4&&c>=3&&g[r+1][c-1]===p&&g[r+2][c-2]===p&&g[r+3][c-3]===p)return p;
 }return 0;
}
function result(g){return winner(g)||(!g.some(r=>r.includes(0))?3:0);}
function moveId(a){return a.type==='drop'?'d'+a.col:a.type==='flip'?'f'+a.delta:'m'+a.side+'_'+a.idx;}
function legal(s){
 if(s.result)return [];
 const a=[];
 // Original center-first ordering, with stable identifiers for deterministic ties.
 for(const col of [3,4,2,5,1,6,0,7])if(dropTarget(s.grid,s.gravityDir,col))a.push({type:'drop',col});
 if(s.tokens[s.curPlayer].flip>0)a.push({type:'flip',delta:1},{type:'flip',delta:-1});
 if(s.tokens[s.curPlayer].mag>0)for(let side=0;side<4;side++)for(let idx=0;idx<N;idx++){
  // The live UI permits replacement/refresh of an owned magnet too. Never silently prune it.
  a.push({type:'magnet',side,idx});
 }
 return a;
}
function validMove(s,a){
 if(!a||s.result)return false;
 if(a.type==='drop')return !!dropTarget(s.grid,s.gravityDir,a.col);
 if(a.type==='flip')return (a.delta===1||a.delta===-1)&&s.tokens[s.curPlayer].flip>0;
 return a.type==='magnet'&&Number.isInteger(a.side)&&a.side>=0&&a.side<4&&Number.isInteger(a.idx)&&a.idx>=0&&a.idx<N&&s.tokens[s.curPlayer].mag>0;
}
function action(s,a,trace=false){
 if(!validMove(s,a))throw Error('Illegal move: '+JSON.stringify(a));
 const n=copy(s),p=s.curPlayer, paths=[];
 let ids;
 if(trace){ids=Array.from({length:N},()=>Array(N).fill(0));for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(s.grid[r][c]){ids[r][c]=paths.length+1;paths.push({p:s.grid[r][c],r,c});}}
 if(a.type==='drop'){
  const t=dropTarget(n.grid,n.gravityDir,a.col);n.grid[t.r][t.c]=p;
  if(trace){ids[t.r][t.c]=paths.length+1;paths.push({p,r:n.gravityDir===0?-1:n.gravityDir===2?8:t.r,c:n.gravityDir===1?8:n.gravityDir===3?-1:t.c});}
 }else if(a.type==='flip'){
  n.tokens[p].flip--;n.gravityDir=(a.delta===1?CCW:CW)[n.gravityDir];
 }else{
  n.tokens[p].mag--;const op=(a.side+2)%4,om=n.mag[SIDES[op]][a.idx];
  if(om&&om.p===3-p)n.mag[SIDES[op]][a.idx]=null;
  else n.mag[SIDES[a.side]][a.idx]={p,life:LIFE};
 }
 n.grid=settle(n.grid,n.gravityDir,n.mag);
 if(trace){ids=settle(ids,n.gravityDir,n.mag);for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(ids[r][c]){paths[ids[r][c]-1].toR=r;paths[ids[r][c]-1].toC=c;}}
 n.ply=(s.ply||0)+1;n.result=result(n.grid);
 // In production endTurn checks victory before decrementing life. Mirror this exactly.
 if(!n.result){for(const k of SIDES)for(let i=0;i<N;i++){const m=n.mag[k][i];if(m&&--m.life<=0)n.mag[k][i]=null;}n.curPlayer=3-p;}
 return trace?{state:n,paths}:n;
}
function key(s){
 return s.grid.map(r=>r.join('')).join('')+'|'+s.gravityDir+'|'+s.curPlayer+'|'+
 [s.tokens[1].flip,s.tokens[1].mag,s.tokens[2].flip,s.tokens[2].mag].join(',')+'|'+
 SIDES.map(k=>s.mag[k].map(m=>m?m.p+':'+m.life:'0').join(',')).join(';');
}
const LINES=[];
for(let r=0;r<N;r++)for(let c=0;c<N;c++)for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]])if(r+3*dr<N&&c+3*dc>=0&&c+3*dc<N)LINES.push(Array.from({length:4},(_,i)=>[r+i*dr,c+i*dc]));
function countThreats(g,p){
 let count=0;
 for(let i=0;i<LINES.length;i++){
  const line=LINES[i];let own=0,emp=0;
  for(let k=0;k<4;k++){const v=g[line[k][0]][line[k][1]];if(v===p)own++;else if(v===0)emp++;else{own=-1;break;}}
  if(own===3&&emp===1)count++;
 }
 return count;
}
function gridDiffCount(a,b){
 let diff=0;
 for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(a[r][c]!==b[r][c])diff++;
 return diff;
}
function rotationAudit(s){
 const p=s.curPlayer, q=3-p;
 const dropWins={1:[],2:[]};
 for(const col of [3,4,2,5,1,6,0,7]){
  const t=dropTarget(s.grid,s.gravityDir,col);
  if(!t)continue;
  for(const side of [1,2]){
   const g=copyGrid(s.grid);g[t.r][t.c]=side;
   if(winner(settle(g,s.gravityDir,s.mag))===side)dropWins[side].push(col);
  }
 }
 const ccwDir=CCW[s.gravityDir], cwDir=CW[s.gravityDir];
 const gCCW=settle(s.grid,ccwDir,s.mag), gCW=settle(s.grid,cwDir,s.mag);
 const winCCW=winner(gCCW), winCW=winner(gCW);
 const curT1=countThreats(s.grid,1), curT2=countThreats(s.grid,2);
 const rotT1=Math.max(countThreats(gCCW,1),countThreats(gCW,1));
 const rotT2=Math.max(countThreats(gCCW,2),countThreats(gCW,2));
 const pieces=s.grid.flat().filter(Boolean).length;
 const volCCW=pieces?gridDiffCount(s.grid,gCCW)/(2*pieces):0;
 const volCW=pieces?gridDiffCount(s.grid,gCW)/(2*pieces):0;
 return {
  curPlayer:p,oppPlayer:q,
  dropWins,
  flipWinCCW:winCCW,flipWinCW:winCW,
  canFlipWin:{1:s.tokens[1].flip>0&&(winCCW===1||winCW===1),2:s.tokens[2].flip>0&&(winCCW===2||winCW===2)},
  threatsNow:{1:curT1,2:curT2},
  threatsAfterFlip:{1:rotT1,2:rotT2},
  volatilityCCW:Math.min(1,volCCW),volatilityCW:Math.min(1,volCW),
  volatilityMax:Math.min(1,Math.max(volCCW,volCW)),
  pieces
 };
}
function evaluate(s,p=s.curPlayer){
 let value=0;const q=3-p,g=s.grid;
 for(let i=0;i<LINES.length;i++){
  const line=LINES[i];let a=0,b=0;
  for(let k=0;k<4;k++){const v=g[line[k][0]][line[k][1]];if(v===p)a++;else if(v===q)b++;}
  if(!b){if(a===1)value+=2;else if(a===2)value+=20;else if(a===3)value+=180;else if(a===4)value+=20000;}
  else if(!a){if(b===1)value-=2;else if(b===2)value-=20;else if(b===3)value-=180;else if(b===4)value-=20000;}
 }
 for(let r=0;r<N;r++){
  const row=g[r], base=r*N;
  for(let c=0;c<N;c++){
   const v=row[c];
   if(v===p)value+=CENTER_W[base+c];else if(v===q)value-=CENTER_W[base+c];
  }
 }
 value+=22*(s.tokens[p].flip-s.tokens[q].flip)+30*(s.tokens[p].mag-s.tokens[q].mag);
 return value;
}
function validate(raw){
 if(!raw||typeof raw!=='object')throw Error('Missing position');
 const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
 if(!Array.isArray(raw.grid)||raw.grid.length!==N||raw.grid.some(r=>!Array.isArray(r)||r.length!==N||r.some(v=>!int(v,0,2))))throw Error('Invalid 8×8 board');
 if(!int(raw.gravityDir,0,3)||!int(raw.curPlayer,1,2))throw Error('Invalid gravity or player');
 for(const k of SIDES)if(!raw.mag||!Array.isArray(raw.mag[k])||raw.mag[k].length!==N||raw.mag[k].some(m=>m!==null&&(!m||!int(m.p,1,2)||!int(m.life,1,LIFE))))throw Error('Invalid magnets');
 for(const p of [1,2])if(!raw.tokens||!raw.tokens[p]||!int(raw.tokens[p].flip,0,64)||!int(raw.tokens[p].mag,0,64))throw Error('Invalid resources');
 return {grid:copyGrid(raw.grid),mag:copyMag(raw.mag),gravityDir:raw.gravityDir,curPlayer:raw.curPlayer,tokens:{1:{flip:raw.tokens[1].flip,mag:raw.tokens[1].mag},2:{flip:raw.tokens[2].flip,mag:raw.tokens[2].mag}},ply:int(raw.ply,0,1024)?raw.ply:0,result:result(raw.grid)};
}
function encodeMoveToken(a){
 if(!a||typeof a!=='object')throw Error('Invalid move');
 if(a.type==='drop')return String(a.col+1);
 if(a.type==='flip')return a.delta===1?'L':'R';
 if(a.type==='magnet')return MAG_CODES[a.side]+String(a.idx+1);
 throw Error('Unknown move type: '+a.type);
}
function encodeCompact(game={},moves=[]){
 const tools=[0,2,3].includes(Number(game.tools))?Number(game.tools):2;
 const modeChar=game.mode==='pvp'?'p':game.mode==='demo'?'d':'c';
 const engChar=game.engine==='classical'?'k':'r';
 const humanChar=game.human===2?'2':'1';
 const body=(moves||[]).filter(Boolean).map(encodeMoveToken).join('');
 return 'F4M1.'+tools+modeChar+engChar+humanChar+'.'+body;
}
function decodeCompact(input){
 if(typeof input!=='string'||!input.trim())throw Error('Empty game code');
 let text=input.trim();
 const urlMatch=text.match(/[?#&]g=([A-Za-z0-9._-]+)/);
 if(urlMatch)text=urlMatch[1];
 const m=text.match(/^F4M1\.([023])([cpd])([rk])([12])\.([1-8LRTEBW]*)$/i);
 if(!m)throw Error('Invalid Flip4M compact code');
 const tools=Number(m[1]);
 const mode=m[2].toLowerCase()==='p'?'pvp':m[2].toLowerCase()==='d'?'demo':'cpu';
 const engine=m[3].toLowerCase()==='k'?'classical':'dcc';
 const human=m[4]==='2'?2:1;
 const seq=m[5].toUpperCase();
 const parsed=[];
 for(let i=0;i<seq.length;i++){
  const ch=seq[i];
  if(ch>='1'&&ch<='8'){parsed.push({type:'drop',col:Number(ch)-1});}
  else if(ch==='L'){parsed.push({type:'flip',delta:1});}
  else if(ch==='R'){parsed.push({type:'flip',delta:-1});}
  else{
   const side=MAG_CODES.indexOf(ch);
   if(side<0||i+1>=seq.length||seq[i+1]<'1'||seq[i+1]>'8')throw Error('Invalid move token at '+i);
   parsed.push({type:'magnet',side,idx:Number(seq[++i])-1});
  }
 }
 let cur=create(tools);
 const states=[cur], moves=[];
 for(let i=0;i<parsed.length;i++){
  const mv=parsed[i];
  if(!validMove(cur,mv))throw Error('Illegal move #'+(i+1)+' in code');
  cur=action(cur,mv);
  states.push(cur);
  moves.push(mv);
 }
 return {
  game:{mode,human,tools,engine,...(mode==='demo'?{policies:{1:'classical',2:'dcc'}}:{})},
  states,moves,cursor:states.length-1
 };
}
const api={VERSION,RULES,N,LIFE,SIDES,CW,CCW,MATE,CENTER_W,create,copy,copyGrid,copyMag,isPinned,physicsStep,settle,dropTarget,winningLines,winner,result,moveId,legal,validMove,action,key,countThreats,rotationAudit,evaluate,validate,encodeMoveToken,encodeCompact,decodeCompact};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.F4M=api;
})(globalThis);
