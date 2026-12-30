// Ported directly from ameyheg/Margao360 (scene/scene.js lines 9486-9640).
// Wind-animated instanced branching rain/avenue trees with blossoms & arching coconut palms.
export function createMargaoTrees(THREE, layer) {
  const { PI, sin, cos } = Math;
  let seed = 4219;

  const varied=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const V=(...p)=>new THREE.Vector3(...p);
  const wind={value:0};
  const detailed=new Map(), cache=new Map();
  const leafMat=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.89,vertexColors:true});
  leafMat.onBeforeCompile=s=>{
    s.uniforms.breeze=wind;
    s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 branch = instanceMatrix[3].xyz;
        float pulse = sin(1.65*breeze+branch.x*.38+branch.z*.21);
        float gust = sin(2.13*breeze+branch.z*.71+position.y*.57);
        transformed.x += (.024*pulse+.014*gust)*smoothstep(.0,1.0,length(position));
        transformed.y += .017*sin(position.x*4.+gust+2.34*breeze)*length(position.xz);
      #endif`);
  };
  leafMat.customProgramCacheKey=()=> 'margaoFoliage';
  const plainDetail=new THREE.MeshStandardMaterial({roughness:.79});
  const decoGeo={
    block:new THREE.BoxGeometry(1,1,1),
    post:new THREE.CylinderGeometry(1,1,1,8),
    bough:new THREE.CylinderGeometry(.68,1,1,7),
    bud:new THREE.IcosahedronGeometry(1,0),
    bush:new THREE.IcosahedronGeometry(1,1),
    rim:new THREE.TorusGeometry(1,.064,5,24).rotateX(PI/2),
    cone:new THREE.CylinderGeometry(1,.69,1,10)
  };
  const comp=new THREE.Object3D(),downUp=V(0,1,0),dir=V(0,0,0);
  // The instance transforms are relative to the mapped layer, before its X flip.
  function detail(parent,key,c,x,y,z,w,h,d,ry=0,rx=0,rz=0,quat=null){
    comp.position.set(x,y,z);comp.scale.set(w,h,d);
    if(quat)comp.quaternion.copy(quat);else comp.rotation.set(rx,ry,rz,'YXZ');
    comp.updateMatrix();const matrix=comp.matrix.clone();
    if(parent&&parent!==layer){
      if(!cache.has(parent)){
        parent.updateWorldMatrix(true,false);
        cache.set(parent,parent.matrixWorld.clone());
      }
      matrix.premultiply(cache.get(parent));
    }
    const tile=key+'|'+Math.floor(matrix.elements[12]/72)+'|'+Math.floor(matrix.elements[14]/68);
    if(!detailed.has(tile))detailed.set(tile,[]);
    detailed.get(tile).push([matrix,c]);
  }
  const trimBox=(p,...args)=>detail(p,'block',...args);
  const axisQuaternion=new THREE.Quaternion();
  function twig(p,a,b,r,c,key='post'){
    dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const length=dir.length();if(length<.0001)return;
    axisQuaternion.setFromUnitVectors(downUp,dir.normalize());
    detail(p,key,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,length,r,0,0,0,axisQuaternion);
  }
  function finishDetails(){
    const tint=new THREE.Color();
    for(const [tile,items] of detailed){
      const key=tile.split('|')[0];
      const leafy=/^foliage|^frond/.test(key);
      const inst=new THREE.InstancedMesh(decoGeo[key],leafy?leafMat:plainDetail,items.length);
      inst.name='Mapusa · '+key;
      items.forEach(([m,c],i)=>{inst.setMatrixAt(i,m);inst.setColorAt(i,tint.set(c));});
      inst.castShadow=['bough','bush','frond','block','post','cone'].includes(key);
      inst.receiveShadow=true;
      layer.add(inst);
    }
    detailed.clear();cache.clear();
  }
  function botanicalMesh(build){
    const pos=[],rgb=[];
    const tri=(a,b,c,shade)=>{pos.push(...a,...b,...c);for(let i=0;i<3;i++)rgb.push(shade,shade,shade);};
    build(tri);
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));g.computeVertexNormals();return g;
  }
  // Drooping leaf sprays follow the outside of an irregular crown.
  for(let species=0;species<3;species++){
    decoGeo['foliage'+species]=botanicalMesh(tri=>{
      for(let k=0;k<143;k++){
        const a=2.39996*k,b=2*varied()-1,r=Math.sqrt(1-b*b)*(.68+.31*varied());
        const x=cos(a)*r,z=sin(a)*r,y=b*.84;
        const L=.155+varied()*.19,W=.057+.089*varied();
        const heel=[x*.85,y*.82,z*.85],tip=[x+cos(a)*L,y-.17+varied()*.30,z+sin(a)*L];
        const tone=(.86+varied()*.45)*(1+.32*b);
        for(const s of [-1,1]){
          const out=[x+cos(a)*L*.38+s*W*sin(a),y+.05,z+sin(a)*L*.38-s*W*cos(a)];
          tri(heel,out,tip,tone*(s<0?.72:1));
        }
      }
    });
  }
  const treeTones=[['#294c36','#477437','#658a42'],['#284c3f','#337454','#589251'],['#3e5c2e','#6d8937','#93a544'],['#274e39','#417635','#6b9346']];
  function avenueTree(x,z,h,i,yb=0){
    const kind=i%4,colors=treeTones[kind],breadth=h*(kind===2?.45:.377);
    const trunk=h*(.033+varied()*.011),slope=varied()-.5;
    const bark=['#70553d','#856746','#63513f','#785b43'][kind];
    const base=[x,yb+.04,z],fork=[x+slope,yb+.41*h,z+slope*.5];
    twig(null,base,fork,trunk,bark,'bough');
    for(let j=0;j<6;j++){
      const a=j*1.047;
      twig(null,[x,yb+.79,z],[x+.77*cos(a),yb+.05,z+.74*sin(a)],trunk*.51,bark,'bough');
    }
    const spray=(cx,cy,cz,size,level)=>{
      const v=kind===2?.44:.65,tilt=varied()*PI,sag=varied()*.34-.17;
      detail(null,'bush',colors[level===2?1:0],cx,cy,cz,size*.835,size*v*.81,size*.777,tilt,sag);
      detail(null,'foliage'+(i%3),colors[level],cx,cy+.035,cz,size,size*v,size*.91,tilt,sag);
      if((i%6===1||i%9===3)&&level!==0){
        for(let k=0;k<10;k++){
          const a=2*PI*varied(),rr=size*(.74+.31*varied());
          const q=.094+.125*varied();
          detail(null,'bud',i%6===1?(k%3?'#ea5931':'#ed8941'):(k%3?'#c04475':'#fb98a1'),cx+rr*cos(a),cy+size*(varied()*.39-.02),cz+rr*sin(a),q*1.4,q*.68,q*1.31);
        }
      }
    };
    for(let j=0;j<7;j++){
      const a=j*2.4+i*.87,rad=breadth*(.41+varied()*.27),up=h*(.68+varied()*.19);
      const joint=[fork[0]+rad*.53*cos(a),yb+up*.758,fork[2]+rad*.52*sin(a)];
      const tip=[x+rad*cos(a),yb+up,z+rad*sin(a)];
      twig(null,fork,joint,trunk*.56,bark,'bough');twig(null,joint,tip,trunk*.36,bark,'bough');
      const end=[tip[0]-.32*rad*sin(a),yb+up+.13*h,tip[2]+rad*.32*cos(a)];
      twig(null,joint,end,trunk*.19,bark,'bough');
      spray(...tip,breadth*(.43+.22*varied()),j%2);
      spray(...end,breadth*(.41+.18*varied()),j%3?1:2);
    }
    spray(x+slope,yb+1.018*h,z,breadth*.68,2);
  }
  decoGeo.frond=botanicalMesh(tri=>{
    for(let k=0;k<20;k++){
      const a=k/20,b=a+.05;
      const point=t=>[t,1.04*t-1.426*t*t,0];
      const p=point(a),q=point(b);
      tri(p,q,[a,p[1]+.019,0],1.33);tri(q,[b,q[1]+.014,0],[a,p[1]+.019,0],1.16);
      const width=.025+.162*Math.pow(sin(PI*(.045+a*.94)),.64);
      for(const s of [-1,1]){
        const tip=[a+.093+.03*varied(),p[1]-.12*varied()-.063,s*width];
        const edge=[b-.007,q[1]-.015,0],fold=[a+.08,p[1]+.011,s*width*.62];
        tri(p,fold,tip,1.07);tri(edge,tip,fold,.79);tri(p,edge,fold,1.21);
      }
    }
  });
  function palm(x,z,h,yb=0){
    const angle=varied()*6.28;
    const bend=t=>[x+.67*sin(angle)*t*t,yb+h*t,z+.63*cos(angle)*t*t];
    for(let k=0;k<12;k++){
      const r=.165-.047*k/12;
      twig(null,bend(k/12),bend((k+1)/12),r,k%2?'#93795a':'#a38a66');
      twig(null,bend(k/12),bend((k+.064)/12),r+.009,'#63523e');
    }
    const [cx,y,cz]=bend(1);
    for(let j=0;j<15;j++){
      const az=angle+2.4*j,len=h*(.29+.095*varied());
      detail(null,'frond',['#466a2e','#618a39','#87a439'][Math.floor(j/5)],cx,y,cz,len,len,len,az,0,-.347+.082*j);
    }
    for(let i=0;i<9;i++)detail(null,'bud',i%3?'#93a33d':'#967134',cx+.208*cos(2.41*i),y-.16-.28*varied(),cz+.22*sin(2.41*i),.132,.18,.132);
  }

  return { avenueTree, palm, finishDetails, wind };
}
