/** White-ink canvas renderer with bounded sound-driven deformation. */
export class Renderer {
  constructor(canvas){
    this.canvas=canvas;this.ctx=canvas.getContext('2d');this.resize();
    window.addEventListener('resize',()=>this.resize());
  }
  resize(){
    this.w=this.canvas.clientWidth;this.h=this.canvas.clientHeight;
    const dpr=Math.min(devicePixelRatio||1,2);
    this.canvas.width=this.w*dpr;this.canvas.height=this.h*dpr;
    this.ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  draw(lines,f,t,detail){
    const {ctx,w,h}=this;
    ctx.fillStyle='#050505';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#f8f8f3';ctx.lineCap='round';ctx.lineJoin='round';
    const scale=Math.min(w,h);
    lines.forEach((line,i)=>{
      ctx.beginPath();ctx.lineWidth=(.65+f.bass*1.6)*detail;ctx.globalAlpha=.35+.6*(i%7)/6;
      line.forEach(([x,y],j)=>{
        const phase=i*.9+j*.085+t*.8;
        const dx=Math.sin(phase)*(f.mid*.018+f.bass*.008);
        const dy=Math.cos(phase*1.8)*f.treble*.016;
        const xx=w*.5+(x-.5+dx)*scale,yy=h*.5+(y-.5+dy)*scale;
        if(j===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);
      });
      ctx.stroke();
    });
    ctx.globalAlpha=1;
  }
}