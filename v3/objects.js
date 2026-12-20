import * as T from '../v2/vendor.js';

function renderer(canvas) {
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
  if (!context) return;
  const gl=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  gl.setPixelRatio(Math.min(devicePixelRatio,canvas.id ? 1.25 : 2));
  return gl;
}

// Revolve a softened gold band around the Z axis.
export function bands(canvas) {
  const gl=renderer(canvas);
  if (!gl) return;
  const camera=new T.PerspectiveCamera(32,2,.1,20);
  camera.position.z=5;
  const scene=new T.Scene(), geometry=new T.BufferGeometry();
  const vertices=[], faces=[];
  for(let i=0;i<=112;i++){
    const a=i*Math.PI/56;
    for(let j=0;j<24;j++){
      const b=j*Math.PI/12, r=1+.083*Math.cos(b);
      vertices.push(r*Math.cos(a),r*Math.sin(a),.146*Math.sin(b));
      if(i){
        const k=i*24+j, n=i*24+(j+1)%24;
        faces.push(k-24,k,n,n,n-24,k-24);
      }
    }
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const metal=new T.ShaderMaterial({
    vertexShader:`
      varying vec3 normalEye, eye;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        normalEye=normalMatrix*normal;
        eye=p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 normalEye, eye;
      void main(){
        vec3 r=reflect(normalize(eye),normalize(normalEye));
        float key=dot(r,normalize(vec3(-.7,1.,.35)));
        float stripe=pow(abs(sin(key*5.+.6)),8.);
        float light=.45+.38*r.y+.35*stripe;
        vec3 gold=mix(vec3(.31,.14,.036),vec3(1.24,.91,.43),light);
        gl_FragColor=vec4(gold+vec3(.56,.63,.7)*stripe*stripe,1.);
      }`
  });
  const left=new T.Mesh(geometry,metal), right=new T.Mesh(geometry,metal);
  scene.add(left,right);
  let last=1;
  function render(p){
    last=p;
    const d=1-p;
    left.position.x=-.65-d*.86;
    right.position.x=.65+d*.86;
    left.rotation.set(.48+d*1.9,.44+d*1.6,.2);
    right.rotation.set(-.48-d*1.9,-.42-d*1.6,-.2);
    gl.render(scene,camera);
  }
  new ResizeObserver(()=>{
    gl.setSize(canvas.clientWidth,canvas.clientHeight,false);
    render(last);
  }).observe(canvas);
  return render;
}

export function petals(canvas,reduced) {
  const gl=renderer(canvas);
  if(!gl) return;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(45,1,.1,24);
  camera.position.z=10;
  const geometry=new T.BufferGeometry();
  const vertices=[0,0,0],faces=[];
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    vertices.push(Math.cos(a)*(.64+.2*Math.sin(a)),Math.sin(a),.3+.17*Math.cos(a*2));
    faces.push(0,i+1,1+(i+1)%16);
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const silk=new T.ShaderMaterial({
    side:T.DoubleSide, transparent:true, depthWrite:false,
    vertexShader:`
      varying float light;
      void main(){
        light=abs(dot(normalMatrix*normal,normalize(vec3(.4,1.,.7))));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying float light;
      void main(){gl_FragColor=vec4(1.,.76+.23*light,.48+.39*light,.3+.5*light);}`
  });
  const leaves=Array.from({length:innerWidth<700?13:24},(_,i)=>{
    const leaf=new T.Mesh(geometry,silk);
    leaf.scale.setScalar(.03+(i%5)*.012);
    scene.add(leaf);
    return leaf;
  });
  new ResizeObserver(()=>{
    gl.setSize(canvas.clientWidth,canvas.clientHeight,false);
    camera.aspect=canvas.clientWidth/canvas.clientHeight;
    camera.updateProjectionMatrix();
  }).observe(canvas);
  let frame=0,last=0;
  function draw(now){
    frame=requestAnimationFrame(draw);
    if(now-last<30) return;
    last=now;
    const t=now*.001;
    leaves.forEach((leaf,i)=>{
      const z=(i%7)-3, span=(10-z)*.9;
      const phase=(t*(.046+i%4*.009)+i*.618+scrollY*.00023)%1;
      leaf.position.set((Math.sin(i*33.2)*.46+.055*Math.sin(t*.8+i))*span*camera.aspect,(.5-phase)*span,z);
      leaf.rotation.set(t*.86+i,t*1.05+i*.6,t*.7+i*3);
    });
    gl.render(scene,camera);
  }
  function sync(){
    cancelAnimationFrame(frame);
    if(!document.hidden&&!reduced.matches) frame=requestAnimationFrame(draw);
  }
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  sync();
}
