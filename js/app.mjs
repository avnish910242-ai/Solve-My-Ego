import { Chess } from '../vendor/chess.mjs';
(()=>{'use strict';const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],g=new Chess(),KEY='grandmaster-chess-v1',paths={k:'<path d="M50 8v16M42 16h16M29 27q21-12 42 0l-5 9H34zM35 37h30l7 22q-22 12-44 0zM27 63h46l7 12H20zM17 78h66v9H17z"/>',q:'<circle cx="21" cy="22" r="5"/><circle cx="39" cy="13" r="5"/><circle cx="61" cy="13" r="5"/><circle cx="79" cy="22" r="5"/><path d="m21 27 7 31h44l7-31-18 12-9-21-9 21zM31 62h38l8 12H23zM18 78h64v9H18z"/>',r:'<path d="M25 16h12v12H25zM44 16h12v12H44zM63 16h12v12H63zM25 29h50l-5 10H30zM32 40h36l5 20H27zM29 63h42l8 11H21zM17 78h66v9H17z"/>',b:'<path d="M50 13c-18 12-17 22 0 31 17-9 18-19 0-31zM44 23l12 13M35 44q15-9 30 0l8 17q-23 12-46 0zM29 64h42l8 10H21zM17 78h66v9H17z"/>',n:'<path d="M31 61 21 43l7-15 18-15q8 7 17 2l7 11-8 10q13 12 11 26zM35 32l12 7 12-2M30 64h42l8 10H21zM17 78h66v9H17z"/><circle cx="53" cy="25" r="2.5"/>',p:'<circle cx="50" cy="27" r="13"/><path d="M39 42q11-7 22 0l7 19q-18 10-36 0zM31 64h38l8 10H23zM17 78h66v9H17z"/>'};let selected=null,legal=[],flip=false,last=null,redo=[],mode='human',color='w',engine=null,ready=false,busy=false,arena=false,paused=false,take=false,token=0,settings={level:'Elite',longer:false,theme:'classic',hints:true};try{let s=JSON.parse(localStorage.getItem(KEY)||'{}');settings={...settings,...s.settings};if(s.history?.length){s.history.forEach(m=>{try{g.move(m)}catch(e){}})}else if(s.fen){try{g.load(s.fen)}catch(e){}}}catch(e){}
function piece(c,t){let goldSide=mode==='arena'||(mode==='human'&&c!==color)||(mode==='two'&&c==='b'),fill=goldSide?'#ffd43b':'#247ae8',stroke=goldSide?'#8a5a00':'#0c427a';return '<svg class="piece" viewBox="0 0 100 100"><g fill="'+fill+'" stroke="'+stroke+'" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">'+paths[t]+'</g></svg>'}
let resultShown=false,reviewActive=false,reviewMoves=[],reviewFens=[],reviewIndex=0,gameResult=null;
const pieceNames={k:'King',q:'Queen',r:'Rook',b:'Bishop',n:'Knight',p:'Pawn'};
function save(){try{localStorage.setItem(KEY,JSON.stringify({fen:g.fen(),history:g.history(),settings,mode}))}catch(e){}}
function board(){
  let fs=flip?'hgfedcba':'abcdefgh',rs=flip?'12345678':'87654321',el=$('#board');
  el.innerHTML='';
  $('#ranks').innerHTML=[...rs].map(x=>'<span>'+x+'</span>').join('');
  $('#files').innerHTML=[...fs].map(x=>'<span>'+x+'</span>').join('');
  for(let r=0;r<8;r++)for(let f=0;f<8;f++){
    let sq=fs[f]+rs[r],p=g.get(sq),d=document.createElement('div');
    d.className='sq '+((r+f)%2?'dark':'light');
    d.dataset.sq=sq;
    if(last&&(last.from===sq||last.to===sq))d.classList.add('last');
    if(sq===selected)d.classList.add('sel');
    if(g.isCheck()&&p?.type==='k'&&p.color===g.turn())d.classList.add('check');
    if(p)d.innerHTML=piece(p.color,p.type);
    let m=selected&&legal.find(x=>x.to===sq);
    if(m&&settings.hints){let i=document.createElement('i');i.className=m.captured?'ring':'dot';d.append(i)}
    d.onclick=()=>click(sq);
    d.ondragover=e=>e.preventDefault();
    d.ondrop=e=>{e.preventDefault();if(selected)move(selected,sq)};
    if(p){d.draggable=true;d.ondragstart=()=>{selected=sq;legal=g.moves({square:sq,verbose:true});setTimeout(board,0)}}
    el.append(d);
  }
  status();
}
function status(){
  $('#top').textContent=mode==='two'?'I':'Computer';
  $('#top2').textContent=mode==='arena'?'Computer':'You';
  $('#top').classList.add('gold-name');
  $('#top2').classList.toggle('gold-name',mode==='arena');
  $('#top-icon').classList.add('gold-piece');
  $('#bottom-icon').classList.toggle('gold-piece',mode==='arena');
  $('#bottom-icon').classList.toggle('white',mode!=='arena');
  if(resultShown)return;
  if(g.isCheckmate()){
    const loser=g.turn();
    finish({type:'checkmate',winner:loser==='w'?'b':'w',loser});
  }else if(g.isDraw()){
    finish({type:'draw',reason:g.isStalemate()?'stalemate':'draw'});
  }
}
function moveOwner(c){
  if(mode==='human')return c===color?'You':'Computer';
  if(mode==='two')return c==='b'?'I':'You';
  return 'Computer';
}
function resultCopy(result){
  if(result.type==='draw')return {title:'Game Draw 🤝',note:result.reason==='stalemate'?'Stalemate — no legal moves remain.':'The game ended in a draw by chess rules.',outcome:'draw'};
  if(mode==='human'){
    if(result.winner===color)return {title:'Congratulations! 🎉',note:'You defeated the Computer! 🏆',outcome:'won'};
    return {title:'You Lost 😢',note:'Computer ने तुम्हें Checkmate कर दिया!',outcome:'lost'};
  }
  if(mode==='two'){
    const winner=moveOwner(result.winner),loser=moveOwner(result.loser);
    return {title:winner+' Won! 🏆',note:winner+' checkmated '+loser+'.',outcome:'won'};
  }
  return {title:'Computer Won! 🏆',note:'Computer ('+(result.winner==='w'?'White':'Black')+') checkmated the other side.',outcome:'won'};
}
function finish(result){
  if(resultShown)return;
  resultShown=true;
  gameResult=result;
  const copy=resultCopy(result);
  $('#result-card').dataset.outcome=copy.outcome;
  $('#result-icon').textContent=result.type==='draw'?'🤝':copy.outcome==='lost'?'😢':copy.outcome==='won'&&mode==='human'?'🎉':'🏆';
  $('#result-title').textContent=copy.title;
  $('#result-note').textContent=copy.note;
  $('#review-summary').textContent=copy.title+' — '+copy.note;
  $('#review-button').textContent=copy.outcome==='lost'?'🔍 Review Game / देखो कैसे हारे':'🔍 Review Game';
  $('#celebration').classList.toggle('hidden',copy.outcome!=='won');
  $('#result').classList.remove('hidden');
  arena=false;
  busy=false;
  save();
}
function drawReview(){
  const position=new Chess(reviewFens[reviewIndex]),fs=flip?'hgfedcba':'abcdefgh',rs=flip?'12345678':'87654321';
  const ranks=$('#review-ranks'),files=$('#review-files'),board=$('#review-board'),moves=$('#review-moves');
  ranks.innerHTML=[...rs].map(x=>'<span>'+x+'</span>').join('');
  files.innerHTML=[...fs].map(x=>'<span>'+x+'</span>').join('');
  board.innerHTML='';
  const currentMove=reviewIndex?reviewMoves[reviewIndex-1]:null;
  const finalMate=gameResult?.type==='checkmate'&&reviewIndex===reviewMoves.length&&currentMove;
  for(let r=0;r<8;r++)for(let f=0;f<8;f++){
    const sq=fs[f]+rs[r],p=position.get(sq),cell=document.createElement('div');
    cell.className='sq '+((r+f)%2?'dark':'light');
    cell.dataset.sq=sq;
    if(currentMove&&(currentMove.from===sq||currentMove.to===sq))cell.classList.add('last');
    if(finalMate&&(currentMove.from===sq||currentMove.to===sq))cell.classList.add('review-mate');
    if(position.isCheck()&&p?.type==='k'&&p.color===position.turn())cell.classList.add('check');
    if(p){
      cell.innerHTML=piece(p.color,p.type);
      cell.setAttribute('aria-label',sq+', '+pieceNames[p.type]+', '+moveOwner(p.color));
    }else cell.setAttribute('aria-label',sq);
    board.append(cell);
  }
  moves.innerHTML='';
  if(!reviewMoves.length){
    const empty=document.createElement('p');
    empty.className='review-empty';
    empty.textContent='No moves were recorded. The final position is shown on the board.';
    moves.append(empty);
  }else reviewMoves.forEach((move,index)=>{
    const entry=document.createElement('button'),owner=document.createElement('span'),text=document.createElement('span'),pieceLabel=document.createElement('span');
    const ply=index+1,isFinalMate=gameResult?.type==='checkmate'&&ply===reviewMoves.length;
    entry.type='button';
    entry.className='review-entry'+(reviewIndex===ply?' active':'')+(isFinalMate?' checkmate-move':'');
    entry.setAttribute('aria-label',`Move ${ply}: ${moveOwner(move.color)} ${pieceNames[move.piece]} ${move.san}${isFinalMate?', checkmate':''}`);
    const ownerName=moveOwner(move.color);
    owner.className='review-move-meta review-owner-'+(ownerName==='Computer'?'computer':ownerName==='You'?'you':'player1');
    owner.textContent=ownerName;
    text.className='review-move-text';
    text.textContent=(move.color==='w'?Math.ceil(ply/2)+'. ':Math.ceil(ply/2)+'... ')+move.san;
    pieceLabel.className='review-move-meta';
    pieceLabel.textContent=pieceNames[move.piece];
    entry.append(owner,text,pieceLabel);
    entry.onclick=()=>{reviewIndex=ply;drawReview()};
    moves.append(entry);
  });
  $('#review-position').textContent=`Position ${reviewIndex} of ${reviewMoves.length}${finalMate?' · Checkmate':''}`;
  $('#review-prev').disabled=reviewIndex===0;
  $('#review-next').disabled=reviewIndex===reviewMoves.length;
}
function openReview(){
  reviewMoves=g.history({verbose:true});
  const position=reviewMoves.length?new Chess():new Chess(g.fen());
  reviewFens=[position.fen()];
  for(const move of reviewMoves){
    position.move({from:move.from,to:move.to,promotion:move.promotion});
    reviewFens.push(position.fen());
  }
  reviewIndex=reviewMoves.length;
  reviewActive=true;
  $('#result').classList.add('hidden');
  $('#review').classList.remove('hidden');
  drawReview();
}
function exitReview(){
  reviewActive=false;
  $('#review').classList.add('hidden');
  $('#result').classList.remove('hidden');
}
function syncModeControls(){
  $$('[data-mode]').forEach(b=>{b.classList.toggle('active',b.dataset.mode===mode);b.setAttribute('aria-pressed',String(b.dataset.mode===mode))});
  $('#arena-control').classList.toggle('hidden',mode!=='arena');
  $('#start').classList.toggle('hidden',mode!=='arena');
  $('#pause').classList.toggle('hidden',mode!=='arena');
}
function click(sq){if(reviewActive||g.isGameOver()||busy&&(mode==='human'||mode==='arena'))return;let p=g.get(sq);if(selected){if(legal.some(m=>m.to===sq)){move(selected,sq);return}if(p&&p.color===g.turn()){selected=sq;legal=g.moves({square:sq,verbose:true});board();return}selected=null;legal=[];board();return}if(p&&p.color===g.turn()&&(mode==='arena'?take:(mode==='two'||g.turn()===color))){selected=sq;legal=g.moves({square:sq,verbose:true});board()}}
function move(from,to,promo){if(reviewActive)return;let ms=g.moves({square:from,verbose:true}).filter(m=>m.to===to);if(!ms.length)return;if(ms.some(m=>m.promotion)&&!promo){$('#promos').innerHTML=['q','r','b','n'].map(x=>'<button data-p="'+x+'">'+piece(g.turn(),x)+'</button>').join('');$('#promotion').classList.remove('hidden');$$('#promos button').forEach(b=>b.onclick=()=>{$('#promotion').classList.add('hidden');move(from,to,b.dataset.p)});return}try{last=g.move({from,to,promotion:promo||'q'});redo=[];selected=null;legal=[];window.playChessMoveSound?.(last,g.isCheck(),g.isCheckmate());board();save();after()}catch(e){toast('Illegal move')}}
function after(){if(g.isGameOver())return;if(mode==='arena'&&arena&&!paused&&!take){playEngine();return}if((mode==='human'&&g.turn()!==color)||(mode==='arena'&&arena&&!paused&&!take))playEngine()}
const levels={Beginner:[3,200],Easy:[7,350],Medium:[12,800],Hard:[17,1400],Expert:[22,2200],Elite:[28,3500],Maximum:[40,7000]};
function init(){if(engine)return;$('#engine-status').textContent='LOADING LOCAL STOCKFISH';try{engine=new Worker('engine/stockfish-19-single.js');engine.onmessage=e=>handle(String(e.data));engine.onerror=()=>{ready=false;$('#engine-status').textContent='ENGINE LOAD ERROR';$('#why').textContent='Use launch-chess.bat and check engine files.'};engine.postMessage('uci')}catch(e){$('#why').textContent='Open with launch-chess.bat to enable engine.'}}
function handle(s){if(s==='uciok'){ready=true;engine.postMessage('setoption name Threads value 1');engine.postMessage('setoption name Hash value 512');engine.postMessage('isready');return}if(s==='readyok'){if(mode==='arena'&&arena&&!paused)playEngine();else if((mode==='human'&&g.turn()!==color)||(mode==='arena'&&arena&&!paused&&!take))playEngine();return}if(s.startsWith('info ')){info(s);return}if(s.startsWith('bestmove ')){busy=false;let u=s.split(' ')[1];if(u&&u!=='(none)'&&token===engine._token&&!g.isGameOver()&&((mode==='human'&&g.turn()!==color)||(mode==='arena'&&arena&&!paused&&!take))){try{last=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});window.playChessMoveSound?.(last,g.isCheck(),g.isCheckmate());board();save();if(!g.isGameOver())after()}catch(e){toast('Engine move error')}}}}
function info(s){let d=s.match(/\bdepth (\d+)/),sc=s.match(/\bscore (cp|mate) (-?\d+)/),pv=s.match(/\bpv (.+)$/);if(d)$('#depth').textContent=d[1];if(sc){let n=+sc[2],cp=sc[1]==='mate'?(n>0?10000:-10000):n;if(g.turn()==='b')cp=-cp;$('#eval').textContent=sc[1]==='mate'?'M'+Math.abs(n):(cp>0?'+':'')+(cp/100).toFixed(2);let pct=Math.round(100/(1+Math.exp(-.00368208*cp)));$('#chance').textContent=pct+'% estimated';$('#bar').style.width=pct+'%'}if(pv){let us=pv[1].split(' '),first=us.shift(),temp=new Chess(g.fen()),sans=[];for(let u of [first,...us])try{let m=temp.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(m)sans.push(m.san)}catch(e){break}$('#best').textContent=sans[0]||first;$('#pv').textContent=sans.slice(0,8).join(' Â· ');$('#reply').textContent=sans[1]||'â€”';$('#why').textContent=sans.includes('#')?'Principal variation finds a forced mate.':'Selected after calculating the strongest continuation.';$('#threat').textContent=sc&&sc[1]==='mate'&&+sc[2]<0?'Opponent has a forced mate threat':g.isCheck()?'King safety: in check':sans.includes('#')?'Forced mate detected':'No forced mate in current line.'}}
function analyze(){if(!ready||g.isGameOver())return;token++;engine._token=token;let name='Elite',[dep,ms]=levels[name];if(mode==='arena')ms=+$('#time').value*1000;$('#engine-status').textContent='ANALYZING Â· LOCAL ENGINE';engine.postMessage('stop');engine.postMessage('position fen '+g.fen());engine.postMessage('go movetime '+ms+' depth '+dep)}
function playEngine(){if(!ready||busy||g.isGameOver())return;busy=true;analyze()}
function undo(){if(busy){token++;engine.postMessage('stop');busy=false}let a=g.undo();if(!a)return;redo.unshift(a);if(mode==='human'&&g.turn()!==color){let b=g.undo();if(b)redo.unshift(b)}last=g.history({verbose:true}).slice(-1)[0]||null;board();save()}
function redoMove(){let m=redo.shift();if(!m)return;try{last=g.move({from:m.from,to:m.to,promotion:m.promotion||'q'});board();save();after()}catch(e){}}
function openRestartConfirmation(){$('#restart-confirmation').classList.remove('hidden');$('#restart-cancel').focus()}
function closeRestartConfirmation(){$('#restart-confirmation').classList.add('hidden');$('#new').focus()}
function confirmRestart(){$('#restart-confirmation').classList.add('hidden');newGame()}
function newGame(){if(engine){token++;engine.postMessage('stop')}g.reset();redo=[];last=null;selected=null;legal=[];busy=false;arena=false;paused=false;resultShown=false;reviewActive=false;reviewMoves=[];reviewFens=[];reviewIndex=0;gameResult=null;$('#result').classList.add('hidden');$('#review').classList.add('hidden');$('#restart-confirmation').classList.add('hidden');board();save();if(mode==='human'&&color==='b')playEngine()}
function flipBoard(){flip=!flip;board()}
function toast(s){$('#toast').textContent=s;$('#toast').classList.add('show');setTimeout(()=>$('#toast').classList.remove('show'),2000)}
function setMode(m){if(engine){token++;engine.postMessage('stop');busy=false}mode=m;arena=false;paused=false;take=m==='two';syncModeControls();board();save();if(m==='human'&&g.turn()!==color)playEngine()}
$$('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));$('#new').onclick=openRestartConfirmation;$('#restart-cancel').onclick=closeRestartConfirmation;$('#restart-confirm').onclick=confirmRestart;$('#start').onclick=()=>{arena=true;paused=false;init();playEngine()};$('#pause').onclick=()=>{paused=!paused;$('#pause').textContent=paused?'Resume':'Pause';if(paused){token++;engine?.postMessage('stop');busy=false}else playEngine()};$('#again').onclick=newGame;$('#review-button').onclick=openReview;$('#review-exit').onclick=exitReview;$('#review-prev').onclick=()=>{if(reviewIndex>0){reviewIndex--;drawReview()}};$('#review-next').onclick=()=>{if(reviewIndex<reviewMoves.length){reviewIndex++;drawReview()}}
try{let s=JSON.parse(localStorage.getItem(KEY)||'{}');settings={...settings,...s.settings};if(['human','two','arena'].includes(s.mode))mode=s.mode;if(s.history?.length){g.reset();s.history.forEach(m=>{try{g.move(m)}catch(e){}})}else if(s.fen){try{g.load(s.fen)}catch(e){}}}catch(e){}syncModeControls();board();init()
})();