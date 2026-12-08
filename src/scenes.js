/** Scenes are arrays of normalized polylines. */
const path=(...p)=>p;
export const sceneNames=['Город / бег','Лес','Архитектура','Существо','Водоворот'];
function figure(x,y,time){
  const s=Math.sin(time*8)*.047;
  return [
    path([x,y-.13],[x,y-.03]),
    path([x,y-.13],[x-.025,y-.18],[x,y-.205],[x+.026,y-.18],[x,y-.13]),
    path([x,y-.105],[x-.045,y-.045-s],[x-.065,y-.01]),
    path([x,y-.105],[x+.05,y-.06+s],[x+.062,y-.025]),
    path([x,y-.03],[x-.04+s,y+.055],[x-.08+s,y+.1]),
    path([x,y-.03],[x+.045-s,y+.04],[x+.08-s,y+.095])
  ];
}
function city(time){
  const l=figure(.5,.75,time);
  for(const side of [-1,1]) for(let i=0;i<5;i++){
    const x=.5+side*(.10+i*.092),height=.20+(i%3)*.07,y=.55-height;
    l.push(path([x-.046,y],[x+.046,y],[x+.046,.56],[x-.046,.56],[x-.046,y]));
    for(let r=1;r<5;r++) l.push(path([x-.029,y+r*height/5],[x-.008,y+r*height/5]));
  }
  for(let j=-5;j<=5;j++) l.push(path([.5+j*.012,.57],[.5+j*.095,1]));
  return l;
}
function forest(time){
  const l=figure(.5,.79,time);
  for(let i=0;i<12;i++){
    const x=(i+.5)/12,top=.25+((i*7)%4)*.06;
    l.push(path([x,.83],[x,top]));
    for(let j=0;j<4;j++){
      const y=top+j*.09;
      l.push(path([x,y],[x-.045,y+.08]),path([x,y],[x+.045,y+.08]));
    }
  }
  return l;
}
function architecture(t,f){
  const l=[];
  for(let i=0;i<12;i++){
    const x=.04+i*.035+.018*Math.sin(t*2+i*.6)*(1+(f.melody||0)),y=.08+i*.035+.02*Math.cos(t*1.6+i*.4);
    l.push(path([x,y],[x,1-y],[1-x,1-y],[1-x,y],[x,y]));
    l.push(path([x,y],[.5,.5],[1-x,y]));
  }
  return l;
}
function creature(time){
  const l=[];
  for(let j=0;j<32;j++){
    const a=j/32*Math.PI*2,r=.23+.025*Math.sin(j*3+time*.7);
    l.push(path([.5+Math.cos(a)*r,.48+Math.sin(a)*r],[.5+Math.cos(a+.13)*(r+.07),.48+Math.sin(a+.13)*(r+.07)]));
  }
  l.push(path([.37,.46],[.44,.43],[.47,.47]),path([.53,.47],[.56,.43],[.63,.46]),path([.44,.61],[.5,.64],[.56,.61]));
  return l;
}
function vortex(time,f){
 const lines=[],kick=f.kick||0,hit=f.drop||0,mel=f.melody||0,hat=f.hat||0;
 for(let i=0;i<42;i++)for(let k=0;k<8;k++){
 const gap=.012+.48*hit+.12*(f.snare||0);
 const part=Array.from({length:18},(_,j)=>{
 const a=(k+(j/17)*(1-gap))*Math.PI/4+time*.33+i*.055;
 const r=(.022+i*.010)*(1-.55*kick)+hit*(.07+.19*(i%3))+.026*Math.sin(a*4+i*.3+time*(1+mel*3));
 return [.5+Math.cos(a)*r*(1+.2*mel),.5+Math.sin(a)*r*(.8+.2*hat)];
 });lines.push(part);
 }return lines;
}
function tunnel(t,f){
 const l=[],pulse=f.kick||0,drop=f.drop||0,speed=1.1;
 for(let k=0;k<24;k++){
 const z=.12+((k/24-t*speed)%1+1)%1;
 const r=.075/z,angle=t*.4+z*2+drop*.8;
 l.push(Array.from({length:65},(_,j)=>{const a=j/64*Math.PI*2+angle;const rr=r*(1+.16*Math.cos(a*6+t*3)+.3*pulse);return [.5+rr*Math.cos(a),.5+rr*Math.sin(a)]}));
 }
 return l;
}
export const sceneGenerators=[city,forest,architecture,creature,vortex];
export {tunnel};
