// Draw each illustration only while it is visible.
(() => {
  const {sin, cos, PI, exp} = Math;
  const copper = '#ffa572';
  const ivory = '#ffe9ce';
  let time = 0, frame, last = 0;
  const visible = new Set();
  const canvases = document.querySelectorAll('#field, canvas[data-art]');

  function dot(ctx,x,y,r,alpha,color) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x,y,r,0,2*PI);
    ctx.fill();
  }

  function field(ctx,w,h,mode) {
    const a = time*.4;
    for(let row=0;row<=32;row++) {
      for(let col=0;col<=56;col++) {
        const u=col/28-1, v=row/16-1;
        let x,y,z;
        if(mode === 1) {
          const angle=u*PI+a, radius=cos(v*PI/2);
          x=radius*cos(angle)*.52;
          y=sin(v*PI/2)*.8;
          z=radius*sin(angle);
        } else if(mode === 3) {
          const angle=u*PI+a+v*2;
          const radius=.56+.2*cos(v*PI);
          x=radius*cos(angle);
          y=radius*sin(angle)*.59+.37*sin(v*PI);
          z=sin(angle+v*PI);
        } else if(mode === 2) {
          x=u*.7+v*.22;
          y=(row%3-1)*.48+u*.21-v*.27;
          z=sin(3*u+v*3+a);
        } else {
          z=sin(u*5+v*3+a*2)*cos(u-v*3+a);
          x=u*.86+v*.06;
          y=v*.59+z*.24;
        }
        dot(ctx,w*(1+x)/2,h*(1+y)/2,1.1+.45*z,.5+.39*z,row%6===0?copper:ivory);
      }
    }
  }

  // Deterministic clusters of connected passages.
  const nodes = Array.from({length:133},(_,i) => {
    const a=i*2.39996;
    const r=Math.sqrt(i/133);
    return {x:r*cos(a)*.67,y:r*sin(a)*.66,phase:a};
  });
  function graph(ctx,w,h) {
    const pts=nodes.map(({x,y,phase})=>[w*(1+x+sin(time*.45+phase*4)*.07)/2,h*(1+y+cos(time*.51+phase*3)*.11)/2]);
    ctx.strokeStyle=copper;
    ctx.lineWidth=1;
    pts.forEach(([x,y],i)=>{
      for(let j=0;j<i;j++){
        const [xx,yy]=pts[j], d=Math.hypot(x-xx,y-yy)/(w*.113);
        if (d>1) continue;
        ctx.globalAlpha=(1-d)*.68;
        ctx.beginPath();
        ctx.moveTo(x,y);
        ctx.lineTo(xx,yy);
        ctx.stroke();
      }
      const active=i%7===0;
      if(active) dot(ctx,x,y,9,.12+.08*sin(i+time),copper);
      dot(ctx,x,y,active?3.2:1.5,.85,active?copper:ivory);
    });
  }

  function vitals(ctx,w,h) {
    for(let j=-18;j<=18;j++){
      ctx.lineWidth=j===0?1.8:.85;
      ctx.strokeStyle=j===0?ivory:copper;
      ctx.globalAlpha=j===0?1:.42-Math.abs(j)*.021;
      ctx.beginPath();
      for(let x=0;x<=w;x++){
        const v=x/w*3+.5+j*.006+time*.09;
        const p=v-Math.floor(v)-.5;
        const peak=(offset,k)=>exp(-((p-offset)**2)*k);
        const y=.5+j*.006+.08*peak(-.075,410)-.36*peak(0,1800)+.17*peak(.062,820)-.09*peak(.25,98)+.016*sin(v*6);
        ctx.lineTo(x,y*h);
      }
      ctx.stroke();
    }
  }
  function layers(ctx,w,h) {
    for(let l=0;l<5;l++) {
      for(let j=0;j<=31;j++){
        for(let i=0;i<=31;i++){
          const x=(i-j)/31;
          const y=(i+j-31)/31;
          const edge=i%31===0 || j%31===0;
          const dy=(2-l)*(.112+.009*sin(time));
          dot(ctx,w*(.5+x*.31),h*(.5+y*.185+dy),edge?1.45:.97,edge?.91:.18+.12*sin(x*6+y+time),l===2?ivory:copper);
        }
      }
    }
  }
  // Route each signal through one neuron per layer. Pick a fresh route on arrival.
  const columns = [3,5,7,6,4,2].map(count =>
    Array.from({length:count},()=>({x:0,y:0,light:0})));
  const randomPath = () => columns.map(layer=>layer[Math.floor(Math.random()*layer.length)]);
  const signals = Array.from({length:5},(_,i)=>({
    path:randomPath(), start:-i*.49, step:.45+Math.random()*.12
  }));

  function network(ctx,w,h) {
    const radius=Math.min(4.8,Math.max(3,w*.009));
    const lastLayer=columns.length-1;
    const pitch=(h-32)/6;
    columns.forEach((layer,i)=>layer.forEach((n,j)=>{
      n.x=16+(w-32)*i/lastLayer;
      n.y=h/2+(j-(layer.length-1)/2)*pitch;
      n.light=0;
    }));
    ctx.save();
    ctx.lineWidth=.85;
    ctx.strokeStyle=copper;
    for(let i=0;i<lastLayer;i++){
      for(const a of columns[i])for(const b of columns[i+1]){
        ctx.globalAlpha=.22-.16*Math.abs(b.y-a.y)/h;
        ctx.beginPath();
        ctx.moveTo(a.x,a.y);
        ctx.lineTo(b.x,b.y);
        ctx.stroke();
      }
    }
    for(const signal of signals){
      const progress=(time-signal.start)/signal.step;
      if(progress>lastLayer+.65){
        signal.path=randomPath();
        signal.start=time+Math.random()*.36;
        signal.step=.42+Math.random()*.18;
        continue;
      }
      if(progress<0)continue;
      signal.path.forEach((n,i)=>{
        n.light=Math.max(n.light,exp(-((progress-i)**2)*9));
      });
      // Draw a short fading trail that follows the bends in the path.
      for(let k=12;k>=0;k--){
        const at=progress-k*.026;
        if(at<0 || at>=lastLayer)continue;
        const layer=Math.floor(at), f=at-layer;
        const a=signal.path[layer], b=signal.path[layer+1];
        const x=a.x+(b.x-a.x)*f, y=a.y+(b.y-a.y)*f;
        if(k===0)dot(ctx,x,y,radius*1.55,.14,copper);
        dot(ctx,x,y,radius*(k===0?.56:.32),.95*(1-k/13),k===0?ivory:copper);
      }
    }
    for(const layer of columns)for(const n of layer){
      const {x,y,light}=n;
      if(light>.02){
        const glow=ctx.createRadialGradient(x,y,0,x,y,radius*4);
        glow.addColorStop(0,'#ff874e');
        glow.addColorStop(1,'#ff763300');
        dot(ctx,x,y,radius*4,light*.88,glow);
      }
      dot(ctx,x,y,radius+1,.64+.36*light,copper);
      dot(ctx,x,y,radius,1,'#140e0b');
      dot(ctx,x,y,radius*(.46+.5*light),.68+.32*light,light>.5?ivory:copper);
    }
    ctx.restore();
  }
  const art = {sales:graph,vitals,flowise:layers,network};
  function draw(canvas) {
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio,2);
    if(!w || !h) return;
    if(canvas.width!==Math.round(w*dpr) || canvas.height!==Math.round(h*dpr)) {
      canvas.width=Math.round(w*dpr);
      canvas.height=Math.round(h*dpr);
    }
    const ctx=canvas.getContext('2d');
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    (art[canvas.dataset.art] || field)(ctx,w,h,Number(canvas.dataset.mode));
  }
  function loop(stamp){
    if(stamp-last>=40) {
      time+=Math.min((stamp-last)/1000,.1);
      last=stamp;
      visible.forEach(draw);
    }
    frame=requestAnimationFrame(loop);
  }
  function refresh(){
    cancelAnimationFrame(frame);
    visible.forEach(draw);
    if(visible.size && !document.hidden && !document.documentElement.classList.contains('paused')) frame=requestAnimationFrame(loop);
  }
  const observer=new IntersectionObserver(entries=>{
    entries.forEach(({target,isIntersecting}) => isIntersecting?visible.add(target):visible.delete(target));
    refresh();
  });
  canvases.forEach(el=>observer.observe(el));
  document.addEventListener('visibilitychange',refresh);
  ['resize','fieldchange','motionchange'].forEach(name=>window.addEventListener(name,refresh));
})();
