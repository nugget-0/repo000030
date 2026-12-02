/* NuggetModel loader — turns a Nugget Modeler .model.json into a three.js object.
   <script src="https://unpkg.com/three@0.128.0/build/three.min.js"></script>
   <script src="https://YOUR-SITE/nugget-loader.js"></script>
   const m = await NuggetModel.load('https://YOUR-SITE/api/model?id=1&key=...');
   scene.add(m.object); m.play('Fire'); ... in your loop: m.update(dt)
   With ES modules, pass THREE yourself: NuggetModel.load(url, THREE) / NuggetModel.build(json, THREE) */
(function (root) {
/* Nugget designs: surface patterns (wood, metal...) projected from 3 sides, so they work on any shape without UVs.
   NDesign.apply(material, 'wood', size, THREE) — size = how big the pattern is (1 = repeats every unit). */
const NDesign=(function(){
 const LIST={wood:'Wood',metal:'Brushed metal',carbon:'Carbon fiber',camo:'Camo',marble:'Marble',grunge:'Worn / dirty',speckle:'Speckled',scales:'Scales',bricks:'Bricks',stripes:'Stripes',checker:'Checker',dots:'Dots'};
 const S=256,cache={};
 const rng=seed=>()=>(seed=(seed*16807)%2147483647)/2147483647;
 function vn(f,seed){const r=rng(seed),g=[];for(let i=0;i<f*f;i++)g.push(r());
  return(x,y)=>{x*=f;y*=f;const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),G=(a,b)=>g[(((b%f)+f)%f)*f+(((a%f)+f)%f)];
   return G(xi,yi)*(1-u)*(1-v)+G(xi+1,yi)*u*(1-v)+G(xi,yi+1)*(1-u)*v+G(xi+1,yi+1)*u*v}}
 function fbm(seed,base,oct){const ns=[];for(let o=0;o<oct;o++)ns.push(vn(base<<o,seed+o*101));return(x,y)=>{let s=0,a=.5,t=0;for(const n of ns){s+=n(x,y)*a;t+=a;a*=.5}return s/t}}
 const fr=x=>x-Math.floor(x);
 const GEN={
  wood(){const w=fbm(7,4,4),g=fbm(9,8,3);return(x,y)=>{const ring=.5+.5*Math.sin((y*6+w(x,y)*2.2)*Math.PI*2);return .62+.3*Math.pow(ring,.7)+.22*(g(fr(x*2),fr(y*8))-.5)}},
  metal(){const n=vn(64,3),m=fbm(5,4,3);return(x,y)=>.86+.22*(n(fr(x*.25),y)-.5)+.12*(m(x,y)-.5)},
  carbon(){return(x,y)=>{const c=16,cx=Math.floor(x*c),cy=Math.floor(y*c),fx=fr(x*c),fy=fr(y*c),t=(cx+cy)%2?fx:fy;return .32+.55*Math.sin(t*Math.PI)+.12*((cx+cy)%2)}},
  camo(){const a=fbm(11,4,4),b=fbm(23,4,4);return(x,y)=>{const n=a(x,y),m=b(x,y);return n<.44?.5:m<.47?.78:n<.58?1.02:1.25}},
  marble(){const w=fbm(13,4,5);return(x,y)=>{const v=Math.abs(Math.sin((x*2+y*1+w(x,y)*3.5)*Math.PI));return 1.12-.5*Math.pow(1-v,10)-.08*w(x,y)}},
  grunge(){const a=fbm(17,4,5),b=fbm(29,8,3);return(x,y)=>{const n=a(x,y),s=b(x,y);return .92+.25*(n-.5)-(s>.6?(s-.6)*2.2:0)}},
  scales(){return(x,y)=>{const R=8,row=Math.floor(y*R),off=row%2?.5/R:0,cx=(Math.floor((x+off)*R)+.5)/R-off,dx=x-cx,dy=y-(row+1)/R,d=Math.hypot(dx,dy*1.2)*R;return d<.7?.75+.5*(1-d/.7)*(dy*R+1):.6}},
  bricks(){const n=fbm(41,8,3);return(x,y)=>{const rows=8,row=Math.floor(y*rows),off=row%2?.125:0,fx=fr((x+off)*4),fy=fr(y*rows),mor=fx<.04||fy<.08;return mor?.5:.92+.25*(n(x,y)-.5)}},
  stripes(){return(x,y)=>{const t=fr(x*8);return t<.5?1.1:.68}},
  checker(){return(x,y)=>((Math.floor(x*8)+Math.floor(y*8))%2)?.68:1.1},
  dots(){return(x,y)=>Math.hypot(fr(x*8)-.5,fr(y*8)-.5)<.28?.62:1.06}
 };
 function speckle(){const r=rng(37),n=vn(16,5),img=new Float32Array(S*S);for(let i=0;i<S*S;i++)img[i]=.95+.12*(n((i%S)/S,Math.floor(i/S)/S)-.5);
  for(let k=0;k<1400;k++){const x=Math.floor(r()*S),y=Math.floor(r()*S),v=r()<.5?.55:1.3,s=r()<.2?2:1;for(let a=0;a<s;a++)for(let b=0;b<s;b++)img[((y+b)%S)*S+(x+a)%S]=v}return img}
 function tex(d,T){if(cache[d])return cache[d];
  const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),im=g.createImageData(S,S);
  let F=null,arr=null;if(d==='speckle')arr=speckle();else F=GEN[d]();
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=y*S+x,v=Math.max(0,Math.min(1.5,arr?arr[i]:F(x/S,y/S)))/1.5*255;im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=v;im.data[i*4+3]=255}
  g.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return cache[d]=t}
 function apply(mat,d,size,T){
  T=T||(typeof THREE!=='undefined'?THREE:null);if(!mat||!T)return;
  const nd=mat.userData.nd,sc=1/Math.max(.01,+size||1);
  if(!d||!LIST[d]){if(nd){mat.userData.nd=null;mat.onBeforeCompile=()=>{};mat.customProgramCacheKey=()=>'';mat.needsUpdate=true}return}
  if(nd&&nd.d===d){nd.u.ndScale.value=sc;return}
  const u={ndMap:{value:tex(d,T)},ndScale:{value:sc}};mat.userData.nd={d,u};
  mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);
   sh.vertexShader='varying vec3 vNdP;\nvarying vec3 vNdN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvNdP=position;vNdN=normal;');
   sh.fragmentShader='uniform sampler2D ndMap;\nuniform float ndScale;\nvarying vec3 vNdP;\nvarying vec3 vNdN;\n'+sh.fragmentShader.replace('#include <color_fragment>',
    '#include <color_fragment>\n{vec3 w=pow(abs(normalize(vNdN)),vec3(4.0));w/=(w.x+w.y+w.z+1e-5);vec3 q=vNdP*ndScale;\nfloat t=texture2D(ndMap,q.zy).r*w.x+texture2D(ndMap,q.xz).r*w.y+texture2D(ndMap,q.xy).r*w.z;\ndiffuseColor.rgb*=t*1.5;}')};
  mat.customProgramCacheKey=()=>'nd_'+d;mat.needsUpdate=true;
 }
 return{LIST,apply};
})();
  root.NDesign = NDesign;
  function build(d, T) {
    T = T || root.THREE;
    if (!T) throw new Error('NuggetModel: three.js not found — load it first or pass THREE as the 2nd argument');
    if (typeof d === 'string') d = JSON.parse(d);
    const object = new T.Group(); object.name = d.name || 'model';
    const nodes = new Map(), parts = new Map(), groups = new Map();
    const place = (o, x) => {
      o.position.fromArray(x.pivot || [0, 0, 0]);
      const r = x.rotationRad || (x.rotation || [0, 0, 0]).map(a => a * Math.PI / 180);
      o.rotation.set(r[0], r[1], r[2]);
      o.scale.fromArray(x.scale || [1, 1, 1]);
      o.name = x.bindName || x.name || '';
      o.userData.label = x.label || x.name || '';
    };
    for (const g of d.groups || []) {
      const n = new T.Group(); place(n, g); nodes.set(g.id, n); groups.set(n.userData.label, n); groups.set(n.name, n);
      (g.parent != null && nodes.get(g.parent) || object).add(n);
    }
    for (const p of d.parts || []) {
      if (!p.positions) continue;
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(p.positions, 3));
      if (p.indices) geo.setIndex(p.indices);
      geo.computeVertexNormals();
      const mt = p.material || {}, col = new T.Color(mt.color || '#cccccc'), op = mt.opacity ?? 1, gl = mt.glow || 0;
      const mat = new T.MeshStandardMaterial({
        color: col, roughness: mt.roughness ?? 0.6, metalness: mt.metalness ?? 0,
        flatShading: mt.smooth === false, transparent: op < 1, opacity: op, side: T.DoubleSide,
        emissive: col.clone().multiplyScalar(gl)
      });
      if (mt.design) NDesign.apply(mat, mt.design, mt.designScale, T);
      const mesh = new T.Mesh(geo, mat); place(mesh, p);
      parts.set(mesh.userData.label, mesh); parts.set(mesh.name, mesh);
      (p.parent != null && nodes.get(p.parent) || object).add(mesh);
    }
    // attach points: empty markers (muzzle, hand...) that follow their group and animations
    const attach = new Map();
    for (const a of d.attachPoints || []) {
      const n = new T.Object3D(); place(n, a); attach.set(n.userData.label, n); attach.set(n.name, n);
      (a.parent != null && nodes.get(a.parent) || object).add(n);
    }
    const clips = (d.clips || []).map(c => { try { return T.AnimationClip.parse(c) } catch (e) { return null } }).filter(Boolean);
    const mixer = new T.AnimationMixer(object);
    let current = null;
    return {
      object, parts, groups, attach, clips, mixer,
      /** world position + forward direction of an attach point, e.g. model.point("Muzzle") */
      point(name) {
        const n = attach.get(name); if (!n) return null;
        n.updateWorldMatrix(true, false);
        const q = new T.Quaternion(); n.getWorldQuaternion(q);
        return { position: new T.Vector3().setFromMatrixPosition(n.matrixWorld), direction: new T.Vector3(0, 0, 1).applyQuaternion(q).normalize(), object: n };
      },
      /** names of the animations in the file */
      get animations() { return clips.map(c => c.name) },
      /** play an animation by name. opts: {loop:true|false, speed:1} */
      play(name, opts = {}) {
        const c = clips.find(c => c.name === name); if (!c) return null;
        if (current) current.stop();
        current = mixer.clipAction(c);
        current.setLoop(opts.loop === false ? T.LoopOnce : T.LoopRepeat, Infinity);
        current.clampWhenFinished = opts.loop === false;
        current.timeScale = opts.speed || 1;
        current.reset().play();
        return current;
      },
      stop() { if (current) current.stop(); current = null },
      /** call every frame with seconds since last frame */
      update(dt) { mixer.update(dt) }
    };
  }
  async function load(url, T) {
    const r = await fetch(url);
    if (!r.ok) throw new Error('NuggetModel: could not load ' + url + ' (' + r.status + ')');
    return build(await r.json(), T);
  }
  root.NuggetModel = { build, load };
})(typeof window !== 'undefined' ? window : globalThis);
