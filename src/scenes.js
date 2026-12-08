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
function architecture(){
  const l=[];
  for(let i=0;i<12;i++){
    const x=.04+i*.035,y=.08+i*.035;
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
  return Array.from({length:36},(_,i)=>Array.from({length:80},(_,j)=>{
    const a=j/79*Math.PI*2+time*.12+i*.07;
    const r=.025+i*.011+.012*Math.sin(a*3+i*.3)*(1+f.bass);
    return [.5+Math.cos(a)*r,.5+Math.sin(a)*r*.86];
  }));
}
export const sceneGenerators=[city,forest,architecture,creature,vortex];