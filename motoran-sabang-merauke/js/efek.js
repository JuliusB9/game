// Efek grafis: bahan (material), langit, air, pantulan planar, dan pasca-proses.
import * as T from 'three';
import { uTek, UKURAN, RELIEF, RERATA } from './tekstur.js';

// Nilai bersama yang dipakai banyak shader sekaligus
export const U = { uT:{value:0}, uArah:{value:new T.Vector3(0,1,0)}, uWS:{value:new T.Color(1,1,1)}, uAtas:{value:new T.Color()}, uBawah:{value:new T.Color()}, uKabut:{value:new T.Color()},
  tC:{value:null}, mC:{value:new T.Matrix4()}, uCJ:{value:0}, uCA:{value:0}, uBasah:{value:0}, uMenu:{value:new T.Vector4(0,0,1,0)}, uRim:{value:.4}, uAngin:{value:1}, uLampu:{value:0}, uCatP:{value:new T.Color(0,0,0)}, uMutu:{value:2}, uLebat:{value:60},
  uAwan:{value:.4}, uHujan:{value:0}, uPelangi:{value:0}, uKilat:{value:0}, uGelap:{value:0}, uCS:{value:0}, uHdr:{value:null}, uHdr2:{value:null}, uHdrA:{value:new T.Vector4(0,0,1,1)}, uHdrB:{value:new T.Vector4(.3,.3,0,0)}, tR:{value:null}, ...uTek };

export const DERAU = `
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y); }`;
// Genangan di aspal. Rumus yang sama dihitung di js/percik.js supaya cipratan muncul tepat di genangannya
const BECEK = `float becekDi(vec2 p){ return smoothstep(.5,.6,ns(p*.17+7.)*.62+ns(p*.6)*.38+.02+(uBasah-1.)*.14)*smoothstep(.15,.6,uBasah); }`;
const UN = `uniform float uT,uCJ,uCA,uBasah,uRim,uAngin,uLampu,uMutu; uniform vec3 uArah,uWS,uAtas,uBawah,uKabut; uniform sampler2D tC; uniform mat4 mC; uniform vec4 uMenu; uniform float uAwan,uHujan,uPelangi,uKilat,uGelap,uCS,uTek; uniform highp sampler2DArray tP,tD,tA,tN;`;
const fl=a=>a.map(q=>q.toFixed(3)).join(',');
const PBR = `const float SK[28]=float[28](${fl(UKURAN)}); const float RL[28]=float[28](${fl(RELIEF)}); const vec3 RT[28]=vec3[28](${RERATA.map(c=>`vec3(${c.map(q=>Math.max(.02,q).toFixed(4)).join(',')})`).join(',')});
vec3 lin(vec3 c){ return c*(c*(c*.305306011+.682171111)+.012522878); }
// Ubah normal memakai turunan layar (tanpa tangen tersimpan)
vec3 tekan(vec3 N,vec2 d,vec3 P,vec2 q){ vec3 a=dFdx(P),b=dFdy(P); vec2 s=dFdx(q),t=dFdy(q); vec3 bp=cross(b,N),ap=cross(N,a); vec3 X=bp*s.x+ap*t.x, Y=bp*s.y+ap*t.y; float m=max(dot(X,X),dot(Y,Y)); float k=m==0.?0.:inversesqrt(m); return normalize(X*(d.x*k)+Y*(d.y*k)+N); }
// Lingkaran tetes hujan di permukaan basah
vec2 tetes(vec2 p){ vec2 o=vec2(0.); for (int i=0;i<2;i++) { vec2 q=p*(2.6+float(i)*1.7)+float(i)*4.3, c=floor(q), f=fract(q)-.5; float a=h21(c+float(i)*9.); float t=fract(uT*(.9+.5*a)+a*7.); vec2 g=f-(vec2(h21(c+3.),h21(c+8.))-.5)*.5; float l=length(g); o+=g/(l+.001)*sin((l-t*.42)*46.)*smoothstep(.09,.0,abs(l-t*.42))*(1.-t); } return o; }`;

const KABUT = `
#ifdef USE_FOG
  { vec3 arP=normalize(vWP-cameraPosition); float sg=pow(max(dot(arP,uArah),0.),6.); float ff=1.-exp(-pow(vFogDepth/fogFar*1.75,2.)); ff=max(ff,smoothstep(fogFar*.72,fogFar,vFogDepth));
    ff=max(ff,.22*smoothstep(25.,190.,vFogDepth)*exp(-max(vWP.y-3.,0.)*.055)); gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,uWS*1.1,sg*.45),ff); }
#endif`;

/* Bayangan lembut (PCSS): makin jauh benda dari permukaan, makin kabur tepinya */
{ const k='shadowmap_pars_fragment', a='#elif defined( SHADOWMAP_TYPE_PCF_SOFT )', c=T.ShaderChunk[k]; T.ShaderChunk[k]=c.replace(a, `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
      { float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853; float zb=0.,nb=0.; for (int i=0;i<8;i++) { float r=pow((float(i)+.4)/8.,1.35)*.008, t=float(i)*2.3999632+ig; float d=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*r)); if (d<shadowCoord.z-.0002) { zb+=d; nb+=1.; } }
        if (nb>.5) { float w=clamp((shadowCoord.z-zb/nb)*.075,.9/shadowMapSize.x,.006); shadow=0.; for (int i=0;i<16;i++) { float r=sqrt((float(i)+.5)/16.)*w, t=float(i)*2.3999632+ig; shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*r,shadowCoord.z-w*.03); } shadow/=16.; } }
    #elif defined( SM_LAMA )`); }

/* Bahan. Jenis:
   biasa  : semua benda dan bangunan; armada : kendaraan (instancing, lampu, roda, lecet); kaca : kaca bening; kulit : orang dan hewan (bertulang)
   tanah, jalan, rumput, papan (pohon jauh), nyala (lampu), gunung */
export function bahan(m, jenis) { const arm=jenis==='armada'||jenis==='kaca', umum=arm||jenis==='biasa'||jenis==='kulit';
  m.customProgramCacheKey = () => 'sm-'+jenis;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; varying float vAy; varying vec3 vUb; varying vec4 vSf; varying vec3 vCt; varying vec4 vLm; varying vec3 vOP; attribute float angin; attribute vec3 uvb; attribute vec4 sifat; ${arm?'attribute vec2 aPoros; attribute vec3 iCat; attribute vec4 iLampu,iLain;':''} ${jenis==='tanah'?'attribute vec4 lapA,lapB; varying vec4 vLA,vLB;':''} uniform float uT,uAngin,uLebat; uniform vec3 uCatP; float acakI;
        vec3 catRumah(float h){ h*=8.; return h<1.?vec3(.95,.92,.84):h<2.?vec3(.62,.78,.74):h<3.?vec3(.95,.78,.5):h<4.?vec3(.93,.9,.86):h<5.?vec3(.86,.62,.5):h<6.?vec3(.66,.78,.86):h<7.?vec3(.78,.84,.62):vec3(.9,.84,.74); }`)
      .replace('#include <color_vertex>', `#include <color_vertex>
        #ifdef USE_COLOR
          if (sifat.x>.001) vColor.rgb=color.rgb*color.rgb*4.;
          #if defined(USE_INSTANCING) ${arm||jenis==='rumput'||jenis==='papan'?'&& 0':''}
          { vec3 ip=instanceMatrix[3].xyz; float hs=fract(sin(dot(ip.xz,vec2(12.9898,78.233)))*43758.5453); if (sifat.z>9.5) vColor.rgb*=catRumah(hs)*1.05; else if (angin>.004) vColor.rgb*=mix(vec3(.86,.92,.84),vec3(1.12,1.05,.96),hs); }
          #endif
        #endif
        vSf=sifat; vUb=uvb;
        #ifdef USE_INSTANCING
        ${arm||jenis!=='biasa'?'':'if (sifat.z>7.5&&sifat.z<8.5) vUb.y-=floor(fract(sin(dot(instanceMatrix[3].xz,vec2(39.346,11.135)))*43758.5453)*7.999)*.046875;'}
        #endif
        ${arm?`acakI=fract(sin(dot(iCat,vec3(12.9898,78.233,37.7))+iLain.z*7.13)*43758.5453); vCt=iCat; vLm=vec4(iLampu.xyz,iLain.y); if (sifat.z>8.5) vCt=mix(vec3(.02),catRumah(fract(acakI*5.7))*vec3(1.,.5,.4),step(.4,acakI)); if (sifat.z>7.5&&sifat.z<8.5) vUb.y-=floor(acakI*3.999)*.12109375;`:'vCt=uCatP; vLm=vec4(0.);'}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>${arm?`\nif (aPoros.x>.01) { float a=iLain.x, c=cos(a), n=sin(a); objectNormal.yz=vec2(objectNormal.y*c-objectNormal.z*n,objectNormal.y*n+objectNormal.z*c); }`:''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvOP=position;${arm?`\nif (aPoros.x>.01) { float a=iLain.x, c=cos(a), n=sin(a); vec2 q=transformed.yz-aPoros; transformed.yz=aPoros+vec2(q.x*c-q.y*n,q.x*n+q.y*c); }`:''}
        { mat4 mi=modelMatrix;
        #ifdef USE_INSTANCING
          mi=modelMatrix*instanceMatrix;
        #endif
        vec3 w0=(mi*vec4(position,1.)).xyz; float g=angin*uAngin*(sin(uT*1.5+w0.x*.12+w0.z*.1)+.45*sin(uT*3.7+w0.x*.5-w0.z*.3)); transformed.x+=g*.2; transformed.z+=g*.12; transformed.y-=abs(g)*.04; vAy=angin; ${jenis==='tanah'?'vLA=lapA; vLB=lapB;':''}
        ${jenis==='rumput'?'float jk=distance(w0,cameraPosition), ub=uLebat*(uvb.y<.5?2.3:1.); transformed*=smoothstep(ub,ub*.75,jk);':''} }`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n{ vec4 w1=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw1=instanceMatrix*w1;\n#endif\nvWP=(modelMatrix*w1).xyz; }`);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; varying float vAy; varying vec3 vUb; varying vec4 vSf; varying vec3 vCt; varying vec4 vLm; varying vec3 vOP; ${jenis==='tanah'?'varying vec4 vLA,vLB;':''}\n${UN}\n${DERAU}\n${PBR}\n${BECEK}`).replace('#include <fog_fragment>', KABUT);
    const ao = `#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=pAO; reflectedLight.indirectSpecular*=pAO*pAO;`;
    if (jenis==='nyala') f = f.replace('#include <opaque_fragment>', `outgoingLight*=1.+.05*sin(uT*5.+dot(floor(vWP*.25),vec3(3.1,1.7,2.3)));\n#include <opaque_fragment>`).replace('#include <dithering_fragment>', `#include <dithering_fragment>\ngl_FragColor.a=2.;`); // alfa 2 = penanda emissive untuk bloom
    if (jenis==='rumput') f = f.replace('#include <common>', `#include <common>\nuniform sampler2D tR;`).replace('#include <color_fragment>', `vec4 rt=texture2D(tR,vUb.xy); { vec2 gx=dFdx(vUb.xy)*vec2(textureSize(tR,0)), gy=dFdy(vUb.xy)*vec2(textureSize(tR,0)); float ml=max(0.,.5*log2(max(dot(gx,gx),dot(gy,gy)))); rt.a*=1.+ml*.32; rt.a=clamp((rt.a-.4)/max(fwidth(rt.a),.0001)+.5,0.,1.); if (rt.a<.35) discard; diffuseColor.rgb=lin(rt.rgb); }\n#include <color_fragment>\ndiffuseColor.rgb*=.62+.5*clamp(vOP.y*1.5,0.,1.);`).replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>\nnormal=normalize(vNormal);`).replace('#include <opaque_fragment>', `outgoingLight+=diffuseColor.rgb*uWS*pow(max(dot(normalize(vWP-cameraPosition),uArah),0.),3.)*.9;\n#include <opaque_fragment>`);
    if (jenis==='rumput') f = f.replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=rt.a;');
    if (umum) f = f.replace('#include <color_fragment>', `#include <color_fragment>
        int kb=int(vUb.z+.5), pk=kb-1, lp=clamp(pk>16?pk-1:pk,0,27), jn=int(vSf.z+.5); bool asli=vSf.x>.001, ubin=kb>0&&kb<40&&pk!=16, unik=kb>=40; float pAO=vSf.w, menyala=0.; vec3 pancar=vec3(0.);
        vec2 pq=ubin?vUb.xy/SK[lp]:vUb.xy, ps=vec2(pq.x,-pq.y), g1=dFdx(ps), g2=dFdy(ps); vec4 pt=vec4(.5,.5,.7,1.); float kasar=asli?vSf.x:.7, logam=asli?vSf.y:0.;
        if (ubin) { vec3 tx=lin(textureGrad(tD,vec3(ps,float(lp)),g1,g2).rgb); if (uMutu>.5) pt=textureGrad(tP,vec3(ps,float(lp)),g1,g2); else pt.z=.8; if (asli) diffuseColor.rgb*=tx; else { diffuseColor.rgb*=mix(vec3(1.),tx/RT[lp],.92); float lu=dot(tx,vec3(.3,.6,.1))/dot(RT[lp],vec3(.3,.6,.1)); pAO*=clamp(.5+.5*lu,0.,1.); } kasar=asli?clamp(pt.z*vSf.x,.05,1.):pt.z; }
        else if (unik) { vec4 a=textureGrad(tA,vec3(ps,float(kb-40)),g1,g2); if (a.a<.45) discard; diffuseColor.rgb*=lin(a.rgb); if (uMutu>.5) pt.xy=textureGrad(tN,vec3(ps,float(kb-40)),g1,g2).xy; }
        if (pk==16) { kasar=.05; diffuseColor.rgb=min(diffuseColor.rgb,vec3(.05,.06,.07)); }
        float lapis=0.; if (jn==1) { if (dot(vCt,vec3(1.))>.001) diffuseColor.rgb=vCt; kasar=.32; logam=.12; lapis=1.; } else if (jn==7) { float mx=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)), mi=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)), st=(mx-mi)/max(mx,.001); if (dot(vCt,vec3(1.))>.001) diffuseColor.rgb=mix(diffuseColor.rgb,vCt*(.25+1.6*mx),smoothstep(.45,.7,st)); kasar=.3; lapis=1.; } else if (jn==9) { if (dot(vCt,vec3(1.))>.001) diffuseColor.rgb=vCt; kasar=.25; lapis=1.; }
        else if (jn==2) { diffuseColor.rgb=vec3(.32,.012,.008); kasar=.2; menyala=max(vLm.x,uLampu*.28); pancar=vec3(3.4,.12,.05)*menyala; } else if (jn==3||jn==4) { float n=jn==3?vLm.y:vLm.z; diffuseColor.rgb=vec3(.6,.2,.02); kasar=.2; menyala=n; pancar=vec3(4.2,1.35,.08)*n; } else if (jn==5) { diffuseColor.rgb=vec3(.75); kasar=.12; menyala=.12+uLampu*.9; pancar=vec3(3.6,3.3,2.7)*menyala; } else if (jn==6) { menyala=uLampu; pancar=vec3(1.6,1.3,.8)*uLampu+diffuseColor.rgb*.25; }
        ${arm||jenis==='kulit'?`if (vLm.w>.01&&jn<2) { vec3 q=vOP*vec3(9.,26.,5.); float g=ns(q.yz+q.x)*.6+ns(q.yz*2.7+4.)*.4, b=ns(vOP.zy*3.+vOP.x*2.), r=smoothstep(.72-.3*vLm.w,.8-.3*vLm.w,g*.62+b*.42); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.125,.12),r*.85); kasar=mix(kasar,.75,r); lapis*=1.-r; }`:''}
        float atasan=clamp(normalize(cross(dFdx(vWP),dFdy(vWP))).y,0.,1.); if (vAy<.004&&pk!=16) diffuseColor.rgb*=1.-.3*uBasah*(ubin?1.:.35)*(.4+.6*atasan);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=vAy>.004?max(kasar,.72):mix(kasar,kasar*.45,uBasah*(.35+.65*atasan));`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor=logam;`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=lapis;\n#endif`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>\nif (vAy>.004) normal=normalize(vNormal);\nif (uMutu>.5&&(ubin||unik)) normal=tekan(normal,(pt.xy*2.-1.)*(ubin?RL[lp]:.9),-vViewPosition,pq);`)
      .replace('#include <aomap_fragment>', ao)
      .replace('#include <opaque_fragment>', `if (vAy>.004) outgoingLight+=diffuseColor.rgb*uWS*pow(max(dot(normalize(vWP-cameraPosition),uArah),0.),3.)*.8*pAO; outgoingLight+=pancar;${jenis==='kaca'?' { float fk=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.); diffuseColor.a=.34+.5*fk; }':''}\n#include <opaque_fragment>`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>\n${jenis==='kaca'?'':'gl_FragColor.a=1.+clamp(menyala,0.,1.);'}`);
    if (jenis==='tanah') f = f.replace('#include <color_fragment>', `#include <color_fragment>
        float pAO=1., pR=.95, air=vLB.w>.6?1.:0.; vec2 pq=vec2(vWP.x,-vWP.z), pn=vec2(0.); { float n1=ns(vWP.xz*.07), n2=ns(vWP.xz*.42), n3=ns(vWP.xz*1.9), q=n1*.5+n2*.32+n3*.18; vec3 mv=normalize(cross(dFdx(vWP),dFdy(vWP))); float cu=smoothstep(.72,.5,abs(mv.y));
          float w[8]; w[0]=vLA.x; w[1]=vLA.y; w[2]=vLA.z; w[3]=vLA.w; w[4]=vLB.x; w[5]=vLB.y; w[6]=vLB.z; w[7]=cu*step(vLB.z,.3); // rumput, kering, tanah, merah, pasir, hutan, paving, tebing
          w[2]+=w[0]*smoothstep(.56,.7,q)*.9; w[0]*=1.-smoothstep(.56,.7,q)*.8; w[3]+=w[1]*smoothstep(.6,.72,q)*.5; for (int i=0;i<7;i++) w[i]*=1.-w[7];
          int L[8]=int[8](1,17,2,18,3,19,21,20); vec3 GL[8]=vec3[8](vec3(.62,.46,.62),vec3(.72,.76,.72),vec3(.95),vec3(.9),vec3(1.35,1.4,1.5),vec3(.42,.42,.5),vec3(.75),vec3(.8)); vec3 warna=vec3(0.); vec4 np=vec4(0.); float tot=0.; vec2 g1=dFdx(pq), g2=dFdy(pq);
          for (int i=0;i<8;i++) if (w[i]>.02) { float k=1./SK[L[i]]; vec4 c=textureGrad(tD,vec3(pq*k,float(L[i])),g1*k,g2*k); if (uMutu>1.5) { mat2 m=mat2(.8,.6,-.6,.8)*.37; c=mix(c,textureGrad(tD,vec3(m*pq*k,float(L[i])),m*g1*k,m*g2*k),.42); } vec3 a=lin(c.rgb)*GL[i]; float lu=dot(c.rgb*c.rgb,vec3(.33))/dot(RT[L[i]],vec3(.33)), b=pow(w[i],1.4)*pow(clamp(lu,.25,2.),1.5); warna+=a*b; if (uMutu>.5) np+=textureGrad(tP,vec3(pq*k,float(L[i])),g1*k,g2*k)*b; else np+=vec4(.5,.5,.9,1.)*b; tot+=b; }
          warna/=max(tot,.001); np/=max(tot,.001); diffuseColor.rgb=warna*diffuseColor.rgb*(.72+.56*q); pR=np.z; pn=(np.xy*2.-1.)*1.15; pAO=clamp(.55+.6*dot(warna,vec3(1.3)),0.,1.);
          diffuseColor.rgb*=1.-.36*uBasah; pR=mix(pR,pR*.5,uBasah); if (air>.5) { diffuseColor.rgb=vec3(.05,.07,.055); pn*=.0; pR=.12; pAO=1.; } }`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=pR;`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>\nif (uMutu>.5) normal=tekan(normal,pn,-vViewPosition,pq);`).replace('#include <aomap_fragment>', ao)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        if (air>.5) { vec3 V=normalize(cameraPosition-vWP); vec2 rk=(vec2(ns(vWP.xz*2.2+uT*.6),ns(vWP.zx*2.2-uT*.5))-.5)*.05+tetes(vWP.xz)*uHujan*.05; float fr=.1+.75*pow(1.-clamp(V.y,0.,1.),2.2); vec3 R=reflect(-V,normalize(vec3(rk.x,1.,rk.y))); vec4 pr=mC*vec4(vWP,1.); vec3 lg=mix(uBawah,uAtas,smoothstep(.02,.6,abs(R.y))); vec3 rf=mix(lg,min(texture2D(tC,pr.xy/pr.w+rk*.6).rgb,vec3(2.5)),uCS); gl_FragColor.rgb=mix(gl_FragColor.rgb,rf,fr); }`); // petak sawah tergenang
    if (jenis==='jalan') f = f.replace('#include <color_fragment>', `#include <color_fragment>
        if (vUb.z>80.) { float dt=abs(vUb.x); if (dt>4.1-.42*pow(ns(vWP.xz*.9)*.6+ns(vWP.xz*3.7)*.4,2.)) discard; }
        float pAO=1.; vec2 pq=vec2(vWP.x,-vWP.z); vec4 pt; vec3 cv=diffuseColor.rgb; float cat=smoothstep(.45,.6,cv.g); { vec2 k=pq/SK[0]; vec3 a=lin(texture(tD,vec3(k,0.)).rgb); vec4 na=texture(tP,vec3(k,0.)); mat2 m=mat2(.8,.6,-.6,.8)*.31; a*=mix(vec3(1.),lin(texture(tD,vec3(m*k,0.)).rgb)/RT[0],.55);
          float rt=smoothstep(.56,.66,ns(vWP.xz*.045+3.)*.7+ns(vWP.xz*.3)*.3); vec2 k2=pq/SK[25]; vec3 b=lin(texture(tD,vec3(k2,25.)).rgb); b*=dot(RT[0],vec3(.33))/dot(RT[25],vec3(.33)); vec4 nb=texture(tP,vec3(k2,25.)); a=mix(a,b,rt); a*=.66; pt=mix(na,nb,rt); pt.w=dot(a,vec3(.5))/dot(RT[0],vec3(.33));
          float tb=smoothstep(.70,.71,ns(floor(vWP.xz*.11)*7.7)); a*=mix(1.,.62,tb*.6); vec3 cr=vec3(.62,.6,.55)*(.6+.4*pt.w); float aus=smoothstep(.28,.62,ns(vWP.xz*3.1)*.45+ns(vWP.xz*11.)*.3+pt.w*.22); diffuseColor.rgb=mix(a*cv/vec3(.1,.095,.09),cr,cat*mix(.3,1.,aus)); }
        float lu=pt.w, becek=becekDi(vWP.xz), gelapL=1.;
        if (vUb.z>70.&&vUb.z<80.) { float jr=vUb.z-70.; vec2 q=vUb.xy; vec3 Vl=normalize(cameraPosition-vWP); // lubang: dasar kerikil dilihat menembus tepi aspal
          #define TEPI(p) (length(p)-jr*(.62+.75*ns((p)*2.6+vWP.xz-vUb.xy)+.16*ns((p)*13.+7.)))
          float e0=TEPI(q); if (e0>.13) discard;
          if (e0>0.) diffuseColor.rgb*=mix(.62,1.,smoothstep(0.,.13,e0+.05*ns(vWP.xz*24.)-.02));
          else { vec2 dl=q-Vl.xz/max(Vl.y,.12)*.045; float e1=TEPI(dl), e2=TEPI(dl+uArah.xz/max(uArah.y,.2)*.06); vec2 kk=(pq-vec2(q.x-dl.x,dl.y-q.y))/1.1; vec3 ks=lin(texture(tD,vec3(kk,2.)).rgb); pt=texture(tP,vec3(kk,2.)); pt.w=.6; ks=ks/max(dot(RT[2],vec3(.33)),.01)*vec3(.075,.066,.054);
            float dd=smoothstep(-.012,.004,e1); diffuseColor.rgb=mix(ks*(.6+.5*smoothstep(0.,-.16,e1)),vec3(.035,.033,.031),dd); gelapL=mix(1.,.35,smoothstep(-.03,.01,e2)); becek=max(becek,smoothstep(.35,.6,uBasah)*smoothstep(-.03,-.07,e1)); lu=.7; } }
         float oli=ns(vWP.xz*.35+20.); diffuseColor.rgb*=gelapL*(.84+.3*oli)*mix(1.,.45,uBasah*(1.-cat*.4)); pAO=clamp(.55+.45*lu,0.,1.);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(clamp(pt.z+.1*(oli-.5),.4,1.),.36,uBasah); roughnessFactor=mix(roughnessFactor,.05,becek);`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>\nif (uMutu>.5) normal=tekan(normal,(pt.xy*2.-1.)*1.2*(1.-becek)*(1.-cat*.4)*mix(1.,.6,uBasah),-vViewPosition,pq);`).replace('#include <aomap_fragment>', ao)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        { float dm=length(vWP.xz-uMenu.xy)/uMenu.z, mm=uMenu.w*(1.-smoothstep(.35,1.,dm+.22*ns(vWP.xz*1.4))); float kr=max(uCJ*uBasah,mm);
          if (kr>.001) { vec3 V=normalize(cameraPosition-vWP); float fr=.1+.9*pow(1.-clamp(V.y,0.,1.),3.); vec4 pr=mC*vec4(vWP,1.); vec2 uv=pr.xy/pr.w; vec2 ry=(vec2(ns(vWP.xz*5.+uT*1.3),ns(vWP.zx*5.-uT*1.1))-.5)*(.012*becek+.004)+(pt.xy-.5)*.03*(1.-becek); if (uHujan>.02) ry+=tetes(vWP.xz)*uHujan*.03*(.35+becek); uv+=ry;
            float sm=mix(.022,.003,max(becek,mm)); vec3 rf=vec3(0.); for (int i=0;i<5;i++) { float k=float(i)-2.; rf+=min(texture2D(tC,uv+vec2((h21(floor(vWP.xz*90.)+k)-.5)*sm*.35,k*sm)).rgb,vec3(1.7)); } rf*=.2;
            gl_FragColor.rgb=mix(gl_FragColor.rgb,rf*.95,clamp(fr*(uCJ*(becek*.95+uBasah*.36)+mm*.7),0.,.94)); } }`);
    if (jenis==='gunung') f = f.replace('#include <color_fragment>', `#include <color_fragment>\n{ vec2 q=vec2(vWP.x+vWP.y*.3,vWP.z-vWP.y*.7); vec3 a=lin(texture(tD,vec3(q/46.,13.)).rgb)/RT[13], b=lin(texture(tD,vec3(q/90.,20.)).rgb)/RT[20]; float kn=ns(vWP.xz*.11)*.5+ns(vWP.xz*.27+vWP.y*.2)*.32+ns(vWP.xz*.63)*.18; diffuseColor.rgb*=mix(a*mix(.42,1.5,smoothstep(.25,.75,kn)),b*(.7+.6*kn),vUb.x)*(.6+.8*ns(q*.016)); }`).replace(KABUT,`{ vec3 arP=normalize(vWP-cameraPosition); float sg=pow(max(dot(arP,uArah),0.),6.); float ff=clamp(vUb.y+uGelap*.2,0.,1.); ff=max(ff,smoothstep(70.,-5.,vWP.y)); gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(uKabut,uWS*1.1,sg*.45),ff); }`);
    s.fragmentShader = f; };
  return m; }

/* Langit: foto HDRI asli; saat mendung dibaurkan ke foto langit kelabu */
export const LANGIT = `uniform sampler2D uHdr,uHdr2; uniform vec4 uHdrA,uHdrB; vec3 bukaH(sampler2D t,vec2 q){ return (exp2(textureLod(t,q,0.).rgb*6.59991284)-1.)*.125; }
      vec3 fotoLangit(vec3 d){ float e=asin(clamp(d.y,0.,1.)), h=e<uHdrB.x?e*uHdrA.w/uHdrB.x:uHdrA.w+(e-uHdrB.x)*(1.5708-uHdrA.w)/(1.5708-uHdrB.x); float u=atan(d.z,d.x)*.15915494; vec3 a=bukaH(uHdr,vec2(u+uHdrA.x,max(h*.63661977,.003)))*uHdrA.z, b=bukaH(uHdr2,vec2(u,max(e*.63661977,.02)))*uHdrB.y; return mix(a,b,smoothstep(0.,.75,uGelap)); }`;
export function matLangit(e, awan=true) { return new T.ShaderMaterial({ side:T.BackSide, depthWrite:false, fog:false, uniforms:{ ...U, uAda:{value:awan?1:0} },
    vertexShader:'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec3 p; uniform float uAda; ${UN} ${DERAU} ${LANGIT}
      void main(){ vec3 d=normalize(p); float h=d.y, sd=max(dot(d,uArah),0.); vec3 c=mix(uKabut,uBawah,smoothstep(-.01,.1,h)); c=mix(c,uAtas,pow(smoothstep(.02,.46,h),.8)); vec3 kb=mix(uKabut,uWS*1.1,pow(sd,6.)*.45);
        if (uHdrA.y>.5) { c=fotoLangit(d); if (uAda<.5) c=min(c,vec3(3.2)); } c=mix(kb,c,smoothstep(-.005,.085,h)*(1.-uKabutT*.0));
        if (uPelangi>.01&&h>0.) { float s0=dot(d,-uArah), w=(acos(clamp(s0,-1.,1.))*57.29578-40.)/3.2; if (w>-.3&&w<1.3) { vec3 pl=clamp(vec3(1.5-abs(w-.95)*3.2,1.5-abs(w-.55)*3.2,1.5-abs(w-.15)*3.2),0.,1.); c+=pl*uPelangi*.1*smoothstep(-.3,.1,w)*smoothstep(1.3,.9,w)*smoothstep(0.,.08,h); } }
        c+=vec3(.75,.82,1.)*uKilat*(.35+.5*ns(d.xz*3.)); c+=uWS*(1.-uGelap*.97)*(pow(sd,80.)*.16+pow(sd,900.)*(uAda>.5?1.6:.2)); gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`.replace('*(1.-uKabutT*.0)','') }); }

/* Air: pantulan planar, fresnel, riak kartun, kilau matahari */
export function matAir(e) { const c=e.cuaca, sore=c.tinggi<25;
  return new T.ShaderMaterial({ fog:true, uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{ uDalam:{value:new T.Color(e.hujan?0x3f6660:sore?0x1f5a78:0x0f7f9c)}, uDangkal:{value:new T.Color(e.hujan?0x7fa39a:sore?0x4c93a6:0x45c6c4)} }]),
    vertexShader:`varying vec3 vWP; #include <common>
      #include <fog_pars_vertex>
      void main(){ vec4 w=modelMatrix*vec4(position,1.); vWP=w.xyz; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`.replace('varying vec3 vWP; #include','varying vec3 vWP;\n#include'),
    fragmentShader:`varying vec3 vWP; uniform vec3 uDalam,uDangkal; ${UN} ${DERAU} ${PBR} ${LANGIT}
      #include <common>
      #include <fog_pars_fragment>
      float tg(vec2 p){ return ns(p*.35+vec2(uT*.25,uT*.13))*.55+ns(p*.9-vec2(uT*.31,-uT*.2))*.3+ns(p*2.3+uT*.4)*.15; }
      void main(){ vec3 V=cameraPosition-vWP; float jr=length(V); V/=jr; float e=.35, h0=tg(vWP.xz), am=1.7/(1.+jr*.022); vec3 N=normalize(vec3((h0-tg(vWP.xz+vec2(e,0.)))*am,1.,(h0-tg(vWP.xz+vec2(0.,e)))*am));
        if (uHujan>.02&&jr<60.) { vec2 tt=tetes(vWP.xz*.7)*uHujan*.35*smoothstep(60.,20.,jr); N=normalize(N+vec3(tt.x,0.,tt.y)); } float nv=clamp(dot(N,V),0.,1.), fr=.05+.33*pow(1.-nv,2.6); vec3 R=reflect(-V,N); R.y=abs(R.y); vec3 lg=uHdrA.y>.5?min(fotoLangit(normalize(R+vec3(0.,.03,0.))),vec3(2.5)):mix(uBawah,uAtas,smoothstep(.02,.6,R.y)); vec4 pr=mC*vec4(vWP,1.); vec2 uv=pr.xy/pr.w+N.xz*.055; vec3 rf=mix(lg,min(texture2D(tC,uv).rgb,vec3(4.)),uCA);
        vec3 air=mix(uDalam,uDangkal,clamp(.05+.75*h0,0.,1.))*1.12; air=mix(air,vec3(dot(air,vec3(.33)))*vec3(.75,.95,.92),uGelap*.65); vec3 c=mix(air*(.55+.45*dot(uWS,vec3(.33))),rf,fr); float grs=smoothstep(.035,.0,abs(fract(h0*4.+.1)-.5)-.0)*smoothstep(110.,15.,jr); c+=vec3(.9,1.,.97)*grs*.07;
        c+=uWS*pow(max(dot(R,uArah),0.),180.)*4.*(1.-uBasah*.8)+uWS*pow(max(dot(R,uArah),0.),14.)*.16; gl_FragColor=vec4(c,1.); ${KABUT.replace('.34*smoothstep','.0*smoothstep').replace('smoothstep(fogNear,fogFar,vFogDepth)','smoothstep(fogNear*1.5,fogFar*3.2,vFogDepth)')}
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }); }
export const pakaiU = m => { for (const k in U) m.uniforms[k]=U[k]; return m; };

/* Buih di garis pantai. uv.x = jarak dari pantai (0 darat, 1 laut) */
export const matBuih = () => new T.ShaderMaterial({ transparent:true, depthWrite:false, uniforms:{ ...U }, vertexShader:'varying vec2 vv; varying vec3 vWP; attribute float tepi; void main(){ vec4 w=modelMatrix*vec4(position,1.); vWP=w.xyz; vv=vec2(tepi,0.); gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader:`varying vec2 vv; varying vec3 vWP; ${UN} ${DERAU} void main(){ float x=vv.x+(ns(vWP.xz*.5)-.5)*.22+.07*sin(uT*.9+ns(vWP.xz*.12)*6.); float a=0.; for (int i=0;i<3;i++) { float k=fract(float(i)/3.-uT*.055); float w=.05+.05*k; a+=smoothstep(w,0.,abs(x-k*.95))*(1.-k)*(.45+.55*ns(vWP.xz*1.8+uT*.3)); } a+=smoothstep(.2,.06,x)*.75; float jr=length(cameraPosition-vWP); gl_FragColor=vec4(mix(vec3(1.),uWS,.25),clamp(a,0.,.92)*smoothstep(230.,90.,jr)*smoothstep(1.,.75,vv.x));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` });

const hitam=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1); hitam.needsUpdate=true; // pengganti selama cermin sendiri sedang digambar
/* Cermin planar: gambar dunia dari bawah bidang y=h */
export class Cermin {
  constructor(R) { this.R=R; this.rt=new T.WebGLRenderTarget(512,256,{type:T.HalfFloatType}); this.k=new T.PerspectiveCamera(); this.bidang=new T.Plane(); this.q=new T.Vector4(); U.tC.value=this.rt.texture; }
  ukuran(w,h) { this.rt.setSize(Math.max(2,w|0),Math.max(2,h|0)); }
  gambar(S, K, h, sembunyi) { const n=_n.set(0,1,0), p0=_a.set(K.position.x,h,K.position.z), v=this.k, cp=_b.setFromMatrixPosition(K.matrixWorld); if (cp.y<=h+.02) return false;
    const rot=_r.extractRotation(K.matrixWorld), lihat=_c.set(0,0,-1).applyMatrix4(rot).add(cp); v.position.set(cp.x,2*h-cp.y,cp.z); v.up.set(0,1,0).applyMatrix4(rot).reflect(n); v.lookAt(lihat.x,2*h-lihat.y,lihat.z); v.near=K.near; v.far=K.far; v.updateMatrixWorld(); v.projectionMatrix.copy(K.projectionMatrix);
    U.mC.value.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    this.bidang.setFromNormalAndCoplanarPoint(n,p0).applyMatrix4(v.matrixWorldInverse); const c=this.q.set(this.bidang.normal.x,this.bidang.normal.y,this.bidang.normal.z,this.bidang.constant), P=v.projectionMatrix, e=P.elements;
    const qx=(Math.sign(c.x)+e[8])/e[0], qy=(Math.sign(c.y)+e[9])/e[5], qz=-1, qw=(1+e[10])/e[14]; c.multiplyScalar(2/(c.x*qx+c.y*qy+c.z*qz+c.w*qw)); e[2]=c.x; e[6]=c.y; e[10]=c.z+1-.003; e[14]=c.w; v.projectionMatrixInverse.copy(P).invert();
    const lama=sembunyi.map(o=>o.visible); sembunyi.forEach(o=>o.visible=false); const au=this.R.shadowMap.autoUpdate; this.R.shadowMap.autoUpdate=false; const a=U.uCA.value,b=U.uCJ.value,m=U.uMenu.value.w, sw=U.uCS.value; U.uCS.value=0; U.tC.value=hitam; U.uCA.value=U.uCJ.value=U.uMenu.value.w=0;
    this.R.setRenderTarget(this.rt); this.R.clear(); this.R.render(S,v); this.R.setRenderTarget(null); U.uCA.value=a; U.uCJ.value=b; U.uCS.value=sw; U.tC.value=this.rt.texture; U.uMenu.value.w=m; this.R.shadowMap.autoUpdate=au; sembunyi.forEach((o,i)=>o.visible=lama[i]); return true; } }
const _n=new T.Vector3(),_a=new T.Vector3(),_b=new T.Vector3(),_c=new T.Vector3(),_r=new T.Matrix4();

/* Pasca-proses: bloom, berkas cahaya, fokus, blur gerak, garis kecepatan, warna film */
const VS='varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const lolos=(fs,un)=>new T.ShaderMaterial({ vertexShader:VS, fragmentShader:'varying vec2 v; '+fs, uniforms:un, depthTest:false, depthWrite:false, toneMapped:false });
export class Pasca {
  constructor(R) { this.R=R; const o={type:T.HalfFloatType,depthBuffer:false}; this.b=[2,4,8,16,32].map(()=>new T.WebGLRenderTarget(2,2,o)); this.u=[2,4,8,16].map(()=>new T.WebGLRenderTarget(2,2,o)); this.s=new T.WebGLRenderTarget(2,2,o); this.f=[0,1].map(()=>new T.WebGLRenderTarget(2,2,o)); this.a=[0,1].map(()=>new T.WebGLRenderTarget(2,2,o)); this.kam=new T.OrthographicCamera(-1,1,1,-1,0,1); this.q=new T.Mesh(new T.PlaneGeometry(2,2)); this.q.frustumCulled=false; this.sc=new T.Scene(); this.sc.add(this.q);
    this.mTerang=lolos(`uniform sampler2D t; uniform vec2 p; uniform float uE; void main(){ vec3 c=vec3(0.); for (int i=0;i<4;i++) { vec2 o=vec2(mod(float(i),2.)*2.-1.,floor(float(i)/2.)*2.-1.); vec4 q=texture2D(t,v+o*p); vec3 a=min(q.rgb,vec3(9.)); float l=max(a.r,max(a.g,a.b)), em=clamp(q.a-1.,0.,1.); a*=max(max(l-1.15,0.)/max(l,.001)*.8,em*uE); c+=a/(1.+.1*l); } c*=.25; gl_FragColor=vec4(c,1.); }`,{t:{value:null},p:{value:new T.Vector2()},uE:{value:.8}});
    this.mTurun=lolos(`uniform sampler2D t; uniform vec2 p; void main(){ vec3 c=texture2D(t,v).rgb*4.; c+=texture2D(t,v+p).rgb+texture2D(t,v-p).rgb+texture2D(t,v+vec2(p.x,-p.y)).rgb+texture2D(t,v+vec2(-p.x,p.y)).rgb; gl_FragColor=vec4(c/8.,1.); }`,{t:{value:null},p:{value:new T.Vector2()}});
    this.mNaik=lolos(`uniform sampler2D t,d; uniform vec2 p; uniform float s; void main(){ vec3 c=texture2D(t,v+vec2(-p.x*2.,0.)).rgb+texture2D(t,v+vec2(p.x*2.,0.)).rgb+texture2D(t,v+vec2(0.,p.y*2.)).rgb+texture2D(t,v+vec2(0.,-p.y*2.)).rgb+2.*(texture2D(t,v+p).rgb+texture2D(t,v-p).rgb+texture2D(t,v+vec2(p.x,-p.y)).rgb+texture2D(t,v+vec2(-p.x,p.y)).rgb); gl_FragColor=vec4(c/12.*s+texture2D(d,v).rgb,1.); }`,{s:{value:1},t:{value:null},d:{value:null},p:{value:new T.Vector2()}});
    this.mSinar=lolos(`uniform sampler2D t; uniform vec2 m; uniform float k; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } void main(){ vec2 d=(m-v)/22.*.92; vec2 q=v+d*h(v*91.); float w=1.; vec3 c=vec3(0.); for (int i=0;i<22;i++) { vec3 a=min(texture2D(t,clamp(q,.001,.999)).rgb,vec3(3.)); float l=dot(a,vec3(.33)); c+=a*smoothstep(.75,1.7,l)*w; w*=.93; q+=d; } float jr=length((v-m)*vec2(1.5,1.)); gl_FragColor=vec4(c/22.*k*smoothstep(1.25,.05,jr),1.); }`,{t:{value:null},m:{value:new T.Vector2()},k:{value:1}});
    // Cahaya volumetrik: telusuri udara dari kamera, tanya peta bayangan matahari di tiap langkah
    this.mUdara=new T.ShaderMaterial({ vertexShader:VS, depthTest:false, depthWrite:false, toneMapped:false, uniforms:{ dp:{value:null},sh:{value:null},iv:{value:new T.Matrix4()},sm:{value:new T.Matrix4()},ck:{value:new T.Vector3()},ar:U.uArah,ws:U.uWS,uT:U.uT,k:{value:1},kl:{value:14} }, fragmentShader:`varying vec2 v; uniform sampler2D dp,sh; uniform mat4 iv,sm; uniform vec3 ck,ar,ws; uniform float k,kl,uT;
      #include <common>
      #include <packing>
      ${DERAU}
      void main(){ vec4 q=iv*vec4(v*2.-1.,texture2D(dp,v).r*2.-1.,1.); vec3 P=q.xyz/q.w, D=P-ck; float jl=length(D), L=min(jl,52.); D=normalize(D); float c=dot(D,ar), g=.62, f=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.3+.12; float st=L/kl, j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), a=0.;
        for (float i=0.;i<20.;i++) { if (i>=kl) break; vec3 w=ck+D*(i+j)*st; vec4 s=sm*vec4(w,1.); s.xyz/=s.w; float t=1.; if (s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.&&s.z<1.) t=step(s.z-.0006,unpackRGBAToDepth(texture2D(sh,s.xy))); a+=t*exp(-max(w.y-3.,0.)*.07)*(.55+.9*ns(w.xz*.13+vec2(uT*.22,w.y*.2))); }
        gl_FragColor=vec4(ws*a*st*f*k*(jl>900.?.55:1.),1.); }` });
    this.mAkhir=lolos(`uniform sampler2D t,bl,sn,fk,dp,ud; uniform float uB,uU,uH,uS,uF,uV,uW,jd,jf,fokus,asp; uniform vec3 gBy,gTr; uniform float gS,gK,gE;
      vec3 RO(vec3 x){ vec3 a=x*(x+.0245786)-.000090537; vec3 b=x*(.983729*x+.4329510)+.238081; return a/b; }
      vec3 aces(vec3 c){ const mat3 A=mat3(vec3(.59719,.07600,.02840),vec3(.35458,.90834,.13383),vec3(.04823,.01566,.83777)); const mat3 B=mat3(vec3(1.60475,-.10208,-.00327),vec3(-.53108,1.10813,-.07276),vec3(-.07367,-.00605,1.07602)); return clamp(B*RO(A*c/.6),0.,1.); }
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      // Titik air di lensa: menempel, lalu meluncur turun
      vec2 lensa(vec2 p){ vec2 o=vec2(0.); for (int i=0;i<2;i++) { float k=5.+float(i)*4.; vec2 q=p*vec2(k*1.6,k); float kol=floor(q.x), a=h(vec2(kol,float(i)+2.)); q.y+=uW*(.12+.3*a)+a*9.; vec2 c=vec2(kol,floor(q.y)); float n=h(c+7.); if (n>.45) continue; vec2 g=fract(q)-vec2(.3+.4*h(c+1.),.5); g.x/=1.6; float s=.05+.13*h(c+4.), d=length(g*vec2(1.,.8)); o-=g/s*smoothstep(s,s*.45,d)*.022; } return o; }
      void main(){ vec2 w=v; if (uH>.02) w=clamp(v+lensa(vec2(v.x*asp,v.y))*uH*smoothstep(.12,.5,length(v-vec2(.5,.45))),.001,.999); vec2 r=v-vec2(.5,.5), ra=r*vec2(asp,1.)/max(asp,1.)*1.35; float tepi=smoothstep(.3,.95,length(ra)*1.25); vec3 c=vec3(0.); float g=uV*tepi*.017; if (g>.0006) { float j=h(v*317.)*.5; for (int i=0;i<6;i++) c+=texture2D(t,w-r*g*(float(i)+j)/6.*1.6).rgb; c/=6.; } else c=texture2D(t,w).rgb;
        if (uF>.001) { float z=texture2D(dp,v).r; z=jd*jf/(jf-z*(jf-jd)); float co=smoothstep(1.4,24.,abs(z-fokus))*uF; c=mix(c,texture2D(fk,v).rgb,co); }
        vec3 vl=texture2D(ud,v).rgb*uU; c=c*(1.-clamp(dot(vl,vec3(.3)),0.,.35))+vl; c+=texture2D(bl,v).rgb*uB+texture2D(sn,v).rgb*uS;
        c*=1.12; c=aces(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,gS); c*=mix(gBy,gTr,smoothstep(.04,.72,l)); if (gE>0.) { float lt=smoothstep(1.25,.1,length(r-vec2(0.,.12))); vec3 em=vec3(1.,.72,.34); c=mix(c,1.-(1.-c)*(1.-em*.34*lt),gE*.52); c=mix(c,c*vec3(1.08,.985,.84),gE*.6); c+=vec3(.022,.01,.016)*gE*(1.-l); } c=clamp(c,0.,1.); c=c+(c*c*(3.-2.*c)-c)*gK; c*=1.-.26*pow(smoothstep(.35,1.05,length(r*vec2(1.12,1.))*1.4),2.);
        c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c)); gl_FragColor=vec4(c+(h(v*731.+uW)-.5)/255.,1.); }`,
      { ud:{value:null},uU:{value:0},uH:{value:0},t:{value:null},bl:{value:null},sn:{value:null},fk:{value:null},dp:{value:null},uB:{value:.9},uS:{value:0},uF:{value:0},uV:{value:0},uW:{value:0},jd:{value:.1},jf:{value:1000},fokus:{value:4},asp:{value:1},gBy:{value:new T.Vector3(1,1,1)},gTr:{value:new T.Vector3(1,1,1)},gS:{value:1.15},gK:{value:.16},gE:{value:0} });
    this.kosong=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1); this.kosong.needsUpdate=true; }
  ukuran(w,h,contoh) { w=Math.max(2,w|0); h=Math.max(2,h|0); if (!this.rt||this.rt.samples!==contoh) { this.rt?.dispose(); this.rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:contoh}); this.rt.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType); } else this.rt.setSize(w,h); this.w=w; this.h=h; const z=(r,k)=>r.setSize(Math.max(2,w/k|0),Math.max(2,h/k|0)); this.b.forEach((r,i)=>z(r,2<<i)); this.u.forEach((r,i)=>z(r,2<<i)); z(this.s,4); this.f.forEach(r=>z(r,3)); this.a.forEach(r=>z(r,4)); }
  jalan(m, ke) { this.q.material=m; this.R.setRenderTarget(ke); this.R.render(this.sc,this.kam); }
  gambar(S, K, o) { const R=this.R, {b,u}=this, A=this.mAkhir.uniforms, au=R.shadowMap.autoUpdate; R.setRenderTarget(this.rt); R.render(S,K); R.shadowMap.autoUpdate=false;
    const t=this.rt.texture, px=(m,r)=>m.uniforms.p.value.set(1/r.width,1/r.height); this.mTerang.uniforms.t.value=t; px(this.mTerang,this.rt); this.jalan(this.mTerang,b[0]); for (let i=1;i<5;i++) { this.mTurun.uniforms.t.value=b[i-1].texture; px(this.mTurun,b[i-1]); this.jalan(this.mTurun,b[i]); }
    for (let i=3;i>=0;i--) { const n=this.mNaik.uniforms, a=i===3?b[4]:u[i+1]; n.s.value=[.75,.95,1.1,1.2][i]; n.t.value=a.texture; n.d.value=b[i].texture; px(this.mNaik,a); this.jalan(this.mNaik,u[i]); }
    let sinar=0; if (o.sinar) { const p=_a.copy(U.uArah.value).multiplyScalar(900).add(K.position).project(K), depan=_b.set(0,0,-1).applyQuaternion(K.quaternion).dot(U.uArah.value); if (depan>.1&&Math.abs(p.x)<1.7&&Math.abs(p.y)<1.9) { sinar=Math.min(1,(depan-.1)*2.2); this.mSinar.uniforms.t.value=t; this.mSinar.uniforms.m.value.set(p.x*.5+.5,p.y*.5+.5); this.jalan(this.mSinar,this.s); } }
    if (o.fokus) { this.mTurun.uniforms.t.value=t; this.mTurun.uniforms.p.value.set(2.2/this.w,2.2/this.h); this.jalan(this.mTurun,this.f[0]); for (let i=0;i<4;i++) { const a=this.f[i%2]; this.mTurun.uniforms.t.value=a.texture; this.mTurun.uniforms.p.value.set((1.2+i*.7)/a.width,(1.2+i*.7)/a.height); this.jalan(this.mTurun,this.f[(i+1)%2]); } }
    const pb=o.udara>0&&o.surya?.shadow.map?.texture; if (pb) { const m=this.mUdara.uniforms; m.dp.value=this.rt.depthTexture; m.sh.value=pb; m.sm.value.copy(o.surya.shadow.matrix); m.iv.value.copy(K.projectionMatrix).multiply(K.matrixWorldInverse).invert(); m.ck.value.setFromMatrixPosition(K.matrixWorld); m.k.value=o.redup?.0052:.0085; m.kl.value=o.langkah||14; this.jalan(this.mUdara,this.a[0]); for (let i=0;i<2;i++) { const s=this.a[i%2]; this.mTurun.uniforms.t.value=s.texture; this.mTurun.uniforms.p.value.set(1.5/s.width,1.5/s.height); this.jalan(this.mTurun,this.a[(i+1)%2]); } }
    A.ud.value=pb?this.a[0].texture:this.kosong; A.uU.value=pb?o.udara:0; A.uH.value=o.lensa||0; A.t.value=t; A.bl.value=u[0].texture; A.sn.value=sinar?this.s.texture:this.kosong; A.fk.value=o.fokus?this.f[0].texture:this.kosong; A.dp.value=this.rt.depthTexture; A.uS.value=sinar*(o.kuatSinar||.5); A.uB.value=o.bloom; A.uF.value=o.fokus?1:0; A.uV.value=o.laju||0; A.uW.value=U.uT.value%100; if (o.warna) { A.gBy.value.set(...o.warna.bayang); A.gTr.value.set(...o.warna.terang); A.gS.value=o.warna.sat; A.gK.value=o.warna.kon; A.gE.value=o.emas; } A.jd.value=K.near; A.jf.value=K.far; A.fokus.value=o.fokus||4; A.asp.value=this.w/this.h; this.jalan(this.mAkhir,null); R.shadowMap.autoUpdate=au; } }

// Muat gambar HDRI (disimpan dalam skala log supaya rentang terangnya utuh)
const kas = {};
export const muatLangit = (f, kecil) => kas[f] ??= new Promise((ya,tidak) => new T.TextureLoader().load(`aset/langit-${f}${kecil?'-kecil':''}.webp`, t => { t.colorSpace=T.NoColorSpace; t.generateMipmaps=false; t.minFilter=T.LinearFilter; t.wrapS=T.RepeatWrapping; ya(t); }, undefined, tidak));
