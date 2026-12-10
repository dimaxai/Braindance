// One clipped-corner diamond connects the implant, relay, release and seed.
export const badge=Object.freeze([[0,-1],[.72,-.28],[1,0],[0,1],[-1,0],[0,-1]]);
export const imprint=(x,y,r,k=1)=>badge.map(([u,v])=>[x+u*r,y+v*r*k]);

const glyphs={
 A:[[0,1,.5,0,1,1],[.24,.57,.76,.57]], C:[[.95,.14,.67,0,.24,.09,.04,.45,.10,.80,.41,1,.74,.98,.98,.83]],
 D:[[.08,0,.60,0,.9,.20,.98,.48,.89,.82,.59,1,.08,1,.08,0]],
 E:[[.99,0,.06,0,.06,1,1,1],[.06,.49,.79,.49]], H:[[.06,0,.06,1],[.94,0,.94,1],[.05,.48,.96,.48]],
 I:[[.11,0,.89,0],[.5,0,.5,1],[.11,1,.89,1]],
 L:[[.09,0,.09,1,.96,1]], M:[[.04,1,.04,0,.5,.61,.96,0,.96,1]], N:[[.09,1,.09,0,.93,1,.93,0]],
 O:[[.24,0,.75,0,.96,.19,.96,.81,.76,1,.24,1,.04,.81,.04,.19,.24,0]],
 P:[[.09,1,.09,0,.75,0,.95,.18,.93,.35,.76,.46,.09,.46]],
 R:[[.08,1,.08,0,.74,0,.92,.16,.87,.40,.73,.47,.08,.47],[.48,.47,.98,1]],
 S:[[.95,.13,.69,0,.27,.055,.09,.25,.23,.42,.76,.53,.94,.70,.78,.92,.48,1,.10,.86]],
 T:[[.03,0,.97,0],[.50,0,.50,1]],
 U:[[.06,0,.06,.80,.24,1,.76,1,.94,.80,.94,0]], W:[[.03,0,.20,1,.50,.39,.79,1,.97,0]]
};
// The projector receives x, y and a shallow depth along the lettering face.
export function engrave(label,pen,project,{y=0,advance=.045,height=.043,opacity=1,depth=.009,flow=0}={}){
 const x0=-(label.length-.22)*advance*.5;
 for(let i=0;i<label.length;i++){
   for(const L of glyphs[label[i]]??[]){
     const p=Array.from({length:L.length/2},(_,j)=>{
       const x=x0+(i+L[j*2]*.74)*advance;
       return [x+flow*Math.sign(x)*(.055+Math.abs(x)*2.1)*(j%2),y+L[j*2+1]*height+flow*((i%3)-1)*.056,0];
     });
     pen(p.map(P=>project(P[0]-.003,P[1]-.003,depth)),opacity*.33);
     pen(p.map(P=>project(...P)),opacity*1.52);
     if(opacity>.44){
       for(const q of [p[0],p.at(-1)])pen([project(...q),project(q[0]-.003,q[1]-.003,depth)],opacity*.46);
     }
   }
 }
}
