// Ported directly from ameyheg/Margao360 (scene/scene.js lines 9664-10359).
// Sculpted cars (hatch/sedan/suv), City/Retro/Roadster two-wheelers with helmeted riders,
// black-and-yellow auto-rickshaws, and detailed buses with seated drivers & passengers (GA03 Mapusa plates).
export function createMargaoVehicles(THREE, art) {
  const { PI, sin, cos, abs, max } = Math;
  const materials = new Map();
  const geometry = {
    box: new THREE.BoxGeometry(1, 1, 1),
    cylinder: new THREE.CylinderGeometry(1, 1, 1, 10),
    wheel: new THREE.CylinderGeometry(1, 1, 1, 16),
    axleRing: new THREE.TorusGeometry(1, 0.035, 5, 16),
    head: new THREE.SphereGeometry(1, 10, 7),
    leaves: new THREE.IcosahedronGeometry(1, 1)
  };
  function material(color, roughness = 0.86) {
    const key = color + ":" + roughness;
    if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, roughness }));
    return materials.get(key);
  }
  function part(parent, shape, mat, x, y, z, a, b, c) {
    const mesh = new THREE.Mesh(geometry[shape], typeof mat === "string" ? material(mat) : mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(a, b, c);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function linePart(parent, a, b, radius, color) {
    const v = new THREE.Vector3(...a);
    const w = new THREE.Vector3(...b);
    const direction = w.clone().sub(v);
    const mid = v.add(w).multiplyScalar(0.5);
    const piece = part(parent, "cylinder", color, mid.x, mid.y, mid.z, radius, direction.length(), radius);
    piece.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    return piece;
  }

  // Vehicle components are built in metres, facing +Z. Combine rigid trim and
  // paint into one indexed mesh, while wheels, glazing and lamps stay independent.
  const carbon='#202831',tyre='#21242a',satin='#b9c6cb',rubber='#151b21',alloy='#e1e7e6';
  const trimMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.39,metalness:.16});
  const windowMaterial=new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.386,
    roughness:.15,metalness:.18,side:THREE.DoubleSide,depthWrite:false});
  const lamps=new THREE.MeshStandardMaterial({color:'#f5f9ef',emissive:'#fff1ca',roughness:.18});
  const brakes=[];
  function vehicleLight(hour,wet){
    const night=Math.max(0,Math.min(1,Math.max(hour-17.35,7.35-hour)));
    lamps.emissiveIntensity=.12+night*2.3+(wet?.65:0);
    for(const lamp of brakes){
      lamp.base=.13+.70*night+(wet?.25:0);
      lamp.material.emissiveIntensity=lamp.base+(lamp.on?2.1:0);
    }
  }
  function brakeLight(){
    const light={base:.13,on:false,material:new THREE.MeshStandardMaterial({
      color:'#d31f2e',emissive:'#ff1320',emissiveIntensity:.13,roughness:.22})};
    brakes.push(light);
    return light;
  }
  const block=(g,c,...v)=>part(g,'box',c,...v);
  const round=(g,c,...v)=>part(g,'head',c,...v);
  const bar=(g,c,a,b,r)=>linePart(g,a,b,r,c);
  const sides=[-1,1];
  function bodywork(parent,key,label,build,surface=trimMaterial){
    const mesh=art.bake(parent,'traffic '+key,build);
    mesh.name=label;
    mesh.material=surface;
    mesh.receiveShadow=true;
    return mesh;
  }
  // Perimeter strips can follow a curved bonnet or the top of a wheel recess.
  function panels(g,c,vertices,indices,tints){
    const geom=new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.Float32BufferAttribute(vertices.flat(),3));
    geom.setIndex(indices);
    if(tints)geom.setAttribute('color',new THREE.Float32BufferAttribute(tints.flat(),3));
    geom.computeVertexNormals();
    return art.piece(g,geom,c,0,0,0);
  }
  function panel(g,c,points,normal,glass=false){
    const idx=[];
    const edge=(i)=>new THREE.Vector3(...points[i]).sub(new THREE.Vector3(...points[0]));
    const flip=edge(1).cross(edge(2)).dot(new THREE.Vector3(...normal))<0;
    for(let i=1;i<points.length-1;i++)idx.push(0,flip?i+1:i,flip?i:i+1);
    const bottom=Math.min(...points.map(p=>p[1])),top=Math.max(...points.map(p=>p[1]));
    const tones=glass?points.map(p=>{
      const t=(p[1]-bottom)/(top-bottom||1);
      return [.07+.39*t,.16+.50*t,.23+.52*t];
    }):null;
    return panels(g,c,points,idx,tones);
  }
  function frame(g,c,pts,r){
    for(let i=1;i<pts.length;i++)bar(g,c,pts[i-1],pts[i],r);
  }
  function hull(g,c,rows){
    // Sections run from the tail to the nose. Each section has a lower lip,
    // a shoulder and a gently domed centre line.
    const vertices=[],idx=[],n=12;
    for(const [i,[z,w,low,h,top=w*.91]] of rows.entries()){
      const d=Math.min(.07,(h-low)*.24);
      vertices.push([-w*.88,low,z],[w*.88,low,z],[w*.98,low+d*.38,z],
        [w,low+d,z],[w,h-d,z],[(w+top)*.5,h-d*.23,z],[top,h,z],
        [0,h+d*.25,z],[-top,h,z],[-(w+top)*.5,h-d*.23,z],[-w,h-d,z],[-w,low+d,z]);
      if(i)for(let k=0;k<n;k++){
        const a=(i-1)*n+k,b=(i-1)*n+(k+1)%n;
        idx.push(a,b,b+n,a,b+n,a+n);
      }
    }
    const end=(rows.length-1)*n;
    for(let i=1;i<n-1;i++)idx.push(0,i+1,i,end,end+i,end+i+1);
    panels(g,c,vertices,idx);
  }
  // Wheel cross section revolved around the axle, including rounded tread
  // shoulders, an open centre and the machined edge of the rim.
  function latheX(g,c,x,y,z,profile,count=24){
    const v=[],ix=[],n=profile.length;
    for(let j=0;j<count;j++){
      const a=j*2*PI/count;
      for(let k=0;k<n;k++){
        const [offset,r]=profile[k];
        v.push([x+offset,y+cos(a)*r,z+sin(a)*r]);
        const p=j*n+k,q=((j+1)%count)*n+k;
        if(k)ix.push(p-1,q-1,p,p,q-1,q);
      }
    }
    panels(g,c,v,ix);
  }
  function axle(g,c,x,y,z,r,w){
    const disk=part(g,'wheel',c,x,y,z,r,w,r);disk.rotation.z=PI/2;
    return disk;
  }
  function wheel(parent,x,y,z,r,w,pattern=0){
    const steer=art.group(parent,x,y,z),spin=art.group(steer);
    spin.name='Detailed vehicle wheel';
    const slim=w<.16,heavy=w>.235,h=w*.5,hub=slim?.74:.66;
    bodywork(spin,'wheel '+[r,w,pattern,Math.sign(x)],'Alloy rim and tyre',g=>{
      latheX(g,tyre,0,0,0,[[-h*.82,hub*r],[-h,.81*r],[-h*.96,.9*r],[-h*.68,.977*r],
        [-h*.42,r],[h*.42,r],[h*.68,.977*r],[h*.96,.90*r],[h,.81*r],[h*.82,hub*r],[h*.82,hub*r-.012],[-h*.82,hub*r-.012],[-h*.82,hub*r]]);
      latheX(g,carbon,0,0,0,[[-h*.91,hub*r-.018],[-h*.91,hub*r],[h*.91,hub*r],[h*.91,hub*r-.018],[-h*.91,hub*r-.018]]);
      if(!slim)axle(g,'#393e44',0,0,0,r*.625,.038);
      axle(g,'#777f82',0,0,0,r*(slim?.405:.47),.041);
      const teeth=heavy?8:pattern===1?6:5;
      for(const side of x===0?sides:[Math.sign(x)]){
        const dx=h*.94*side;
        latheX(g,satin,dx,0,0,[[-.007,hub*r-.012],[-.007,hub*r+.002],[.007,hub*r+.002],[.007,hub*r-.012],[-.007,hub*r-.012]]);
        for(let j=0;j<teeth;j++){
          const a=2*PI*j/teeth;
          for(const f of (slim||heavy?[1]:sides)){
            const angle=a+f*.124;
            const blade=block(g,slim?'#a5afb1':alloy,dx*.92,r*.39*cos(angle),r*.39*sin(angle),
              .021,r*(slim?.70:.57),r*(heavy?.124:slim?.09:.069));
            blade.rotation.x=angle+f*.132;
          }
        }
        axle(g,satin,dx*.83,0,0,r*.193,.036);
        axle(g,carbon,dx*1.04,0,0,r*.103,.018);
        if(!slim)for(let j=0;j<5;j++)axle(g,'#616870',dx*1.08,.145*r*cos(1.257*j),.145*r*sin(1.257*j),r*.027,.012);
      }
    });
    return spin;
  }
  // Vector lettering is part of the mesh so the route boards and plates stay
  // readable at street level. The street layer is reflected in X in the town scene.
  const typeBits={
    S:'74717',Y:'55222',J:'11152',U:'55557',W:'55775',E:'74747',L:'44447',F:'74744',N:'57755',C:'74447',I:'72227','.':'00002',
    '0':'75557','1':'26227','2':'71747','3':'71717','4':'55711','5':'74717','6':'74757','7':'71122','8':'75757','9':'75717',
    A:'25755',G:'34453',M:'57755',R:'65655',O:'25552',K:'55655',X:'55255',D:'65556',T:'72222',B:'65656',P:'65644',' ':'00000'
  };
  function lettering(g,c,text,x,y,z,width,height,dir){
    const dx=width/(text.length*4-1),dy=height/5,pts=[],idx=[];
    [...text].forEach((ch,i)=>{
      const rows=typeBits[ch];
      for(let j=0;j<5;j++)for(let k=0;k<3;k++){
        if(!(Number(rows[j])&(4>>k)))continue;
        const x0=x+dir*(width/2-(4*i+k)*dx),x1=x0-dir*dx;
        const y0=y+height/2-j*dy,y1=y0-dy;
        const a=pts.length;
        pts.push([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]);
        idx.push(a,a+1,a+2,a,a+2,a+3);
      }
    });
    panels(g,c,pts,idx);
  }
  let plateNo=0;
  // Only Margao's own code can be read: GA08, and GA02 on older vehicles.
  // The rest is a smudge, like a plate blurred
  // in a photograph. No number exists behind it, so it cannot belong to a real owner.
  const smudgeRows=[[1,1,1,1,1,1,1,1,1,1,1,1,1,1],[1,.62,.40,.50,.55,.36,.52,.60,.42,.40,.58,.44,.52,1],
    [1,.50,.30,.42,.44,.28,.40,.52,.30,.34,.46,.28,.40,1],[1,.60,.44,.46,.58,.42,.46,.56,.44,.38,.54,.42,.56,1],[1,1,1,1,1,1,1,1,1,1,1,1,1,1]];
  function smudge(g,c,x,y,z,width,height,dir){
    const pts=[],idx=[],tones=[],n=smudgeRows[0].length,m=smudgeRows.length;
    for(let j=0;j<m;j++)for(let k=0;k<n;k++){
      pts.push([x+dir*width*(.5-k/(n-1)),y+height*(.5-j/(m-1)),z]);tones.push(Array(3).fill(smudgeRows[j][k]**1.6));
      if(j&&k){const a=(j-1)*n+k-1;idx.push(a,a+1,a+n+1,a,a+n+1,a+n);}
    }
    panels(g,c,pts,idx,tones);
  }
  const plateCodes=['GA03','GA03','GA01','GA03','GA03','GA03','GA03'];
  function plate(g,dir,y,z,code,commercial=false,w=.46){
    const h=w*.247;
    block(g,rubber,0,y,z,w+.017,h+.016,.025);
    block(g,commercial?'#ffbc30':'#f6f4df',0,y,z+dir*.014,w,h,.01);
    block(g,'#285e99',dir*w*.454,y,z+dir*.021,w*.055,h*.97,.004);
    lettering(g,'#192128',code,dir*w*.205,y,z+dir*.023,w*.38,h*.66,dir);
    smudge(g,commercial?'#ffbc30':'#f6f4df',-dir*w*.228,y,z+dir*.0225,w*.47,h*.86,dir);
  }
  function arch(g,c,side,x,y,z,r,width){
    const v=[],idx=[];
    for(let i=0;i<=18;i++){
      const a=i*PI/18;
      for(const s of [r,r+width])v.push([side*x,y+sin(a)*s,z+cos(a)*s]);
      const k=i*2;
      if(i)idx.push(...(side>0?[k-2,k,k-1,k,k+1,k-1]:[k-2,k-1,k,k,k-1,k+1]));
    }
    panels(g,c,v,idx);
  }
  function lampPair(g,mat,x,y,z,w,h){
    for(const side of sides)block(g,mat,side*x,y,z,w,h,.021);
  }

  // Static contact stays beneath feet and wheels in shade or at night.
  const contactPixels=new Uint8Array(64*64*4);
  for(let i=0;i<4096;i++){
    const radius=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32;
    const alpha=1-THREE.MathUtils.smoothstep(radius,.23,.99);
    contactPixels.set([255,255,255,Math.round(255*alpha)],4*i);
  }
  const contactMap=new THREE.DataTexture(contactPixels,64,64);
  contactMap.magFilter=contactMap.minFilter=THREE.LinearFilter;contactMap.needsUpdate=true;
  const contact=new THREE.MeshBasicMaterial({map:contactMap,color:"#161c21",opacity:.43,transparent:true,
    depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const contactCircle=new THREE.CircleGeometry(1,20);
  contactCircle.rotateX(-PI/2);
  function contactShadow(parent,x,z,sx,sz,y=.012) {
    const mesh=new THREE.Mesh(contactCircle,contact);
    mesh.position.set(x,y,z);
    mesh.scale.set(sx*1.37,1,sz*1.33);
    parent.add(mesh);
    return mesh;
  }

  function seatedDriver(g,style,x,y,z,scale=1,reach=.36){
    const driver=art.actor(g,style),p=driver.root;
    p.name='Seated driver';
    p.position.set(x,y-.934*scale,z);p.scale.setScalar(scale);
    for(let i=0;i<2;i++){
      const {leg,lower,shoe}=driver.legs[i];
      leg.rotation.x=-1.35;lower.rotation.x=1.6;shoe.rotation.x=-.25;
      const sign=i?1:-1;
      art.reach(driver.arms[i],sign,.154*sign,1.153,reach);
    }
    return driver;
  }
  function makeCar(color,type,parked=false){
    const root=new THREE.Group();
    const high=type==='suv',long=type==='sedan',short=type==='hatch';
    root.name=high?'Compact crossover':long?'Four-door sedan':'City hatchback';
    const code=plateCodes[plateNo++%plateCodes.length],nose=high?2.14:long?2.225:1.93,tail=long?-2.245:high?-2.09:-1.89;
    const w=high?.909:long?.871:.803,r=high?.349:long?.315:.297;
    const wheelbase=high?1.31:long?1.334:1.206;
    const top=high?1.708:long?1.446:1.509,belt=high?1.051:long?.914:.922;
    const h=high?.897:long?.744:.787,edge=high?.274:.213;
    const a=long?1.162:high?1.018:1.053,b=long?-1.688:tail+.104;
    const roofA=long?.21:high?.411:.195,roofB=long?-.902:high?-1.594:-1.264;
    const tw=w-.174,bw=w-.073;
    const baseColor=new THREE.Color(color);
    const shade='#'+baseColor.clone().multiplyScalar(.47).getHexString();
    const highlight='#'+baseColor.clone().lerp(new THREE.Color('#ffffff'),.19).getHexString();
    const wheels=[],light=parked?null:brakeLight();
    contactShadow(root,0,-.012,w+.126,nose+.095);
    for(const s of sides)for(const j of sides)wheels.push(wheel(root,(w-.114)*s,r,wheelbase*j,r,.202,long?1:0));
    const front=[[-bw,belt,a],[bw,belt,a],[tw,top-.054,roofA],[-tw,top-.054,roofA]];
    const back=[[-bw,belt,b],[bw,belt,b],[tw,top-.054,roofB],[-tw,top-.054,roofB]];
    const contourAt=(s,z,y)=>[s*(bw-(y-belt)*.101/(top-.054-belt)),y,z];
    const sideWindow=s=>[front[s===1?1:0],front[s===1?2:3],back[s===1?2:3],back[s===1?1:0]];
    bodywork(root,'car '+type+color+code,'Sculpted '+type+' body and interior',g=>{
      const rows=[[tail,w-.118,edge+.048,belt-.10],[tail+.068,w-.046,edge,belt-.05],[tail+.194,w-.008,edge,belt-.014]];
      const clearance=r+.042;
      for(const j of sides){
        const z=wheelbase*j;
        const y=q=>belt-.013-Math.max(0,q-.60)*(belt-h-.015)/(nose-.60);
        rows.push([z-clearance-.043,w,edge,y(z-clearance-.043)]);
        for(let k=0;k<=14;k++){
          const u=PI*(1-k/14),uZ=z+clearance*cos(u);
          rows.push([uZ,w,r+clearance*sin(u),y(uZ)]);
        }
        rows.push([z+clearance+.043,w,edge,y(z+clearance+.043)]);
      }
      rows.push([nose-.149,w-.013,edge,h+.015],[nose-.055,w-.054,edge,h],[nose,w-.105,edge+.054,h-.047]);
      hull(g,color,rows);
      block(g,rubber,0,.308,0,w*1.58,.15,3.49);
      hull(g,high?carbon:color,[[roofB-.087,tw-.092,top-.07,top-.036],[roofB+.024,tw+.023,top-.072,top-.005],
        [-.45,tw+.042,top-.052,top+.009],[roofA-.082,tw+.018,top-.06,top],[roofA+.063,tw-.037,top-.077,top-.036]]);
      // Glasshouse, shoulder crease, rocker, door shuts and handles.
      for(const s of sides){
        const path=sideWindow(s);
        frame(g,high?carbon:color,path,.048);
        frame(g,carbon,[path[3],path[0]],.036);
        const c=long?-.203:-.147;
        bar(g,carbon,contourAt(s,c,belt),contourAt(s,c-.083,top-.055),.049);
        bar(g,carbon,contourAt(s,roofB+.01,belt),contourAt(s,roofB+.142,top-.05),.032);
        panel(g,high?carbon:color,[path[3],path[2],contourAt(s,roofB+.088,belt)], [s,0,0]);
        bar(g,alloy,[s*(bw+.03),belt-.009,b+.067],[s*(bw+.03),belt-.009,a],.012);
        const sideX=w+.001;
        bar(g,shade,[s*sideX,edge+.052,-.785],[s*sideX,belt-.083,-1.053],.008);
        for(const z of [c,.786]){
          bar(g,shade,[s*sideX,edge+.052,z-.018],[s*sideX,belt-.083,z],.008);
          round(g,shade,s*sideX,belt-.133,z-.212,.009,.036,.118);
          block(g,alloy,s*(w+.013),belt-.119,z-.206,.026,.029,.181);
        }
        bar(g,highlight,[s*w,belt-.085,-1.38],[s*w,belt-.091,.724],.009);
        block(g,high?carbon:shade,s*(w-.006),edge+.059,0,.039,high?.139:.079,1.745);
        block(g,satin,s*(w+.015),edge+.075,0,.013,.018,1.55);
        const mz=a-.25;
        bar(g,carbon,[s*bw,belt+.037,mz],[s*(w+.085),belt+.103,mz],.027);
        round(g,high?carbon:color,s*(w+.104),belt+.119,mz,.134,.072,.093);
        round(g,'#8faeb7',s*(w+.108),belt+.122,mz-.058,.10,.049,.041);
        block(g,alloy,s*(w+.145),belt+.106,mz+.075,.12,.012,.012);
        for(const j of sides){
          const z=wheelbase*j;
          axle(g,rubber,s*(w-.24),r,z,clearance+.014,.081);
          arch(g,high?carbon:shade,s,w+.006,r,z,clearance,high?.048:.024);
          for(const q of sides)block(g,high?carbon:shade,s*w,(edge+r)/2,z+q*(clearance+.011),.014,r-edge,.026);
        }
        if(high){
          for(const z of [roofB+.2,roofA-.21])block(g,carbon,s*.538,top+.035,z,.067,.089,.168);
          bar(g,satin,[s*.538,top+.077,roofB+.124],[s*.538,top+.077,roofA-.107],.029);
        }
        for(const j of sides){
          const z=j===1?-.01:-.92;
          const cushion=block(g,'#38383c',s*.352,belt+.052,z,.458,.427,.129);
          cushion.rotation.x=-.144;
          round(g,'#403e41',s*.352,belt+.299,z-.037,.15,.093,.083);
        }
      }
      // Dash and steering wheel, windscreen trim and wiper arms.
      block(g,carbon,0,belt-.014,a-.163,2*bw,.069,.344);
      art.ring(g,rubber,.36,belt+.025,.59,.155,.019,-.46);
      for(const edge of [front,back]){
        bar(g,rubber,edge[2],edge[3],.033);
        bar(g,carbon,edge[0],edge[1],.032);
      }
      for(const x of [-.38,.247]){
        const u=(a-roofA)/(top-belt-.054);
        bar(g,carbon,[x-.174,belt+.052,a-.052*u+.016],[x+.357,belt+.077,a-.077*u+.016],.011);
      }
      if(!long)block(g,high?carbon:color,0,top-.035,roofB-.043,tw*2.05,.057,.233);
      // Split projector lamps, horizontal intake, corner vents and rear lenses.
      const faceZ=nose+.023,frontWidth=high?.841:.783;
      if(short)round(g,rubber,0,h-.23,nose,.367,.134,.039);
      else block(g,rubber,0,h-.20,nose,frontWidth,high?.264:.167,.057);
      for(let i=0;i<(high?5:3);i++){
        if(high)block(g,satin,(i-2)*.161,h-.189,faceZ+.013,.044,.221,.022);
        else block(g,satin,0,h-.243+i*.058,faceZ+.018,short?.481:.745,.013,.022);
      }
      block(g,carbon,0,edge+.086,nose-.004,short?1.243:1.428,.146,.062);
      block(g,satin,0,edge+.027,nose+.037,short?1.09:high?1.15:1.285,.026,.025);
      round(g,alloy,0,h-.153,faceZ+.038,.07,.045,.027);
      round(g,carbon,0,h-.154,faceZ+.06,.046,.027,.013);
      for(const s of sides){
        const x=s*(w-.285);
        if(short){
          for(const [radius,dz,paint] of [[.132,0,carbon],[.117,.022,alloy],[.099,.039,'#556473']]){
            const bezel=part(g,'wheel',paint,x,h-.157,nose+dz,radius,.022,radius);
            bezel.rotation.x=PI/2;
          }
          round(g,'#ffa250',x+s*.131,h-.213,nose+.021,.028,.033,.019);
        }else if(long){
          block(g,carbon,x,h-.147,nose+.004,.39,.117,.039);
          block(g,'#81a4b9',x,h-.147,nose+.03,.346,.087,.019);
          bar(g,alloy,[x+s*.172,h-.14,nose+.037],[s*(w-.012),h-.084,nose-.185],.034);
          bar(g,'#9eaaac',[s*.37,h-.108,nose+.031],[s*.102,h-.108,nose+.05],.011);
        }else{
          block(g,carbon,x,h-.16,nose+.002,.357,.146,.045);
          block(g,'#798e9b',x,h-.161,nose+.029,.326,.107,.016);
          for(const j of sides){
            const lens=part(g,'wheel',alloy,x+j*.069,h-.17,nose+.044,.042,.018,.042);
            lens.rotation.x=PI/2;
          }
          block(g,'#f6a44e',x+s*.15,h-.157,nose+.054,.021,.081,.014);
        }
        block(g,rubber,x,edge+.147,nose+.011,.227,.109,.051);
        block(g,alloy,x,edge+.156,nose+.042,.129,.029,.013);
        block(g,'#88212b',x,belt-.224,tail-.009,.346,.145,.058);
        block(g,'#fff1d5',x,belt-.252,tail-.043,.178,.031,.018);
        bar(g,'#c3262d',[x+s*.145,belt-.185,tail-.035],[s*w,belt-.164,tail+.219],.044);
        block(g,'#eb5841',x,edge+.096,tail-.047,.162,.031,.02);
      }
      block(g,carbon,0,edge+.097,tail-.006,1.41,.141,.061);
      block(g,satin,0,belt-.213,tail-.026,.758,.032,.035);
      plate(g,1,h-.341,nose+.059,code);
      plate(g,-1,belt-.373,tail-.05,code);
    });
    bodywork(root,'glass '+type,'Tinted windscreens and door glass',g=>{
      panel(g,'#ffffff',front,[0,0,1],true);panel(g,'#ffffff',back,[0,0,-1],true);
      for(const s of sides)panel(g,'#ffffff',sideWindow(s),[s,0,0],true);
    },windowMaterial);
    if(short){
      for(const s of sides)round(root,parked?alloy:lamps,s*(w-.285),h-.157,nose+.047,.081,.081,.025);
    }else lampPair(root,parked?alloy:lamps,w-.285,h-.121,nose+.063,long?.339:.286,long?.034:.022);
    lampPair(root,light?.material||'#dc2f2e',w-.285,belt-.189,tail-.051,.305,.037);
    const driver=parked?null:seatedDriver(root,[4,2,6,11][plateNo%4],.35,belt-.265,.178,.855);
    return {root,wheels,radius:r,body:root,light,driver};
  }

  function makeScooter(color,helmet,parked=false,style=0){
    const root=new THREE.Group(),bike=art.group(root);
    const retro=style%5===1||style%5===3,motor=style%5===4;
    const variant=motor?'Roadster':retro?'Retro':'City';
    root.name=parked?'Parked scooter':motor?'Commuter motorcycle with rider':variant+' scooter with rider';
    root.userData.twoWheeler=true;
    const r=motor?.301:.248,base=motor?.682:.623;
    const wheels=sides.map(s=>wheel(bike,0,r,s*base,r,.116));
    const leather=retro?'#643e2f':'#262931',piping=retro?'#e8c494':'#66727a';
    contactShadow(root,0,-.015,.384,1.01);
    const light=parked?null:brakeLight();
    const frontZ=motor?.536:retro?.545:.551;
    const saddle=motor?.802:.79;
    bodywork(bike,'two '+variant+color,variant+' two-wheeler',g=>{
      const front=base,rear=-base;
      // Forks, mudguards, rear dampers and exhaust.
      for(const s of sides){
        bar(g,satin,[s*.088,r,front],[s*.088,1.041,.374],.024);
        bar(g,carbon,[s*.088,r-.02,front],[s*.088,r+.236,front-.069],.034);
        bar(g,carbon,[s*.092,r,rear],[s*.108,.412,-.118],.039);
        bar(g,satin,[s*.103,r,rear],[s*.117,.662,-.45],.029);
        for(let j=0;j<5;j++){
          const spring=part(g,'cylinder',rubber,s*.112,.424+j*.033,-.562+j*.017,.043,.016,.043);
          spring.rotation.x=.45;
        }
        bar(g,alloy,[s*.159,.766,-.534],[s*.209,.79,-.87],.017);
        bar(g,alloy,[s*.209,.79,-.87],[0,.791,-.938],.017);
        bar(g,satin,[s*.173,.566,-.394],[s*.171,.432,-.147],.012);
      }
      const pipe=part(g,'cylinder','#4a5159',-.166,.315,rear,.072,.584,.072);
      pipe.rotation.x=PI/2+.143;
      const outlet=part(g,'cylinder',rubber,-.166,.358,rear-.29,.051,.026,.051);
      outlet.rotation.x=PI/2+.143;
      block(g,satin,-.223,.343,rear+.042,.034,.074,.413).rotation.x=.15;
      const paint=motor?carbon:color;
      const guard=[];
      for(let j=0;j<=9;j++){
        const t=-1.04+j*.201;
        guard.push([front+(r+.055)*sin(t),.107,r+(r+.023)*cos(t),r+(r+.065)*cos(t)]);
      }
      hull(g,paint,guard);
      if(motor){
        hull(g,carbon,[[-.949,.071,.612,.728],[-.724,.173,.556,.762],[-.321,.18,.525,.74],[-.14,.152,.55,.705]]);
        hull(g,color,[[-.199,.122,.596,.76],[-.07,.185,.547,.887],[.141,.211,.591,.974],[.302,.182,.675,.944],[.378,.132,.761,.849]]);
        for(const s of sides){
          bar(g,carbon,[s*.11,.31,.218],[s*.11,.865,.355],.04);
          bar(g,carbon,[s*.112,.274,.216],[s*.11,.356,-.254],.038);
          bar(g,carbon,[s*.162,.307,.034],[s*.256,.307,.034],.025);
          for(let i=0;i<5;i++)block(g,'#9b9c9c',0,.422+i*.031,.073,.29,.019,.203);
        }
        axle(g,'#545960',0,.369,-.075,.136,.311);
        axle(g,satin,0,.369,-.075,.096,.325);
        block(g,carbon,0,.46,.138,.232,.29,.196);
      }else{
        hull(g,color,[[-.979,.119,.55,.663],[-.875,.218,.446,.725],[-.684,.261,.413,.744],[-.421,.258,.386,.737],[-.215,.205,.312,.727],[-.108,.159,.21,.597],[-.034,.155,.205,.291]]);
        hull(g,carbon,[[-.257,.193,.209,.285],[.194,.212,.2,.274],[.367,.17,.221,.311]]);
        for(const s of sides){
          bar(g,alloy,[s*.202,.256,-.14],[s*.204,.255,.27],.011);
          bar(g,retro?alloy:carbon,[s*.253,.581,-.709],[s*.24,.612,-.323],.012);
          for(let k=0;k<3;k++)block(g,carbon,s*.26,.536,-.53+k*.041,.013,.057,.012).rotation.x=.38;
        }
        // Step-through leg shield rakes back towards the handlebar cover.
        hull(g,color,[[.238,.164,.208,.376],[.297,.202,.24,.731],[.329,.222,.315,.927],[.391,.236,.489,.965],[.493,.192,.592,.851],[.57,.086,.64,.776]]);
        for(const s of sides){
          bar(g,retro?satin:carbon,[s*.21,.439,.319],[s*.208,.86,.366],.013);
          round(g,'#f9aa41',s*.164,.73,.514,.031,.066,.032);
        }
        if(!retro)block(g,carbon,0,.752,.539,.132,.089,.057);
      }
      hull(g,leather,[[-.884,.104,.733,saddle+.03],[-.822,.195,.704,saddle+.056],[-.568,.199,.702,saddle+.047],[-.248,.169,.697,saddle],[-.131,.125,.696,saddle-.011]]);
      for(const s of sides){
        bar(g,piping,[s*.196,saddle-.031,-.801],[s*.181,saddle-.057,-.283],.006);
        const mirrorX=s*.416;
        bar(g,rubber,[0,1.052,.373],[s*.311,1.06,.121],.024);
        bar(g,carbon,[s*.205,1.06,.18],[s*.351,1.06,.118],.031);
        bar(g,satin,[s*.188,1.057,.301],[s*.308,1.236,.317],.011);
        bar(g,satin,[s*.308,1.236,.317],[mirrorX,1.286,.316],.011);
        round(g,carbon,mirrorX,1.291,.318,.082,.055,.028);
        round(g,'#8fa9bb',mirrorX,1.291,.3,.071,.044,.014);
        bar(g,alloy,[s*.185,1.058,.324],[s*.343,1.053,.211],.009);
        round(g,'#ffae49',s*.146,1.055,.46,.031,.026,.032);
        round(g,'#eb902f',s*.131,.612,-.927,.031,.024,.027);
      }
      if(retro||motor){
        round(g,motor?carbon:color,0,1.04,.407,.138,.117,.135);
        const bezel=part(g,'wheel',alloy,0,1.04,frontZ-.018,.097,.032,.097);
        bezel.rotation.x=PI/2;
      }else{
        round(g,color,0,1.04,.401,.221,.101,.134);
        round(g,carbon,0,1.039,.505,.153,.073,.05);
      }
      block(g,carbon,0,.506,-.94,.178,.211,.041).rotation.x=.147;
      block(g,'#efe9d4',0,.481,-.978,.161,.072,.017);
      // Scooters of one colour share a shape, so they share a code too.
      const code=plateCodes[(parseInt(String(color).slice(1),16)+style*5)%plateCodes.length];
      lettering(g,carbon,code,-.0375,.481,-.9875,.066,.040,-1);
      smudge(g,'#efe9d4',.0365,.481,-.9874,.078,.058,-1);
      if(parked)bar(g,carbon,[.06,.263,-.22],[.283,.018,-.373],.015);
    });
    round(bike,parked?'#e2e7df':lamps,0,1.04,frontZ+.003,retro||motor?.085:.134,retro||motor?.085:.055,.023);
    round(bike,light?.material||'#ac2832',0,.637,-.969,.111,.047,.035);
    let driver=null;
    if(parked){
      bike.rotation.z=.089;
      wheels[1].parent.rotation.y=-.12;
    }else{
      const look=[2,4,6,11,15][style%5];
      driver=art.actor(bike,look);
      driver.root.name='Helmeted two-wheeler rider';
      const hips=saddle+.081;
      driver.root.position.set(0,hips-.934,-.291);
      // Lean from the hip and solve the arm reach in the rider's local space.
      const torso=driver.bodyGroup;
      torso.rotation.x=motor?.225:.147;
      torso.position.set(0,.934*(1-cos(torso.rotation.x)),-.934*sin(torso.rotation.x));
      torso.updateMatrix();
      const inverse=torso.matrix.clone().invert();
      for(let i=0;i<2;i++){
        const s=i?1:-1,limb=driver.legs[i];
        limb.leg.position.x=s*(motor?.167:.138);
        limb.leg.rotation.x=-1.264-torso.rotation.x;
        limb.lower.rotation.x=motor?1.536:1.332;
        limb.shoe.rotation.x=1.264-limb.lower.rotation.x;
        const hand=new THREE.Vector3(s*.284,1.052-driver.root.position.y,.158+.291).applyMatrix4(inverse);
        art.reach(driver.arms[i],s,hand.x,hand.y,hand.z);
      }
      driver.skull.rotation.x=-torso.rotation.x;
      const lid=art.group(driver.skull);lid.scale.set(.80,.86,.82);
      bodywork(lid,'helmet '+helmet,'Open-face helmet and padded strap',g=>{
        const cap=new THREE.SphereGeometry(1,20,10,0,2*PI,0,PI*.50);
        art.piece(g,cap,helmet,0,.053,-.008,.162,.168,.178);
        round(g,helmet,0,.031,-.092,.154,.137,.102);
        for(const s of sides){
          round(g,helmet,s*.122,.001,-.032,.044,.111,.118);
          axle(g,carbon,s*.158,.034,.021,.032,.017);
          axle(g,satin,s*.168,.034,.021,.013,.008);
          bar(g,rubber,[s*.119,-.023,.039],[s*.044,-.11,.045],.013);
        }
        round(g,carbon,0,.081,.102,.156,.018,.104);
        round(g,helmet,0,.092,.104,.153,.016,.1);
        bar(g,rubber,[-.043,-.111,.044],[.043,-.111,.044],.011);
      });
    }
    return {root,wheels,radius:r,body:bike,light,driver};
  }

  function makeServiceVehicle(type,stand=0){
    const root=new THREE.Group(),light=brakeLight(),wheels=[];
    if(type==='rickshaw'){
      const saffron='#f3b21e',vinyl='#23252b',seat='#503733';
      root.name='Black-and-yellow auto-rickshaw';
      contactShadow(root,0,-.04,.784,1.521);
      const screen=[[-.473,.951,1.058],[.473,.951,1.058],[.462,1.592,.714],[-.462,1.592,.714]];
      bodywork(root,'auto','Canvas top, open cab and bench seats',g=>{
        hull(g,vinyl,[[-1.401,.571,.269,.919],[-1.266,.682,.248,.914],[-.656,.694,.242,.876],[-.542,.649,.245,.391],[.403,.646,.231,.372],[.626,.539,.288,.467]]);
        hull(g,saffron,[[.413,.557,.349,.568],[.594,.585,.388,.838],[.839,.571,.431,1.007],[1.074,.478,.499,.974],[1.168,.297,.607,.764]]);
        hull(g,vinyl,[[-1.464,.586,.819,1.575],[-1.361,.677,.804,1.736],[-1.172,.682,.803,1.791],[-.983,.656,.906,1.743]]);
        hull(g,vinyl,[[-1.408,.605,1.548,1.7],[-1.18,.711,1.56,1.816],[.253,.694,1.579,1.81],[.725,.569,1.566,1.747],[.837,.492,1.57,1.647]]);
        block(g,seat,0,.669,-.76,1.228,.152,.48);
        block(g,seat,0,.966,-.991,1.18,.45,.116);
        block(g,vinyl,0,.497,.074,.364,.311,.326);
        block(g,vinyl,0,.53,-.738,1.178,.298,.449);
        block(g,seat,0,.727,.101,.494,.176,.432);
        block(g,seat,0,.92,-.106,.492,.406,.064);
        block(g,vinyl,0,1.054,.488,.651,.046,.056);
        bar(g,carbon,[0,.548,.694],[0,1.067,.49],.049);
        round(g,'#354b55',0,1.22,-1.454,.423,.219,.033);
        block(g,saffron,0,.823,-1.414,1.14,.148,.041);
        block(g,rubber,0,.343,-1.417,1.29,.141,.106);
        for(let j=0;j<4;j++)block(g,carbon,0,.573+.038*j,-1.414,.667,.019,.024);
        plate(g,-1,.416,-1.475,'GA03',true,.374);
        for(const s of sides){
          bar(g,vinyl,[s*.54,.862,.858],[s*.50,1.629,.682],.054);
          bar(g,saffron,[s*.481,.936,1.075],[s*.47,1.633,.706],.059);
          bar(g,satin,[s*.632,.32,-.241],[s*.64,1.687,-.287],.029);
          bar(g,satin,[s*.629,1.222,-.262],[s*.627,1.16,-.992],.017);
          bar(g,saffron,[s*.693,.822,-.552],[s*.686,.822,-1.265],.045);
          bar(g,satin,[s*.667,.32,.49],[s*.657,.32,-.549],.028);
          bar(g,saffron,[s*.647,1.584,-1.226],[s*.681,1.59,.271],.021);
          round(g,vinyl,s*.391,.703,1.109,.114,.108,.066);
          round(g,'#eb7434',s*.525,.817,1.004,.05,.047,.044);
          bar(g,rubber,[s*.487,1.284,.894],[s*.671,1.298,.897],.019);
          round(g,vinyl,s*.679,1.318,.899,.064,.083,.036);
          round(g,'#8fa2ac',s*.679,1.319,.877,.052,.068,.026);
          block(g,vinyl,s*.516,.586,-1.427,.13,.264,.048);
          block(g,'#ffab3a',s*.516,.667,-1.459,.091,.05,.015);
          arch(g,carbon,s,.741,.272,-.95,.313,.039);
          bar(g,carbon,[s*.121,.277,1.054],[s*.12,.604,.867],.032);
        }
        block(g,saffron,0,1.595,.718,1.02,.078,.079);
        bar(g,carbon,[0,.94,1.084],[-.233,1.351,.884],.012);
        bar(g,carbon,[-.36,1.22,.944],[-.127,1.453,.837],.012);
        hull(g,saffron,[[.872,.124,.463,.579],[1.046,.152,.564,.634],[1.244,.151,.512,.591],[1.369,.113,.414,.487]]);
        plate(g,1,.84,1.151,'GA03',true,.379);
      });
      bodywork(root,'auto glass','Rickshaw windscreen',g=>panel(g,'#ffffff',screen,[0,0,1],true),windowMaterial);
      for(const s of sides){
        round(root,lamps,s*.391,.702,1.168,.075,.074,.027);
        wheels.push(wheel(root,s*.672,.275,-.95,.275,.154));
      }
      lampPair(root,light.material,.516,.568,-1.464,.097,.118);
      wheels.push(wheel(root,0,.275,1.054,.275,.151));
      const driver=seatedDriver(root,6,0,.871,.134,.897,.404);
      return {root,wheels,radius:.275,body:root,light,driver};
    }

    root.name='Mapusa street bus';
    const [sea,cream,orange,deep]=[
      ['#08727c','#f5e7c7','#ef9927','#164451'],
      ['#e6e2d6','#f4edd9','#ca9541','#373653'],
      ['#274384','#d0b984','#d89839','#213569'],
      ['#327f97','#dce2dc','#dd8066','#25485d'],
      ['#bc302e','#eee7de','#e58638','#543651'],
      ['#287356','#c5d9b3','#e4b339','#183933'],
      ['#0c8d92','#eef2ed','#c5ae47','#174253'],
      ['#184486','#ecede7','#cf3e26','#192c55']][stand];
    contactShadow(root,0,0,1.273,3.461);
    const windowBottom=1.453,windowTop=2.435;
    const slots=[-2.964,-1.913,-.855,.185,1.236,2.121,3.015];
    bodywork(root,'bus'+stand,'Mapusa bus, route board and folding doors',g=>{
      hull(g,cream,[[-3.178,1.057,.402,1.483],[-3.062,1.129,.337,1.48],[2.983,1.128,.334,1.48],[3.14,1.049,.419,1.414]]);
      hull(g,cream,[[-3.184,1.047,2.401,2.622],[-3.03,1.123,2.399,2.817],[2.91,1.124,2.39,2.817],[3.104,1.058,2.361,2.681]]);
      block(g,deep,0,1.398,.0,2.286,.14,6.12);
      for(const s of sides){
        const x=s*1.135;
        block(g,sea,x,.636,0,.038,.566,6.183);
        block(g,satin,x,.955,0,.036,.04,6.15);
        block(g,orange,x,1.262,0,.029,.102,6.153);
        block(g,deep,x,2.448,0,.036,.125,6.119);
        block(g,orange,x,2.569,0,.025,.059,6.136);
        block(g,carbon,x,2.159,0,.042,.039,6.048);
        for(const [j,z] of slots.entries()){
          block(g,deep,x,1.94,z,.087,1.09,j===0||j===6?.148:.079);
          if(j<5){
            block(g,satin,x,1.816,z+.44,.037,.724,.022);
            block(g,carbon,s*.681,1.592,z+.13,.751,.69,.131);
            block(g,'#31777c',s*.681,1.878,z+.13,.708,.129,.152);
            bar(g,satin,[s*.29,1.236,z+.138],[s*.29,2.423,z+.138],.019);
          }
        }
        for(const j of sides){
          arch(g,carbon,s,1.172,.421,j*2.005,.401,.071);
          axle(g,rubber,s*1.149,.414,j*2.005,.428,.048);
        }
        for(let j=-1;j<=1;j++)block(g,deep,x,.633,j*.895,.05,.54,.018);
        for(const z of [-2.322,-1.28,-.216,.893,1.88]){
          block(g,orange,s*1.162,.911,z,.031,.072,.129);
        }
        bar(g,carbon,[s*1.021,2.34,3.062],[s*1.279,2.294,3.234],.032);
        block(g,carbon,s*1.257,2.073,3.211,.145,.342,.095);
        block(g,'#96abb1',s*1.258,2.069,3.161,.126,.31,.015);
        bar(g,deep,[s*1.073,1.422,3.126],[s*1.06,2.436,3.075],.063);
        bar(g,deep,[s*1.062,1.408,-3.144],[s*1.053,2.46,-3.144],.071);
        bar(g,rubber,[s*.224,1.392,3.154],[s*.602,1.926,3.142],.017);
        bar(g,rubber,[s*.602,1.611,3.155],[s*.602,2.19,3.12],.019);
        block(g,carbon,s*.816,.832,3.139,.357,.238,.069);
        block(g,'#f49e38',s*1.003,.847,3.15,.043,.167,.028);
        block(g,carbon,s*.896,.895,-3.186,.227,.582,.057);
        block(g,orange,s*.897,1.063,-3.227,.169,.079,.024);
        block(g,alloy,s*.902,.71,-3.231,.163,.079,.022);
        bar(g,carbon,[s*.751,2.82,-2.59],[s*.751,2.82,1.69],.027);
      }
      for(const z of [-1.92,.29,1.19])block(g,satin,0,2.817,z,1.181,.068,.57);
      if(stand){
        // Steel luggage racks, sliding window guards and local painted liveries.
        for(const side of [-1,1]){
          const x=side*1.191;
          for(let i=0;i<2;i++)bar(g,satin,[x,1.57+i*.113,-3.029],[x,1.57+i*.113,2.068],.014);
          if(stand===1||stand===4){
            for(const [j,c] of (stand===4?['#cb3436','#d04d3a','#993138']:['#1471a0','#85538b','#3f3e6e']).entries()){
              for(let k=0;k<18;k++){
                const curve=i=>[side*1.174,.71+j*.124+.286*cos((i*.34)-.744),-3.02+i*.28];
                const p=curve(k),q=curve(k+1);
                panel(g,c,[p,q,[q[0],q[1]+.108,q[2]],[p[0],p[1]+.108,p[2]]],[side,0,0]);
              }
            }
          }
          for(const y of [2.881,3.074])bar(g,satin,[side*.879,y,-2.951],[side*.879,y,1.11],.019);
          for(let j=0;j<5;j++){
            const z=-2.951+j*1.015;bar(g,satin,[side*.879,2.79,z],[side*.879,3.085,z],.017);
            bar(g,satin,[-.879,2.859,z],[.879,2.859,z],.018);
          }
          bar(g,satin,[-.937,2.813,-3.249],[-.937,.481,-3.249],.015);
          bar(g,satin,[-.534,2.813,-3.249],[-.534,.481,-3.249],.015);
        }
        for(let j=0;j<8;j++)bar(g,satin,[-.927,.66+.293*j,-3.249],[-.534,.66+.293*j,-3.249],.015);
      }
      // The left-hand passenger entrance has a lower step and glazed halves.
      for(const z of [2.338,2.773]){
        block(g,carbon,-1.185,1.386,z,.058,2.087,.427);
        block(g,'#4a7078',-1.218,1.812,z,.016,1.061,.373);
        block(g,deep,-1.218,.857,z,.017,.729,.364);
        block(g,satin,-1.23,1.342,z,.02,.21,.021);
      }
      block(g,carbon,-1.158,.337,2.566,.218,.089,.961);
      block(g,deep,0,1.436,3.125,2.102,.132,.079);
      block(g,deep,0,2.367,3.086,2.109,.093,.08);
      bar(g,carbon,[0,1.441,3.146],[0,2.404,3.082],.026);
      block(g,rubber,0,2.567,3.118,1.763,.308,.061);
      lettering(g,stand>=4?'#fff4d9':'#ffcd68',({0:'MAPUSA',1:'PANAJI',2:'CALANGUTE',3:'ANJUNA',4:'SIOLIM',5:'MAPUSA',6:'KTC MAPUSA',7:'ALDONA'})[stand]||'MAPUSA',0,2.565,3.153,stand>=4?1.588:1.129,.202,1);
      block(g,sea,0,.71,3.14,2.111,.635,.043);
      block(g,sea,0,.744,-3.168,2.119,.676,.046);
      block(g,carbon,0,.864,3.176,1.128,.32,.046);
      for(let i=0;i<4;i++)block(g,satin,0,.762+.071*i,3.204,1.062,.02,.012);
      for(let i=0;i<6;i++)block(g,deep,0,.924+.05*i,-3.211,1.25,.029,.022);
      for(const s of sides)block(g,carbon,0,.45,s*3.179,2.197,.179,.107);
      plate(g,1,.58,3.238,'GA03',true,.567);
      plate(g,-1,.664,-3.217,'GA03',true,.547);
      block(g,carbon,0,1.43,2.866,1.974,.159,.427);
      art.ring(g,carbon,.613,1.506,2.702,.202,.022,-.51);
    });
    bodywork(root,'bus glazing','Panoramic glazing',g=>{
      for(const s of sides)panel(g,'#ffffff',[[1.126*s,windowBottom,-3.039],[1.126*s,windowBottom,3.041],
        [1.126*s,windowTop,3.041],[1.126*s,windowTop,-3.039]],[s,0,0],true);
      panel(g,'#ffffff',[[-1.062,1.421,3.127],[1.062,1.421,3.127],[1.062,2.388,3.071],[-1.062,2.388,3.071]],[0,0,1],true);
      panel(g,'#ffffff',[[-1.07,1.416,-3.142],[1.07,1.416,-3.142],[1.07,2.42,-3.142],[-1.07,2.42,-3.142]],[0,0,-1],true);
    },windowMaterial);
    lampPair(root,lamps,.831,.845,3.19,.268,.12);
    lampPair(root,light.material,.896,.883,-3.232,.166,.163);
    for(const s of sides)for(const j of sides)wheels.push(wheel(root,s*1.065,.417,j*2.005,.417,.274));
    const driver=seatedDriver(root,11,.62,1.349,2.345,.979);
    for(const [i,s] of [1,-1,-1,1].entries()){
      const passenger=seatedDriver(root,[2,5,10,7][i],s*.755,1.292,slots[i]+.422,.941);
      passenger.root.name='Bus passenger';
      for(const [j,arm] of passenger.arms.entries())art.reach(arm,j?1:-1,j?.126:-.126,1.032,.231);
    }
    return {root,wheels,radius:.417,body:root,light,driver};
  }

  // Add fallback letter V, Z, H just in case
  Object.assign(typeBits, { H: '55755', V: '55552', Z: '71247' });
  return { makeCar, makeScooter, makeServiceVehicle, vehicleLight, seatedDriver, contactShadow, plate, lettering, lamps };
}
