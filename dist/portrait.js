// Sample the photo once. A point always has a home pixel, even during a burst.
(() => {
  const hero = document.getElementById('top');
  const portrait = hero.querySelector('.portrait');
  const img = portrait.querySelector('img');
  const canvas = document.getElementById('particles');
  // Submit the whole cloud as one POINTS batch. Keep a 2D path for browsers
  // without WebGL or with graphics acceleration disabled.
  function renderer(target) {
    const gl = target.getContext('webgl', {antialias:false,depth:false,alpha:true});
    if(!gl){
      const ctx = target.getContext('2d');
      return {
        begin(){ ctx.clearRect(0,0,w,h); },
        point(x,y,d,color,alpha){
          ctx.fillStyle=color.css;
          ctx.globalAlpha=alpha;
          ctx.fillRect(x-d/2,y-d/2,d,d);
        },
        end(){},
        resize(ratio){ ctx.setTransform(ratio,0,0,ratio,0,0); }
      };
    }
    const program=gl.createProgram();
    function attach(type,code){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,code);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,`
      attribute vec3 point;
      attribute vec4 tint;
      uniform vec3 view;
      varying lowp vec4 color;
      void main(){
        gl_Position=vec4(point.xy * view.xy + vec2(-1.,1.),0.,1.);
        gl_PointSize=max(1.,point.z*view.z);
        color=tint;
      }`);
    attach(gl.FRAGMENT_SHADER,`
      precision mediump float;
      varying lowp vec4 color;
      void main(){
        float d=length(gl_PointCoord-.5);
        float a=color.a*(1.-smoothstep(.32,.54,d));
        gl_FragColor=vec4(color.rgb*a,a);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const view=gl.getUniformLocation(program,'view');
    const data=new Float32Array(65536*7);
    let count=0;
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
    for(const [name,dim,offset] of [['point',3,0],['tint',4,12]]){
      const loc=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,dim,gl.FLOAT,false,28,offset);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    return {
      begin(){count=0;gl.clear(gl.COLOR_BUFFER_BIT)},
      point(x,y,d,color,a){
        data[count++]=x;data[count++]=y;data[count++]=d*1.23;
        data[count++]=color.r;data[count++]=color.g;data[count++]=color.b;data[count++]=a;
      },
      end(){
        if(!count)return;
        gl.bufferSubData(gl.ARRAY_BUFFER,0,data.subarray(0,count));
        gl.drawArrays(gl.POINTS,0,count/7);
      },
      resize(ratio){
        gl.viewport(0,0,target.width,target.height);
        gl.uniform3f(view,2/w,-2/h,ratio);
      }
    };
  }
  let batch=renderer(canvas);
  function tint(r,g,b){return {r:r/255,g:g/255,b:b/255,css:'rgb('+r+','+g+','+b+')'}}
  const copper=tint(255,152,85);
  const title=document.getElementById('about-title');
  const network=document.getElementById('network');
  const bio=document.querySelector('.bio');
  const ivory=tint(246,242,233);
  let titleY, travel, textDot, targetReady=false, lost=false;
  const button = document.getElementById('burst');
  const {sin,cos,min,max,PI} = Math;
  const clamp = x => min(1,max(0,x));
  const smooth = x => clamp(x)**2 * (3-2*clamp(x));
  const pointer = {x:-1000,y:-1000,active:false,strength:0};
  let w,h,left,top,size,started=-10000,frame=0,visible=false,last=0,position=0,speed=0;
  let groups = [], dust = [], ready=false;
  const enabled=()=>!lost && !document.documentElement.classList.contains('paused');

  function sample(){
    const bitmap=document.createElement('canvas');
    const n=innerWidth<700?171:225;
    bitmap.width=bitmap.height=n;
    const source=bitmap.getContext('2d');
    source.drawImage(img,0,0,n,n);
    const rgb=source.getImageData(0,0,n,n).data;
    groups=Array.from({length:32},(_,i)=>{
      const v=24+15*(i%16);
      return {points:[],color:i<16?tint(v,v,v):tint(v,v*.57,v*.3)};
    });
    for(let y=0;y<n;y++) for(let x=0;x<n;x++){
      const idx=(x+n*y)*4;
      const r=rgb[idx],g=rgb[idx+1];
      const u=x/n, v=y/n;
      if(r<14 || v>.86 || (v>.52 && Math.random() < smooth((v-.52)/.34))) continue;
      const angle=Math.random()*PI*2;
      const reach=.06+Math.random()*.35;
      const wave=Math.random()*.78+u*.22,row=Math.random()-.5;
      const p={u,v,dx:cos(angle)*reach,dy:sin(angle)*reach,
        delay:(1-u)*.24+Math.random()*.19,
        radius:.7+Math.random()*.6,wave,row,
        sinA:sin(wave*10+row*2),cosA:cos(wave*10+row*2),
        sinB:sin(wave*22),cosB:cos(wave*22)};
      const warm=(r>g*1.15 || Math.random()<.12);
      groups[(warm?16:0)+Math.floor(r/16)].points.push(p);
      if(u>.51 && r>g*1.12 && Math.random()<.55) dust.push(p);
    }
    ready=true;
    resize();
  }

  // Rasterize the actual lines at their HTML baselines after the fonts load.
  // Giving each portrait point a permanent destination keeps the path reversible.
  // Soften the cloud only where it crosses controls and the section label.
  const protectedText=document.querySelectorAll('.baseline>*,#top .actions, #burst, #about .label span');
  let clearZones;
  function clearance(x,y){
    for(const zone of clearZones){
      const edge=max(Math.abs(x-zone.x)-zone.halfW,Math.abs(y-zone.y)-zone.halfH);
      if(edge<28)return .12+.88*smooth(edge/28);
    }
    return 1;
  }
  let ordered, shapeKey='';
  function measureText(){
    const rect=title.getBoundingClientRect();
    titleY=rect.top+scrollY;
    const key=[rect.width,rect.height,rect.left,title.firstElementChild.offsetWidth].join('/');
    if(!ready || key===shapeKey)return;
    if(!ordered)ordered=groups.flatMap(g=>g.points).sort((a,b)=>a.wave-b.wave);
    const mask=document.createElement('canvas');
    mask.width=Math.ceil(rect.width)+24;
    mask.height=Math.ceil(rect.height)+24;
    const pen=mask.getContext('2d');
    for(const line of title.children){
      const style=getComputedStyle(line);
      pen.font=style.fontStyle+' '+style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
      pen.letterSpacing=style.letterSpacing;
      const pos=line.getBoundingClientRect();
      const baseline=line.lastElementChild.getBoundingClientRect().top;
      pen.fillText(line.textContent,pos.left-rect.left+12,baseline-rect.top+12,pos.width);
    }
    const pixels=pen.getImageData(0,0,mask.width,mask.height).data;
    const ink=[];
    for(let x=0;x<mask.width;x++)for(let y=0;y<mask.height;y++){
      const index=y*mask.width+x;
      if(pixels[index*4+3]>82)ink.push(index);
    }
    targetReady=!!ink.length && !!ordered.length;
    if(!targetReady)return;
    textDot=max(.82,min(2.7,Math.sqrt(ink.length/ordered.length)*1.12));
    ordered.forEach((p,i)=>{
      const pixel=ink[Math.floor(i*ink.length/ordered.length)];
      p.tx=rect.left+pixel%mask.width-11.5;
      p.ty=Math.floor(pixel/mask.width)-11.5;
    });
    shapeKey=key;
  }

  function resize(){
    portrait.style.translate='';
    const box=hero.getBoundingClientRect();
    const photo=img.getBoundingClientRect();
    left=photo.left-box.left; top=photo.top-box.top; size=photo.width;
    w=canvas.clientWidth; h=canvas.clientHeight;
    if(!w||!h)return;
    measureText();
    travel=min(hero.clientHeight-88,max(h*.62,titleY-h*.23));
    clearZones=Array.from(protectedText,el=>{
      const rect=el.getBoundingClientRect();
      return {x:rect.left+rect.width/2,y:rect.top+scrollY+rect.height/2,
        halfW:rect.width/2,halfH:rect.height/2};
    });
    const ratio=min(devicePixelRatio,1.5);
    canvas.width=Math.round(w*ratio); canvas.height=Math.round(h*ratio);
    batch.resize(ratio);
    refresh(true);
  }
  function refresh(preserve=false){
    cancelAnimationFrame(frame);
    frame=0;
    batch.begin();
    if(preserve!==true)last=0;
    if(!enabled() || !ready || !visible || !targetReady) {
      title.style.opacity=bio.style.opacity=network.style.opacity='';
      img.style.opacity='';
      img.style.maskImage='';
      portrait.style.translate='';
      started=-10000; position=0; speed=0; pointer.strength=0;
      return;
    }
    if(visible && !document.hidden) frame=requestAnimationFrame(draw);
  }

  function draw(now){
    if(!enabled() || !visible || document.hidden) return;
    frame=requestAnimationFrame(draw);
    const dt=last?min(80,now-last):16;
    const t=now/1000;
    const age=(now-started)/1000;
    const burst=smooth(age/.92)*(1-smooth((age-1.28)/1.44));
    // Critically damped spring, solved in elapsed time so reversing direction
    // works at the same speed on touch, wheel, and high-refresh displays.
    const offset=scrollY;
    const target=clamp(offset/travel);
    if(!last){position=target;speed=0}
    last=now;
    const step=dt/1000, k=15, decay=Math.exp(-k*step);
    const delta=position-target, impulse=speed+k*delta;
    position=target+(delta+impulse*step)*decay;
    speed=(speed-k*impulse*step)*decay;
    const mobile=innerWidth<=790;
    // Keep the drift and the letter formation on one continuous trajectory.
    const progress=clamp((position-.004)/(mobile ? .43 : .51));
    const form=clamp((position-.255)/.555);
    const solid=smooth((position-.805)/.185);
    title.style.opacity=solid;
    network.style.opacity=smooth((position-.82)/.17);
    bio.style.opacity=smooth((position-(mobile ? .67 : .71))/.24);
    if(solid===1 && target>=.99){
      batch.begin();batch.end();
      img.style.opacity=0;
      cancelAnimationFrame(frame);
      frame=0;
      position=1;speed=0;
      return;
    }
    const dissolve=progress+(1-progress)*burst;
    // Ease out the screen-space offset introduced by wheel and touch scroll steps.
    const lag=(target-position)*travel;
    const drift=h*position*(mobile ? .21 : .26)+lag*(1-progress);
    portrait.style.translate='0 '+drift+'px';
    const strength=pointer.active && now-pointer.movedAt<400 ? 1 : 0;
    pointer.strength+=(strength-pointer.strength)*(1-Math.exp(-dt/(strength?60:190)));
    const radius=size*.178;
    const hover=pointer.strength>.008 && dissolve<.96;
    img.style.opacity=String((1-smooth(dissolve*1.47))*.94);
    img.style.maskImage=hover?'radial-gradient(circle '+radius+'px at '+(pointer.x-left)+'px '+(pointer.y-top-drift)+'px, rgba(0,0,0,'+(1-pointer.strength)+'), black)':'';
    batch.begin();
    // Copper flecks lift off the lit edge even when the page is still.
    const originY=top+drift-offset;
    for(const p of dust) {
      const f=(t*.18+p.wave)%1;
      const brightness=.72*(1-f)*(1-dissolve);
      const dist=f*f*size;
      batch.point(left+p.u*size+dist*(.18+p.delay),originY+p.v*size+dist*p.dy,p.radius*1.35,copper,brightness);
    }
    if(!hover && dissolve<.001){batch.end();return}
    const sinT=sin(t*.8),cosT=cos(t*.8),sinU=sin(t*.65),cosU=cos(t*.65);
    const band=mobile ? .25+.24*smooth(progress) : .44+.085*smooth(progress);
    const destinationY=titleY-offset+lag*(1-smooth((form-.45)/.55));
    const visibility=smooth(dissolve*2.4);
    const expansion=(mobile ? 1.9 : 2.4)*size;
    const zoneWeight=1-smooth((form-.65)/.35);
    const dotSize=size/(w<700?225:310);
    const waveWidth=min(w*1.08,size*2.15);
    const center=left+size*.48-(mobile?0:w*.21*smooth(progress));
    const blend=smooth((form-.2)/.76);
    const textColor=blend>.99?ivory:null;
    for(const group of groups){
      const c=group.color;
      const color=textColor || (blend===0?c:tint(
        255*(c.r+(ivory.r-c.r)*blend),
        255*(c.g+(ivory.g-c.g)*blend),
        255*(c.b+(ivory.b-c.b)*blend)));
      for(const p of group.points){
        let x=left+p.u*size,y=originY+p.v*size;
        let local=0;
        if(hover){
          const dx=x-pointer.x,dy=y+offset-pointer.y;
          local=pointer.strength*(1-smooth(dissolve/.96))*max(0,1-(dx*dx+dy*dy)/(radius*radius));
          x+=(dx*1.4+p.dx*radius*1.7)*local;
          y+=(dy*1.4+p.dy*radius*1.7)*local;
        }
        const f=smooth((dissolve-p.delay*.34)/(1-p.delay*.34));
        if(local===0 && dissolve<.001)continue;
        let opacity=local*.9;
        if(f>.0001){
          const wave=p.wave;
          const targetX=center+(wave-.5)*waveWidth;
          const arc=.085*(p.sinA*cosT+p.cosA*sinT)+.035*(p.cosB*cosU+p.sinB*sinU);
          const targetY=h*band+size*(arc+p.row*.27);
          const fly=f*(1-f)*expansion;
          x+=(targetX-x)*f+p.dx*fly;
          y+=(targetY-y)*f+p.dy*fly;
        }
        opacity+=.91*visibility*(1-f*.19);
        const gather=smooth((form-p.delay*.34)/(1-p.delay*.34));
        const curve=gather*(1-gather)*size;
        x+=(p.tx-x)*gather+p.dx*curve;
        y+=(destinationY+p.ty-y)*gather+p.dy*curve;
        const d=(dotSize+(textDot-dotSize)*gather)*p.radius;
        const strength=zoneWeight ? 1-zoneWeight*(1-clearance(x,y+offset)) : 1;
        batch.point(x,y,d,color,min(1,opacity+.19*gather)*(1-solid)*strength);
      }
    }
    batch.end();
  }
  function aim(event){
    if(!enabled() || event.pointerType==='touch')return;
    const b=hero.getBoundingClientRect();
    pointer.x=event.clientX-b.left;
    pointer.y=event.clientY-b.top;
    pointer.active=true;
    pointer.movedAt=performance.now();
  }
  function disperse(){if(enabled())started=performance.now()}
  button.onclick=disperse;
  hero.addEventListener('pointermove',aim);
  hero.addEventListener('pointerleave',()=>pointer.active=false);
  hero.addEventListener('pointercancel',()=>pointer.active=false);
  hero.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')pointer.active=false});
  hero.addEventListener('click',e=>{
    if(e.target.closest('a,button'))return;
    const rect=img.getBoundingClientRect();
    if(e.clientX>rect.left && e.clientX<rect.right && e.clientY>rect.top && e.clientY<rect.bottom)disperse();
  });
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()},
    {rootMargin:'600px 0px 0px 0px'}).observe(hero);
  window.addEventListener('scroll',()=>{
    if(!frame && visible && enabled() && targetReady && scrollY<travel*.99){
      last=performance.now()-16;
      frame=requestAnimationFrame(draw);
    }
  },{passive:true});
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    lost=true;
    cancelAnimationFrame(frame);
    title.style.opacity=bio.style.opacity=network.style.opacity='';
    img.style.opacity='';
    img.style.maskImage='';
  });
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;batch=renderer(canvas);resize()});
  window.addEventListener('motionchange',refresh);
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',refresh);
  function init(){
    try { sample(); } catch { button.hidden=true; button.style.display='none'; }
  }
  document.fonts.ready.then(()=>{
    if(img.complete && img.naturalWidth)init();
    else img.addEventListener('load',init,{once:true});
  });
})();
