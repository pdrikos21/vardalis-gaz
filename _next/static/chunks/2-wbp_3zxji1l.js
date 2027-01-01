(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,413577,a=>{var b=a.i(191582),c=a.i(148971),d=a.i(785076),e=a.i(337661),f=a.i(821063);let g=[[-2.6,1.6,.5,1],[2.6,1.6,.5,-.6],[.5,4.6,.5,.2]],h=(0,e.I)();function i(){return new b.Zg({side:b.Vs,uniforms:{uTemp:{value:.2},uUneven:{value:0},uSpots:{value:g.map(()=>new b.$h)}},vertexShader:`
      varying vec3 vWorld;
      varying vec3 vNormal;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,fragmentShader:`
      uniform float uTemp;
      uniform float uUneven;
      uniform vec4 uSpots[${g.length}];
      varying vec3 vWorld;
      varying vec3 vNormal;
      ${h}
      float hash(vec3 p) {
        return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      }
      void main() {
        float spot = 0.0;
        for (int i = 0; i < ${g.length}; i++) {
          vec3 d = vWorld - uSpots[i].xyz;
          spot += uSpots[i].w * exp(-dot(d, d) / 30.0);
        }
        float t = uTemp + uUneven * spot;
        t += (hash(floor(vWorld * 5.0)) - 0.5) * 0.02;
        float facing = abs(dot(normalize(vNormal), normalize(cameraPosition - vWorld)));
        t *= 0.86 + 0.14 * facing;
        gl_FragColor = vec4(thermal(t), 1.0);
      }
    `})}a.s(["createThermalScene",0,function(a,j={}){let k=new c.T({canvas:a,antialias:!0}),l=(0,d.n)(window.devicePixelRatio);k.setPixelRatio(l),k.setScissorTest(!0);let m=(0,d.W)(),n=a=>{a.preventDefault(),J=!1,cancelAnimationFrame(K),j.onLost?.()};a.addEventListener("webglcontextlost",n);let o=new b.P6;o.background=new b.Es((0,e.B)(.03));let p=new b.zm(32,4/3,.1,200),q=i(),r=i(),s=i(),t=i(),u=i(),v=new b.NQ({color:0,transparent:!0,opacity:.3}),w=new b.C9;o.add(w);let{house:x,upper:y,chimney:z,chimneyTop:A}=(0,f.f)({floor:u,slab:q,wall:q,upperWall:q,roof:r,glass:s,line:v,upperLine:v});w.add(x,y),z.material=t;let B=new b.kE(new b.CQ(120,120),u);B.rotation.x=-Math.PI/2,o.add(B);let C=new b.Zg({transparent:!0,depthWrite:!1,blending:b.tq,uniforms:{uTemp:{value:0},uStrength:{value:0}},vertexShader:`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,fragmentShader:`
      uniform float uTemp;
      uniform float uStrength;
      varying vec2 vUv;
      ${h}
      void main() {
        float r = length(vUv - 0.5) * 2.0;
        float a = smoothstep(1.0, 0.0, r) * uStrength;
        gl_FragColor = vec4(thermal(uTemp) * a, a);
      }
    `}),D=Array.from({length:8},()=>{let a=new b.kE(new b.CQ(1,1),C);return w.add(a),a}),E=.5,F=null,G=null,H=1,I=1,J=!1,K=0,L=1,M=1,N=0,O=performance.now(),P=new b.cE,Q=a=>{for(let b of(q.uniforms.uTemp.value=a.wall,r.uniforms.uTemp.value=a.roof,s.uniforms.uTemp.value=a.glass,t.uniforms.uTemp.value=a.flue,u.uniforms.uTemp.value=.06,[q,r,s]))b.uniforms.uUneven.value=a.uneven;C.uniforms.uTemp.value=.3+.62*a.plume,C.uniforms.uStrength.value=.95*a.plume},R=()=>{if(!F||!G)return;I+=(H-I)*.08,w.scale.setScalar(I),g.forEach(([a,b,c,d],e)=>{for(let f of[q,r,s])f.uniforms.uSpots.value[e].set(a*I,b*I,c*I,d)});let a=.5+.42*Math.sin(.12*N),b=27*I*(p.aspect<1?1+(1-p.aspect)*1.1:1);P.set(0,4.6*I,0),p.position.set(Math.sin(a)*b,7.5*I,Math.cos(a)*b),p.lookAt(P),D.forEach((a,b)=>{let c=(.32*N+b/8)%1;a.position.set(A.x+.25*Math.sin(5*c+b),A.y+3.2*c,A.z),a.scale.setScalar(.8+2.6*c),a.quaternion.copy(p.quaternion)});let c=Math.round(L*E);k.setViewport(0,0,L,M),Q(F),k.setScissor(0,0,c,M),k.render(o,p),Q(G),k.setScissor(c,0,L-c,M),k.render(o,p)},S=a=>{if(!J)return;N+=Math.min(.1,(a-O)/1e3);let b=m.add(a-O);if(O=a,null!==b){let a=(0,d.S)(l,b);a!==l&&(l=a,k.setPixelRatio(a),k.setSize(L,M,!1))}R(),K=requestAnimationFrame(S)};return{setSplit(a){E=Math.min(1,Math.max(0,a)),J||R()},setState(a){F=a.before,G=a.after,H=a.scale,J||(I=H,R())},start(){J||(J=!0,O=performance.now(),K=requestAnimationFrame(S))},stop(){J=!1,cancelAnimationFrame(K)},resize(a,b){0!==a&&0!==b&&(L=a,M=b,k.setSize(L,M,!1),p.aspect=L/M,p.updateProjectionMatrix(),R())},dispose(){this.stop(),a.removeEventListener("webglcontextlost",n),o.traverse(a=>{a.geometry?.dispose();let b=a.material;for(let a of Array.isArray(b)?b:b?[b]:[])a.dispose()}),k.dispose()}}}])},821063,a=>{var b=a.i(191582);a.s(["f",0,function(a){let c=new b.C9,d=new b.C9,e=(a,c)=>(a.add(new b.a1(new b.nC(a.geometry,20),c)),a),f=e(new b.kE(new b.kG(10,.1,8),a.floor),a.line);f.position.set(0,.05,0),c.add(f);let g=e(new b.kE(new b.kG(10.2,.2,8.2),a.slab),a.upperLine);g.position.set(0,3,0),d.add(g);let h=(f,g,h,i,j,k)=>{let l="upper"===k,m=e(new b.kE(function(a,c,d=[]){let e=new b.Ow;for(let[f,g,h,i]of(e.moveTo(0,0),e.lineTo(a,0),e.lineTo(a,c),e.lineTo(0,c),e.lineTo(0,0),d)){let a=new b.pA;a.moveTo(f,g),a.lineTo(f+h,g),a.lineTo(f+h,g+i),a.lineTo(f,g+i),a.lineTo(f,g),e.holes.push(a)}return new b.Jy(e,{depth:.2,bevelEnabled:!1})}(f,g,h),l?a.upperWall:a.wall),l?a.upperLine:a.line);for(let[c,d,e,f]of(m.position.set(...i),m.rotation.y=j,h)){if(f>=2)continue;let g=new b.kE(new b.CQ(e,f),a.glass);g.position.set(c+e/2,d+f/2,.1),m.add(g)}(l?d:c).add(m)};h(10,3.1,[[1.2,.9,1.6,1.3],[4.2,0,1.1,2.2],[7.2,.9,1.6,1.3]],[-5,0,3.8],0,"ground"),h(10,3,[[1.2,.9,1.6,1.3],[4.4,.9,1.2,1.3],[7.2,.9,1.6,1.3]],[-5,3.1,3.8],0,"upper"),h(10,3.1,[],[-5,0,-4],0,"ground"),h(10,3,[[1.4,.9,1.6,1.2],[7,.9,1.6,1.2]],[-5,3.1,-4],0,"upper"),h(8,3.1,[[3.2,.9,1.6,1.3]],[-5,0,4],Math.PI/2,"ground"),h(8,3,[],[-5,3.1,4],Math.PI/2,"upper"),h(8,3.1,[],[4.8,0,4],Math.PI/2,"ground"),h(8,3,[[3.2,.9,1.6,1.3]],[4.8,3.1,4],Math.PI/2,"upper"),h(5.5,3,[],[.4,0,-4],-Math.PI/2,"ground"),h(8,2.9,[],[0,3.2,-4],-Math.PI/2,"upper");let i=Math.hypot(4.4,2.1);for(let c of[1,-1]){let f=e(new b.kE(new b.CQ(10,i),a.roof),a.upperLine);f.position.set(0,6.1+1.05,2.2*c),f.rotation.x=Math.atan2(-(4.4*c),2.1),d.add(f)}let j=new b.Ow;for(let c of(j.moveTo(-4,0),j.lineTo(4,0),j.lineTo(0,2.1),j.lineTo(-4,0),[-5,5])){let f=e(new b.kE(new b.pY(j),a.roof),a.upperLine);f.position.set(c,6.1,0),f.rotation.y=Math.PI/2,d.add(f)}let k=e(new b.kE(new b.kG(.6,1.8,.6),a.roof),a.upperLine);return k.position.set(-3.6,7.4,-2.6),d.add(k),{house:c,upper:d,chimney:k,chimneyTop:new b.cE(-3.6,8.3,-2.6)}}])}]);})()