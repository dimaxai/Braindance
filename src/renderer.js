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
  draw(lines,f,t,detail,overlay=null){
    const {ctx,w,h}=this;
    ctx.fillStyle='#050505';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#f8f8f3';ctx.lineCap='round';ctx.lineJoin='round';
    const scale=Math.min(w,h);
    const paint=(paths,opacity)=>paths.forEach((line,i)=>{
      ctx.beginPath();ctx.lineWidth=(.58+f.bass*.6)*detail;ctx.globalAlpha=opacity*(.55+.4*(i%7)/6);
      line.forEach(([x,y],j)=>{
        const phase=i*.9+j*.085+t*.8;
        const dx=Math.sin(phase)*(f.mid*.0025+f.bass*.0015);
        const dy=Math.cos(phase*1.8)*f.treble*.002;
        const xx=w*.5+(x-.5+dx)*scale,yy=h*.5+(y-.5+dy)*scale;
        if(j===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);
      });
      ctx.stroke();
    });
    paint(lines,overlay?1-overlay.mix:1);if(overlay)paint(overlay.lines,overlay.mix);
    ctx.globalAlpha=1;
  }
}