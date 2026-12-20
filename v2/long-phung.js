import * as T from './vendor.js';

const {sin,cos,PI}=Math;
const gold=0xffdf98, amber=0xc68538, light=0xfff2b6, dark=0x4f2513, jade=0x389279;
const v=([x,y,z=0])=>new T.Vector3(x,y,z);

// Build each independently moving part as one indexed mesh.
function sculpture(parent, motion, draw) {
  const xyz=[], colors=[], faces=[];
  function sweep(points,width,color=gold,depth=1,steps=18,sides=8){
    if(points.length===2) points.splice(1,0,v(points[0]).lerp(v(points[1]),.5).toArray());
    const curve=new T.CatmullRomCurve3(points.map(v));
    const tint=new T.Color(color);
    const start=xyz.length/3;
    for(let i=0;i<=steps;i++){
      const u=i/steps, p=curve.getPoint(u), t=curve.getTangent(u);
      const right=new T.Vector3(t.y,-t.x,0).normalize();
      const front=right.clone().cross(t).normalize();
      const radius=typeof width==='function'?width(u):width;
      for(let k=0;k<sides;k++){
        const a=2*PI*k/sides;
        const rx=radius*cos(a),rz=depth*radius*sin(a);
        xyz.push(p.x+right.x*rx+front.x*rz,p.y+right.y*rx+front.y*rz,p.z+front.z*rz);
        colors.push(tint.r,tint.g,tint.b);
        if(i){
          const here=start+i*sides+k,next=start+i*sides+(k+1)%sides;
          faces.push(here-sides,next-sides,here,next-sides,next,here);
        }
      }
    }
    return curve;
  }
  function oval(x,y,z,rx,ry,rz,color=gold,angle=0,n=12){
    const dx=rx*cos(angle),dy=rx*sin(angle);
    sweep([[x-dx,y-dy,z],[x+dx,y+dy,z]],t=>ry*Math.sqrt(Math.max(0,1-(2*t-1)**2)),color,rz/ry,n,n);
  }
  function plume(points,r,c=gold,depth=.5){
    sweep(points,t=>r*Math.pow(sin(t*PI),.68)*(1.28-.72*t),c,depth);
  }
  const spike=(points,r,c=light)=>sweep(points,t=>r*(1-t)**.72,c);
  draw(sweep,oval,plume,spike);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,uniforms:{clock:{value:0},mode:{value:motion}},
    vertexShader:`
      uniform float clock,mode;
      varying vec3 N,C;
      void main(){
        vec3 p=position;
        float t=clock;
        if(mode==1.){
          float f=smoothstep(-1.8,3.6,1.6-p.y);
          p.x+=.19*f*sin(t*1.35+p.y*2.);
          p.z+=.32*f*cos(t*1.35+p.y*1.7);
        }else if(mode==2.){
          float f=smoothstep(-.6,3.6,-p.y);
          float phase=t*1.36+p.y*1.62+p.x*.58;
          p.x+=.22*f*sin(phase);
          p.z+=.33*f*cos(phase+.8);
        }
        N=normalMatrix*normal;
        C=color;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 N,C;
      uniform float clock;
      void main(){
        vec3 n=normalize(N);
        if(n.z<0.) n=-n;
        float l=dot(n,normalize(vec3(-.32+.25*sin(clock*.8),.65,.82)));
        float band=pow(max(0.,cos(n.y*9.+n.x*2.-.45*sin(clock))),10.);
        float rim=pow(1.-n.z,2.);
        vec3 tone=mix(vec3(.057,.019,.006),vec3(.96,.74,.38),pow(smoothstep(.02,1.,l),2.1));
        vec3 lit=C*(tone+band*.15+rim*.45);
        lit+=vec3(1.,.87,.52)*(1.25*pow(max(l,0.),62.)+.45*pow(max(0.,-n.x),8.))*C.r;
        gl_FragColor=vec4(lit,1.);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geo,mat);
  parent.add(mesh);
  return mesh;
}

function dragon(group) {
  sculpture(group,1,(sweep,oval,plume,spike)=>{
    const radius=u=>.34*(1-u**1.7)+.012;
    const spine=sweep([[.78,1.43,0],[-.2,1.98,-.12],[-1.18,1.86,-.24],[-1.66,1.06,-.3],[-1.24,.31,0],[.09,-.09,.36],[.59,-.69,.56],[.05,-1.25,.22],[-1,-1.61,-.1],[-1.32,-2.22,0],[-.95,-2.69,.24],[-.13,-2.63,.28],[.86,-2.92,0]],radius,amber,1,128,16);
    for(let i=0;i<69;i++){
      const u=i/70,p=spine.getPoint(u),t=spine.getTangent(u),r=radius(u);
      const a=Math.atan2(t.y,t.x);
      for(let k=-2;k<=2;k++){
        const phi=k*.58;
        const f=k%2?.065:0;
        oval(p.x-t.y*r*sin(phi)+f*t.x,p.y+t.x*r*sin(phi)+f*t.y,p.z+r*cos(phi),.118,r*.345,r*.144,k===2?light:(k===-2?amber:gold),a,6);
      }
      if(i%2===0 && i<56){
        const tip=(b,c)=>[p.x+t.y*r*b+t.x*c,p.y-t.x*r*b+t.y*c,p.z];
        plume([tip(.7,-.05),tip(1.27,.1),tip(1.55,.32),tip(1.75,.42)],r*.34,light);
      }
    }
    for(let i=-2;i<=2;i++) plume([[.05,-2.65,.26],[.72,-2.8+i*.085,.3],[1.13,-3.07+i*.13,.26],[1.75-.12*Math.abs(i),-2.88+i*.24,.24]],.092,i%2?amber:light);
    for(const [x,y,z,dir] of [[-1.08,.24,.08,1],[-1.55,1.4,-.38,1],[.46,-.77,.52,-1],[-.84,-1.55,-.18,1]]){
      const pt=(a,b)=>[x+dir*a,y+b,z+a*.48];
      sweep([pt(-.09,-.04),pt(.12,-.09),pt(.34,.08),pt(.52,.31),pt(.67,.36)],t=>.14-.098*t,gold);
      plume([pt(.15,-.09),pt(.35,-.01),pt(.51,.12),pt(.72,.16)],.048,amber);
      oval(...pt(.64,.35),.102,.071,.062);
      for(let j=-1;j<=1;j++)spike([pt(.64,.35),pt(.82+j*.058,.4-j*.09),pt(.84+j*.073,.32-j*.11)],.04);
    }
    // Antlers, flame-shaped mane, muzzle and paired whiskers.
    for(let side of [-1,1]){
      const z=.31*side;
      spike([[.84,1.8,z],[.48,2.31,z],[.08,2.49,z],[-.15,2.88+.17*side,z]],.087);
      spike([[.4,2.36,z],[.33,2.64,z],[.38,2.84,z]],.06);
      spike([[.16,2.46,z],[-.32,2.52,z],[-.68,2.79,z]],.06);
      for(let j=0;j<9;j++){
        const y=1.03+j*.106;
        plume([[.88,y,z],[.37,y-.2+j*.046,z+.08],[-.1,y-.07+j*.065,z+.13],[-.76+.32*sin(j*.86),y-.41+j*.151,z]],.113,j%3===0?amber:gold);
      }
    }
    oval(.89,1.54,.03,.54,.43,.42,gold,-.34);
    oval(1.38,1.32,.02,.49,.207,.28,gold,-.15);
    oval(1.44,1.145,.065,.43,.067,.26,dark,-.13);
    oval(1.33,1.034,.015,.46,.082,.26,gold,-.15);
    oval(1.76,1.32,.05,.16,.14,.26,light);
    oval(1.79,1.34,.282,.078,.044,.035,dark,.41);
    for(const x of [1.2,1.59])spike([[x,1.2,.25],[x+.015,1.07,.25],[x-.05,1,.25]],.055,0xfff4d7);
    for(let i=-1;i<=1;i++)plume([[1.04,1.18,.18],[1+i*.12,.9,.25],[1.16+i*.17,.69,.26],[1.02+i*.22,.45+.12*i,.16]],.075);
    for(const side of [-1,1]){
      oval(1.15,1.57,.383*side,.165,.088,.053,dark,-.38);
      oval(1.16,1.58,.421*side,.078,.062,.043,light);
      oval(1.19,1.57,.457*side,.033,.042,.016,0x170f09);
      plume([[1.4,1.5,.38*side],[1.14,1.74,.45*side],[.87,1.78,.49*side],[.48,2.02,.44*side]],.09,light);
      spike([[1.69,1.27,.27*side],[2.02,1.19,.5*side],[2.09,1.56,.51*side],[1.61,1.95,.46*side],[1.49,2.35,.3*side],[1.69,2.47,.14*side]],.026);
      spike([[1.57,1.26,.29*side],[1.83,.93,.38*side],[2.18,.9,.4*side],[2.32,.67,0]],.023);
    }
  });
}

function phoenix(group){
  sculpture(group,2,(sweep,oval,plume,spike)=>{
    for(let i=-4;i<=4;i++){
      const d=i/4, z=-.04*i;
      const x=-.52+d*1.35, y=-2.93+.59*d*d+.24*sin(i*1.46);
      const path=[[.35,.12,z],[1.01+d*.51,-.54+.25*d,z],[.58+d*.9,-1.1+.23*d,z],
        [x+.35,y+.9,z],[x,y+.3,z],[x+.16+d*.18,y,z],[x+.64+d*.28,y-.23+.33*d,z],
        [x+1.02+.26*sin(i),y-.12+.46*d+.16*cos(i),z]];
      sweep(path,t=>.109*Math.pow(sin(t*PI),.72),i%2===0?gold:amber,.47,52);
      sweep(path.map(([a,b,c])=>[a,b,c+.043]),t=>.013*(1-t*t),light,.8,42);
      if(i%2===0){
        oval(x+.16+d*.18,y,z+.048,.166,.081,.038,light,-.62+d*.22);
        oval(x+.16+d*.18,y,z+.079,.11,.048,.026,jade,-.62+d*.22);
      }
    }
    oval(.13,.4,0,.79,.422,.39,gold,-.66);
    oval(-.28,.56,.04,.42,.36,.34,gold,-.68);
    sweep([[-.04,.46,0],[-.46,.64,.02],[-.58,.88,.02],[-.58,1.39,.07],[-.92,1.64,.13],[-1.18,1.63,.1]],t=>.28-.165*t,light);
    oval(-1.14,1.63,.12,.32,.214,.24,gold,.11);
    plume([[-1.22,1.64,.14],[-1.44,1.6,.15],[-1.63,1.52,.18],[-1.79,1.38,.12]],.083,light);
    for(const side of [-1,1]){
      oval(-1.22,1.675,.12+.204*side,.112,.044,.038,dark,.29);
      oval(-1.246,1.685,.12+.24*side,.021,.018,.012,light);
    }
    for(let i=0;i<6;i++){
      const h=i*.135;
      const tip=[.14-.14*i,1.96+h,0];
      plume([[-1.2,1.74,.03],[-.78,1.84+h*.48,0],[-.2-.126*i,1.76+h,0],tip],.048,i%2?gold:light);
      oval(...tip,.055,.089,.04);
    }
    for(let j=0;j<7;j++) plume([[-.7+j*.04,1.24,.14],[-.65+j*.04,.98,.21],[-.55+j*.05,.66,.32],[-.21+j*.06,.28,.35]],.063,j%2?gold:light);
    for(let j=0;j<8;j++) plume([[-.33,.65,.36],[-.24+j*.053,.4,.39],[-.04+j*.063,.24,.43],[.31+j*.066,.02+j*.04,.37]],.054,j%2?gold:light);
  });
  return [1,-1].map(side=>{
    const wing=sculpture(group,0,(sweep,oval,plume,spike)=>{
      for(let row=0;row<3;row++){
        const count=[16,15,12][row];
        for(let i=0;i<count;i++){
          const u=i/(count-1), a=1.04-u*1.63, r=(3.08-1.5*u)*(1-row*.267);
          const endX=r*cos(a),endY=r*sin(a),z=.115*row+.012*i;
          const path=[[0,0,z],[endX*.38,endY*.25-.05,z+.06],[endX*.82,endY*.66,z+.13],[endX,endY,z]];
          plume(path,.168-row*.027,side<0?amber:(i+row)%3?gold:light,.46);
          if(side>0) sweep(path.map(([x,y,z])=>[x,y,z+.055]),u=>.015*sin(u*PI),amber,.6,12,5);
        }
      }
    });
    wing.position.set(-.09,.49,.26*side);
    wing.scale.set(side===1?.98:.77,side===1?1:.74,side);
    return wing;
  });
}

export function mount(stage,reduced,progress,visible){
  const canvas=stage.querySelector('canvas');
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
  if(!gl) return;
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(42,1,.1,100);
  const left=new T.Group(),right=new T.Group();
  scene.add(left,right);
  dragon(left);
  const wings=phoenix(right);
  let span, s, y, center, frame, last=0;
  let mx=0,my=0,x=0,b=0;
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(2300000/(w*h))));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.position.z=5/Math.tan(camera.fov*PI/360);
    camera.updateProjectionMatrix();
    span=10*w/h;
    const tall=w/h<=1;
    s=tall?Math.min(h<700?.33:.38,span*.087):Math.min(1.02,span*.062);
    y=tall?(h<700?2.64:2.81):.29;
    center=tall?Math.min(span*.247,1.32):span*.313;
    left.scale.setScalar(s);
    right.scale.setScalar(s);
  }
  function draw(now){
    frame=requestAnimationFrame(draw);
    if(now-last < (progress>0 ? 15 : 30)) return;
    last=now;
    const t=now*.001;
    x+=(mx-x)*.08; b+=(my-b)*.08;
    for(const [i,g] of [left,right].entries()){
      const side=i?1:-1;
      g.position.set(side*(center+progress*span*.35)+x*.15,y+s*.085*sin(t*1.3+side)+progress*1.35+b*.1,progress*3.6);
      g.rotation.set(.06*sin(t)+b*.13,x*.18-side*(.14+.105*sin(.77*t)+progress*.56),side*(.04*cos(t)+progress*.32));
      for(const mesh of g.children)mesh.material.uniforms.clock.value=t;
    }
    wings[0].rotation.set(-.15+.44*sin(t*1.66),.22*cos(t*1.66),.12*sin(t*1.66));
    wings[1].rotation.set(.16-.49*sin(t*1.66),.28,.86+.13*sin(t*1.66+.7));
    renderer.render(scene,camera);
    if (!gl.isContextLost()) stage.classList.add('rendered');
  }
  function sync(){
    const active=visible && progress<.98 && !document.hidden && !reduced.matches && !gl.isContextLost();
    stage.classList.toggle('paused',!active);
    if (active) {
      if (!frame) frame=requestAnimationFrame(draw);
    } else {
      cancelAnimationFrame(frame);
      frame=0;
      if (gl.isContextLost() || reduced.matches) stage.classList.remove('rendered');
    }
  }
  stage.addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5; my=e.clientY/innerHeight-.5});
  canvas.addEventListener('webglcontextlost',sync);
  canvas.addEventListener('webglcontextrestored',sync);
  new ResizeObserver(resize).observe(stage);
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  resize();
  sync();
  return (p,onScreen=visible)=>{
    const wasActive=progress<.98 && visible;
    progress=p;
    visible=onScreen;
    if(wasActive!==(progress<.98 && visible)) sync();
  };
}
