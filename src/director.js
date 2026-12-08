/** Scene changes are triggered by musical onsets with a minimum dwell time. */
export class Director {
  constructor(count){this.count=count;this.current=0;this.next=0;this.mix=1;this.auto=true;this.lastChange=0;this.beats=0;}
  select(index,time){
    if(index===this.next || this.mix<1)return;
    this.current=this.next;this.next=index;this.mix=0;this.lastChange=time;this.beats=0;
  }
  update(f,time,dt){
    if(f.beat)this.beats++;
    if(this.auto && time-this.lastChange>7 && (this.beats>=12 || (f.beat && f.energy>.18))) this.select((this.next+1)%this.count,time);
    this.mix=Math.min(1,this.mix+dt*(.24+f.energy*.7));
    if(this.mix===1)this.current=this.next;
  }
}