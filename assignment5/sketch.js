/* Musical Highlight Atlas — p5.js
   Data: user-collected YouTube displayed views, 2026-11-05.
   X = ordinal position within the collected number list, NOT elapsed runtime.
   Y = views / maximum views in that musical * 100.
*/
let dataset, musicals = [], selected = -1, hovered = -1;
let plot = {}, reveal = 0;
const logicalW = 1000, logicalH = 490;
let detailBox;

function preload() {
  dataset = loadJSON('musicals.json');
}
function setup() {
  const cnv = createCanvas(logicalW, logicalH);
  cnv.parent('canvas-holder');
  pixelDensity(Math.min(displayDensity(), 2));
  textFont('DM Sans');
  plot = {left:66,right:logicalW-27,top:62,bottom:logicalH-61};
  musicals = dataset.musicals.map(m => ({...m,visible:true,maxViews:Math.max(...m.numbers.map(n=>n.views))}));
  const legend = document.getElementById('legend');
  musicals.forEach((m,i)=>{
    const btn = document.createElement('button');
    btn.type='button'; btn.setAttribute('aria-pressed','true');
    const dot = document.createElement('span');dot.className='dot';dot.style.background=m.color;
    btn.append(dot,document.createTextNode(m.name));
    btn.addEventListener('click',()=>{
      m.visible=!m.visible;btn.classList.toggle('off',!m.visible);
      btn.setAttribute('aria-pressed',String(m.visible));
      if(!m.visible&&selected===i)closeDetail();
    });
    legend.appendChild(btn);
  });
  detailBox = document.getElementById('detail');
  document.getElementById('close-detail').addEventListener('click',closeDetail);
}
function xPos(m,index){return map(index,0,m.numbers.length-1,plot.left,plot.right)}
function yPos(m,views){return map(views/m.maxViews,0,1,plot.bottom,plot.top)}
function peakIndex(m){return m.numbers.findIndex(n=>n.views===m.maxViews)}
function draw(){
  clear();
  reveal=Math.min(1,reveal+0.016);
  drawBackdrop();drawAxes();
  const visible = musicals.map((m,i)=>({m,i})).filter(({m})=>m.visible);
  visible.forEach(({m,i})=>drawArea(m,i));
  visible.forEach(({m,i})=>drawLine(m,i));
  hovered=peakUnderMouse();
  if(selected>=0&&musicals[selected].visible)drawSpotlight(musicals[selected],selected,true);
  else if(hovered>=0)drawSpotlight(musicals[hovered],hovered,false);
  visible.forEach(({m,i})=>drawPeak(m,i));
}
function drawBackdrop(){
  noStroke();
  for(let i=0;i<8;i++){
    fill(255,255,255,2);
    rect(plot.left,plot.top+i*46,plot.right-plot.left,1);
  }
}
function drawAxes(){
  textSize(12);textAlign(RIGHT,CENTER);
  for(let pct=0;pct<=100;pct+=20){
    const yy=map(pct,0,100,plot.bottom,plot.top);
    stroke(204,171,178,34);strokeWeight(1);drawingContext.setLineDash([4,6]);
    line(plot.left,yy,plot.right,yy);drawingContext.setLineDash([]);
    noStroke();fill(190,167,174);text(pct,plot.left-15,yy);
  }
  textAlign(CENTER,TOP);
  for(let pct=0;pct<=100;pct+=25){
    const xx=map(pct,0,100,plot.left,plot.right);
    fill(190,167,174);text(`${pct}%`,xx,plot.bottom+15);
  }
  textAlign(LEFT,TOP);fill(222,177,176);textSize(12);
  text('RELATIVE YOUTUBE VIEWS  (%)',plot.left,17);
}
function drawArea(m,i){
  const colorValue=color(m.color);
  const count=m.numbers.length;
  const currentMax=(count-1)*easeOutCubic(reveal);
  noStroke();fill(red(colorValue),green(colorValue),blue(colorValue),selected===i?74:selected>=0?19:45);
  beginShape();vertex(plot.left,plot.bottom);
  for(let k=0;k<count-1;k++){
    if(k>currentMax)break;
    vertex(xPos(m,k),yPos(m,m.numbers[k].views));
  }
  const a=Math.floor(currentMax),b=Math.min(a+1,count-1),f=currentMax-a;
  const x=lerp(xPos(m,a),xPos(m,b),f),y=lerp(yPos(m,m.numbers[a].views),yPos(m,m.numbers[b].views),f);
  vertex(x,y);vertex(x,plot.bottom);endShape(CLOSE);
}
function drawLine(m,i){
  const c=color(m.color),n=m.numbers.length;
  stroke(red(c),green(c),blue(c),selected>=0&&selected!==i?90:240);
  strokeWeight(selected===i?3.8:2.4);noFill();strokeJoin(ROUND);
  const currentMax=(n-1)*easeOutCubic(reveal);
  beginShape();
  for(let k=0;k<n-1;k++){
    if(k>currentMax)break;
    vertex(xPos(m,k),yPos(m,m.numbers[k].views));
  }
  const a=Math.floor(currentMax),b=Math.min(a+1,n-1),f=currentMax-a;
  vertex(lerp(xPos(m,a),xPos(m,b),f),lerp(yPos(m,m.numbers[a].views),yPos(m,m.numbers[b].views),f));
  endShape();
}
function drawPeak(m,i){
  const idx=peakIndex(m);
  if(idx/(m.numbers.length-1)>easeOutCubic(reveal))return;
  const xx=xPos(m,idx),yy=yPos(m,m.maxViews),c=color(m.color);
  const isHot=(selected===i)||(selected<0&&hovered===i);
  noStroke();fill(red(c),green(c),blue(c),isHot?65:24);circle(xx,yy,isHot?38:25);
  stroke(247,233,232,isHot?240:175);strokeWeight(1.5);fill(c);circle(xx,yy,isHot?13:11);
}
function drawSpotlight(m,i,locked){
  const idx=peakIndex(m),xx=xPos(m,idx),yy=yPos(m,m.maxViews),c=color(m.color);
  const ctx=drawingContext;
  ctx.save();
  const r=locked?125:86;
  const gradient=ctx.createRadialGradient(xx,yy,4,xx,yy,r);
  gradient.addColorStop(0,`rgba(${red(c)},${green(c)},${blue(c)},${locked?.34:.25})`);
  gradient.addColorStop(.35,`rgba(${red(c)},${green(c)},${blue(c)},.10)`);
  gradient.addColorStop(1,`rgba(${red(c)},${green(c)},${blue(c)},0)`);
  ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(xx,yy,r,0,Math.PI*2);ctx.fill();ctx.restore();
  stroke(red(c),green(c),blue(c),locked?130:75);strokeWeight(1);
  drawingContext.setLineDash([3,6]);line(xx,yy,xx,plot.bottom);drawingContext.setLineDash([]);
  noStroke();fill(246,232,231);textSize(12);textAlign(CENTER,BOTTOM);
  text(m.name,constrain(xx,80,logicalW-80),yy-21);
}
function peakUnderMouse(){
  if(reveal<.98)return -1;
  // Prefer the currently selected point when peaks overlap.
  const order=musicals.map((_,i)=>i);
  if(selected>=0){order.splice(selected,1);order.unshift(selected)}
  for(const i of order){
    const m=musicals[i];if(!m.visible)continue;
    const idx=peakIndex(m);
    if(dist(mouseX,mouseY,xPos(m,idx),yPos(m,m.maxViews))<19)return i;
  }
  return -1;
}
function mouseMoved(){cursor(peakUnderMouse()>=0?HAND:ARROW)}
function mousePressed(){
  if(mouseX<0||mouseX>width||mouseY<0||mouseY>height)return;
  const i=peakUnderMouse();
  if(i>=0){selected=i;showDetail(i)}else closeDetail();
}
function showDetail(i){
  const m=musicals[i],idx=peakIndex(m),num=m.numbers[idx];
  document.getElementById('detail-title').textContent=num.title;
  document.getElementById('detail-label').textContent=`HIGHLIGHT · ${m.name}`;
  document.getElementById('detail-meta').textContent=`${idx+1}번째 / ${m.numbers.length}곡 · 조회수 약 ${formatKoreanViews(num.views)}회 · 넘버 순서상 ${(idx/(m.numbers.length-1)*100).toFixed(1)}% 지점`;
  document.getElementById('detail-link').href=m.peakUrl;
  detailBox.style.borderColor=m.color;detailBox.hidden=false;
}
function closeDetail(){selected=-1;if(detailBox)detailBox.hidden=true}
function easeOutCubic(t){return 1-Math.pow(1-t,3)}

function formatKoreanViews(views){
  if(views>=10000){
    const man=views/10000;
    return `${Number(man.toFixed(1)).toLocaleString('ko-KR')}만`;
  }
  return Math.round(views).toLocaleString('ko-KR');
}
