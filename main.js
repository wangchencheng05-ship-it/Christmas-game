import * as THREE from 'three';
import { mountGames } from './games.js';
const $=s=>document.querySelector(s);
const canvasHost=$('#scene');
const app=$('#app');
const hint=$('#objectHint');
let freePlay=true, audioEnabled=false, audioCtx, scene, camera, renderer, clock, raycaster, pointer, calendarGroup, train, globe, tree, fireplaceLight, aurora, fireMeshes=[], treeLights=[], snowPoints, snowPositions, starMesh, carousel, bookGroup;
let focusTarget=null, hovering=null, dragging=false, down={x:0,y:0}, look={x:0,y:0}, targetLook={x:0,y:0}, cameraTarget=new THREE.Vector3(0,2.6,-1.5), desiredCameraTarget=new THREE.Vector3(0,2.6,-1.5), cameraPosition=new THREE.Vector3(0,4.55,12.4), desiredCameraPosition=new THREE.Vector3(0,4.55,12.4);
const solid=[];const clickable=new Map();let frames=0;
const C={wall:0x173a30,wallDark:0x0a1e1e,wood:0x5a3223,woodLight:0x986441,gold:0xddb978,red:0xa32a32,cream:0xe7d7b8,glass:0xb4ddef};
const mat=(color,roughness=.65,metalness=0,extra={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});
const matPhysical=(color,roughness=.22,metalness=.25,extra={})=>new THREE.MeshPhysicalMaterial({color,roughness,metalness,...extra});
const materials={wall:mat(C.wall,.95),dark:mat(0x1c221d,.95),floor:mat(C.wood,.8),wood:mat(C.woodLight,.63),woodDark:mat(C.wood,.75),gold:matPhysical(C.gold,.22,.78),brass:matPhysical(0xcea969,.26,.82),white:mat(C.cream,.67),red:matPhysical(C.red,.45,.08),redVelvet:mat(0x651922,.97),green:mat(0x143726,.91),needle:mat(0x0b422c,.96),glass:matPhysical(C.glass,.03,.0,{transparent:true,opacity:.28,depthWrite:false,side:THREE.DoubleSide}),ornament:matPhysical(0xeebd64,.12,.48),brick:mat(0x693e2f,.91),black:mat(0x151712,.85),iron:matPhysical(0x1e2526,.35,.8),ivory:matPhysical(0xf5e4c3,.38,.05),starlight:new THREE.MeshBasicMaterial({color:0xffe4a2}),treeLight:new THREE.MeshBasicMaterial({color:0xffddaa}),night:new THREE.MeshBasicMaterial({color:0x07142e,side:THREE.DoubleSide})};
function createTexture(kind){const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d');let seed=1234;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 if(kind==='wood'){x.fillStyle='#966744';x.fillRect(0,0,512,512);for(let i=0;i<140;i++){x.strokeStyle=`rgba(${45+Math.floor(rand()*50)},${23+Math.floor(rand()*18)},${9+Math.floor(rand()*20)},${.03+rand()*.18})`;x.lineWidth=1+rand()*3;let y=rand()*512;x.beginPath();x.moveTo(0,y);for(let k=0;k<25;k++)x.lineTo(k*22,y+Math.sin(k*.9+i)*2+rand()*2);x.stroke();}}
 if(kind==='wall'){x.fillStyle='#1c4235';x.fillRect(0,0,512,512);for(let i=0;i<35000;i++){let v=rand()*100; x.fillStyle=`rgba(${v<50?'255,231,180':'0,0,0'},${rand()*.035})`;x.fillRect(rand()*512,rand()*512,1+rand()*3,1+rand()*3)}x.strokeStyle='rgba(230,194,134,.05)';for(let k=0;k<30;k++){x.beginPath();x.moveTo(rand()*512,0);x.lineTo(rand()*512,512);x.stroke();}}
 if(kind==='brick'){x.fillStyle='#34241f';x.fillRect(0,0,512,512);for(let row=0;row<11;row++){const bh=45;const off=row%2?40:0;for(let col=-1;col<9;col++){let xx=col*76+off,yy=row*46;const v=rand()*.22;x.fillStyle=`rgb(${Math.floor(95+v*160)},${Math.floor(52+v*70)},${Math.floor(38+v*50)})`;x.fillRect(xx+2,yy+2,72,bh-3);x.strokeStyle='rgba(255,217,184,.12)';x.strokeRect(xx+2,yy+2,72,bh-3)}}}
 if(kind==='rug'){x.fillStyle='#681c23';x.fillRect(0,0,512,512);for(let i=0;i<16;i++){x.strokeStyle=i%2?'#b98c5c':'#d1a977';x.globalAlpha=.32;x.lineWidth=i%2?2:1;x.strokeRect(i*5,i*5,512-i*10,512-i*10)}x.globalAlpha=1;for(let i=0;i<300;i++){x.fillStyle=rand()>.5?'rgba(237,198,138,.2)':'rgba(22,0,0,.2)';x.fillRect(rand()*512,rand()*512,2,2)}}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;}
const woodTex=createTexture('wood'),wallTex=createTexture('wall'),brickTex=createTexture('brick'),rugTex=createTexture('rug');
function box(parent,w,h,d,x,y,z,m,opts={}){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=opts.shadow!==false;o.receiveShadow=true;parent.add(o);return o}
function sphere(parent,r,x,y,z,m,detail=16){const o=new THREE.Mesh(new THREE.SphereGeometry(r,detail,Math.max(12,Math.floor(detail*.75))),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function cylinder(parent,rt,rb,h,x,y,z,m,sides=16){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,sides),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function cone(parent,r,h,x,y,z,m,segments=12){const o=new THREE.Mesh(new THREE.ConeGeometry(r,h,segments),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function plane(parent,w,h,x,y,z,m){const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);o.position.set(x,y,z);parent.add(o);return o}
function torus(parent,r,t,x,y,z,m){const o=new THREE.Mesh(new THREE.TorusGeometry(r,t,8,32),m);o.position.set(x,y,z);parent.add(o);return o}
function labelTexture(text,style={}){let c=document.createElement('canvas');c.width=1024;c.height=512;const ctx=c.getContext('2d');ctx.fillStyle=style.bg||'#3d211f';ctx.fillRect(0,0,1024,512);ctx.strokeStyle=style.border||'#d8ac69';ctx.lineWidth=14;ctx.strokeRect(18,18,988,476);ctx.lineWidth=3;ctx.strokeRect(40,40,944,432);ctx.fillStyle=style.color||'#f4ddb1';ctx.font=`${style.font||'bold 98px Georgia'}`;ctx.textAlign='center';ctx.textBaseline='middle';const lines=text.split('\n');lines.forEach((l,i)=>ctx.fillText(l,512,256+(i-(lines.length-1)/2)*120));let t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
function labelPlane(parent,text,w,h,x,y,z,style){const mesh=plane(parent,w,h,x,y,z,new THREE.MeshBasicMaterial({map:labelTexture(text,style),side:THREE.DoubleSide}));return mesh}
function mark(group,key){group.userData.pick=key; clickable.set(key,group);group.traverse(child=>{if(child.isMesh)solid.push(child)});return group}
function group(name,x=0,y=0,z=0){const g=new THREE.Group();g.name=name;g.position.set(x,y,z);scene.add(g);return g}
function sceneSetup(){scene=new THREE.Scene();scene.background=new THREE.Color(0x080e13);scene.fog=new THREE.FogExp2(0x071217,.025);camera=new THREE.PerspectiveCamera(42,1,.1,150);camera.position.copy(cameraPosition);camera.lookAt(cameraTarget);renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.7));renderer.setSize(canvasHost.clientWidth,canvasHost.clientHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.7;renderer.outputColorSpace=THREE.SRGBColorSpace;canvasHost.appendChild(renderer.domElement);clock=new THREE.Clock();raycaster=new THREE.Raycaster();pointer=new THREE.Vector2();const hemi=new THREE.HemisphereLight(0x8cb2c0,0x2f251d,1.55);scene.add(hemi);const moon=new THREE.DirectionalLight(0xa6bfe6,1.2);moon.position.set(6,8,9);moon.castShadow=true;moon.shadow.mapSize.set(1024,1024);moon.shadow.camera.left=-16;moon.shadow.camera.right=16;moon.shadow.camera.top=15;moon.shadow.camera.bottom=-15;moon.shadow.bias=-.0003;scene.add(moon);const central=new THREE.PointLight(0xffbd70,100,18,2);central.position.set(1,4.3,2.4);central.castShadow=true;central.shadow.mapSize.set(512,512);scene.add(central);const fill=new THREE.PointLight(0xffe1a7,48,13,2);fill.position.set(-4.5,3.5,-1);scene.add(fill);const cool=new THREE.PointLight(0x446fae,24,13,2);cool.position.set(5,3,-2);scene.add(cool);onResize();}
function constructRoom(){const root=group('The Christmas study');let wallMaterial=mat(0xffffff,.9,0,{map:wallTex});box(root,17,7,.25,0,3.2,-4.9,wallMaterial);box(root,.25,7,11,-8.5,3.2,.2,wallMaterial);box(root,.25,7,11,8.5,3.2,.2,wallMaterial);let floorMat=mat(0xb47a54,.76,0,{map:woodTex});floorMat.map.repeat.set(5,5);box(root,17,.23,12,0,-.1,1,floorMat);let rug=mat(0xb1a1a1,.98,0,{map:rugTex});const r=box(root,9.6,.04,4.0,-.4,.035,2.5,rug);r.rotation.y=.03;
 // wood wainscot and floor trim
 for(let i=-8;i<=8;i+=1.1)box(root,.04,1.36,.07,i,.72,-4.72,materials.woodDark,{shadow:false});box(root,16.9,.14,.18,0,1.43,-4.69,materials.wood);box(root,16.9,.22,.2,0,.14,-4.67,materials.woodDark);
 for(let i=-8;i<=8;i+=.7){box(root,.018,.5,.05,i,1.75,-4.64,materials.brass,{shadow:false})}
 // ceiling mouldings
 box(root,17,.15,.34,0,6.25,-4.74,materials.gold);box(root,.15,6.3,11,-8.34,3.15,.2,materials.woodDark);
 // painting over fireplace
 const painting=group('Winter landscape painting',.65,4.68,-4.67);box(painting,3.1,1.55,.12,0,0,0,materials.gold);const artMat=new THREE.MeshBasicMaterial({map:labelTexture('WINTER\nWONDERLAND',{bg:'#584436',color:'#e0bea1',font:'bold 72px Georgia'}),side:THREE.DoubleSide});plane(painting,2.86,1.33,0,0,.08,artMat);
 // wall lamps
 for(const x of [-2.6,4.3]){const g=group('wall candle',x,3.9,-4.55);box(g,.17,.85,.18,0,.18,0,materials.gold);cylinder(g,.08,.08,.6,0,0,.2,materials.ivory);sphere(g,.10,0,.38,.2,new THREE.MeshBasicMaterial({color:0xffb54a}));const l=new THREE.PointLight(0xffb86a,11,3);l.position.set(0,.4,.4);g.add(l)}
}
function makeTree(){tree=group('Christmas tree',-4.7,0,-1.8);cylinder(tree,.26,.38,.9,0,.45,0,materials.woodDark,12);for(let layer=0;layer<6;layer++){const base=.56+layer*.56;const rad=.55+layer*.24;const m=mat([0x0a422b,0x0d4830,0x154c33][layer%3],.9);cone(tree,rad,1.48,0,base+.72,0,m,18);const row=9+layer*5;for(let i=0;i<row;i++){const ang=i/row*Math.PI*2, rr=rad*.82*(.7+Math.random()*.22);const y=base+.28+(Math.random()-.5)*.35;const bx=Math.cos(ang)*rr,bz=Math.sin(ang)*rr;const needle=cone(tree,.13,.40,bx,y,bz,materials.needle,6);needle.rotation.z=Math.cos(ang)*.4;needle.rotation.x=-Math.sin(ang)*.4}}
 for(let i=0;i<90;i++){const y=.85+Math.random()*3.8;const rad=.23+(4.8-y)*.23;const a=i*2.39996;const x=Math.cos(a)*rad,z=Math.sin(a)*rad;const light=sphere(tree,.043+Math.random()*.025,x,y,z,new THREE.MeshBasicMaterial({color:[0xfff1c6,0xffc16f,0xff7274,0x8bdcf7][i%4]}),8);treeLights.push(light);if(i%8===0){const bulb=new THREE.PointLight(0xffde94,.9,1.0);bulb.position.set(x,y,z);tree.add(bulb)}}
 for(let i=0;i<38;i++){const y=.9+Math.random()*3.6,r=.25+(4.65-y)*.23,a=Math.random()*Math.PI*2;const m=matPhysical([0xb42c32,0xe6bd6c,0xc8d1c1,0x6b90a5][i%4],.11,.55);const ball=sphere(tree,.095+Math.random()*.06,Math.cos(a)*r,y,Math.sin(a)*r,m,14);cylinder(tree,.027,.027,.05,ball.position.x,ball.position.y+.12,ball.position.z,materials.gold,10)}
 // spiral gold garland
 const pts=[];for(let i=0;i<130;i++){const y=.75+i/129*4.05,r=.23+(4.65-y)*.235,a=i/129*10*Math.PI;pts.push(new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r))}const garland=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),320,.024,6,false),materials.gold);tree.add(garland);
 const shape=new THREE.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2;const r=i%2?.13:.31;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?shape.lineTo(x,y):shape.moveTo(x,y)}shape.closePath();const starGeo=new THREE.ExtrudeGeometry(shape,{depth:.09,bevelEnabled:true,bevelThickness:.035,bevelSize:.028,bevelSegments:2});starMesh=new THREE.Mesh(starGeo,materials.gold);starMesh.position.set(0,4.85,0);starMesh.rotation.y=.3;tree.add(starMesh);const topGlow=new THREE.PointLight(0xffd877,6,3);topGlow.position.set(0,4.9,0);tree.add(topGlow);
 mark(tree,'tree');}
function makeFireplace(){const f=group('Marble fireplace',.4,0,-4.42);box(f,3.75,3.15,.85,0,1.5,0,mat(0xb8a68a,.8));box(f,4.18,.22,1.2,0,3.15,.16,materials.wood);box(f,4.2,.11,1.16,0,3.33,.18,materials.gold);box(f,4,.38,.5,0,.22,.35,materials.woodDark);
 const hearth=box(f,2.4,2.0,.3,0,1.36,.49,materials.brick);hearth.visible=false;
 const bricks=mat(0xffffff,.97,0,{map:brickTex});bricks.map.repeat.set(2,1.3);box(f,2.86,2.3,.04,0,1.45,.55,bricks);box(f,2.32,1.78,.08,0,1.2,.61,materials.black);box(f,2.62,.12,.13,0,2.17,.62,materials.woodDark);for(const x of [-1.16,1.16])box(f,.12,1.9,.1,x,1.28,.64,materials.gold);
 for(let i=0;i<5;i++){const log=cylinder(f,.12,.12,.84,-.48+i*.22,.56,.83,materials.woodDark,10);log.rotation.z=Math.PI/2+(i%2)*.15}
 fireplaceLight=new THREE.PointLight(0xff802b,18,6,2);fireplaceLight.position.set(0,1.1,1.1);f.add(fireplaceLight);
 for(let i=0;i<7;i++){const flame=new THREE.Mesh(new THREE.ConeGeometry(.15+Math.random()*.13,.8+Math.random()*.4,9),new THREE.MeshBasicMaterial({color:[0xffa23a,0xff6728,0xffd66b][i%3],transparent:true,opacity:.72,depthWrite:false}));flame.position.set(-.8+i*.26,.86,.79);f.add(flame);fireMeshes.push(flame)}
 // festive stockings with round toes
 for(let i=0;i<4;i++){const x=-1.35+i*.88;const stocking=group('stocking',.4+x,2.88,-3.7);box(stocking,.29,.53,.11,0,-.25,0,materials.red);box(stocking,.34,.13,.13,0,.05,0,materials.ivory);const toe=box(stocking,.3,.22,.13,.12,-.49,0,materials.red);toe.rotation.z=-.32;}
 // garland mantle leaves & berries
 for(let i=0;i<38;i++){const x=-1.9+i*.1;sphere(f,.09,x,3.38,.45,materials.green,9);if(i%4===0)sphere(f,.045,x,3.48,.51,materials.red,8)}
 mark(f,'fireplace');}
function makeWindow(){const w=group('Aurora window',5.33,3.4,-4.59);const night=new THREE.MeshBasicMaterial({color:0x0b254a,side:THREE.DoubleSide});plane(w,2.65,3.65,0,0,-.05,night);aurora=plane(w,2.65,3.65,0,0,.0,new THREE.MeshBasicMaterial({color:0x168b7d,transparent:true,opacity:.18,side:THREE.DoubleSide}));const winGlass=plane(w,2.65,3.65,0,0,.05,materials.glass);winGlass.material=matPhysical(0x9ac5e2,.04,.08,{transparent:true,opacity:.12,depthWrite:false,side:THREE.DoubleSide,transmission:0.2});for(const x of [-1.42,1.42])box(w,.19,4.04,.28,x,0,.14,materials.wood);for(const y of [-1.93,1.93])box(w,3.1,.16,.28,0,y,.14,materials.wood);box(w,.12,3.96,.27,0,0,.17,materials.wood);box(w,3.07,.13,.27,0,0,.16,materials.wood);box(w,3.5,.25,.6,0,-2.08,.35,materials.wood);
 // red fabric with decorative folds
 for(let side of [-1,1]){const curtain=group('red curtain',5.33+side*1.42,3.36,-4.16);for(let i=0;i<5;i++){const panel=box(curtain,.19,3.85,.22,side*(i*.092),0,.02,mat(0x621923,.96));panel.rotation.z=side*.04*(i%3)}sphere(curtain,.15,side*.22,-.5,.2,materials.gold,12)}
 // winter wreath
 const wreath=group('wreath',5.35,3.23,-4.04);const wr=torus(wreath,.31,.12,0,0,0,materials.green);for(let i=0;i<13;i++){let a=i*Math.PI*2/13;sphere(wreath,.04,Math.cos(a)*.34,Math.sin(a)*.34,.06,materials.red,8)}
 // snowy star dots outside
 for(let i=0;i<48;i++){const x=(Math.random()-.5)*2.48,y=(Math.random()-.5)*3.48;const star=sphere(w,.015+Math.random()*.018,x,y,-.018,materials.starlight,6);star.castShadow=false}
 mark(w,'window');}
function makeCalendar(){calendarGroup=group('3D Advent calendar',-2.65,4.95,-4.47);box(calendarGroup,3.45,1.42,.28,0,0,0,materials.woodDark);box(calendarGroup,3.31,1.28,.12,0,0,.17,materials.gold);box(calendarGroup,3.16,1.12,.08,0,0,.26,materials.green);labelPlane(calendarGroup,'THE ADVENT CALENDAR',2.75,.24,0,.52,.32,{bg:'#17362f',border:'#17362f',font:'bold 56px Georgia'});
 for(let i=0;i<13;i++){const day=13+i,row=Math.floor(i/7),col=i%7;const x=-1.31+col*.437,y=.19-row*.46;const m=matPhysical(i%3===0?0x902c30:0xa95b3b,.55,.12);const door=box(calendarGroup,.37,.4,.045,x,y,.35,m);door.userData.day=day;door.userData.pick='calendar';solid.push(door);labelPlane(calendarGroup,String(day),.2,.23,x,y,.377,{bg:'#8c4a37',border:'#8c4a37',font:'bold 180px Georgia'});sphere(calendarGroup,.018,x+.14,y,.391,materials.gold,8)}
 cylinder(calendarGroup,.055,.055,.08,0,.79,0,materials.gold);mark(calendarGroup,'calendar');}
function createGift(parent,x,y,z,w=.45,h=.42,d=.47,m=materials.red){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);box(g,w,h,d,0,h/2,0,m);box(g,w*.16,h+.025,d+.015,0,h/2,0,materials.gold);box(g,w+.02,h*.17,d+.025,0,h/2,0,materials.gold);const bow1=torus(g,.09,.025,-.05,h+.08,0,materials.gold);bow1.rotation.x=Math.PI/2;const bow2=torus(g,.09,.025,.05,h+.08,0,materials.gold);bow2.rotation.x=Math.PI/2;return g}
function makeGifts(){const g=group('presents',-4.75,.06,.9);for(let i=0;i<11;i++){const x=(Math.random()-.5)*2.3,z=(Math.random()-.5)*1.6;createGift(g,x,0,z,.3+Math.random()*.36,.3+Math.random()*.4,.3+Math.random()*.3,[materials.red,materials.green,materials.ivory][i%3])}mark(g,'gifts')}
function makeFurniture(){const t=group('Antique coffee table',.2,0,2.05);box(t,5.5,.23,1.85,0,1.25,0,materials.wood);box(t,5.28,.04,1.68,0,1.39,0,materials.gold);for(let x of [-2.37,2.37])for(let z of [-.67,.67])cylinder(t,.12,.1,1.15,x,.59,z,materials.woodDark,12);box(t,4.75,.12,1.15,0,.34,0,materials.woodDark);
 const rug=group('rug decoration',0,.035,2.3);let rugMaterial=mat(0xb98d72,.98,0,{map:rugTex});box(rug,7.5,.03,3.1,0,0,0,rugMaterial);
 // lamp and tiny table on left, bookcase
 const b=group('antique bookcase',-7.25,0,-3.72);box(b,1.85,4.48,.78,0,2.25,0,materials.woodDark);for(let i=0;i<5;i++){box(b,1.83,.12,.8,0,.35+i*.88,.02,materials.wood);for(let j=0;j<10;j++){let w=.055+Math.random()*.08;box(b,w,.32+Math.random()*.37,.45,-.76+j*.155,.48+i*.88,.1,[materials.red,materials.green,materials.gold,materials.ivory][j%4],{shadow:false})}}
 // lampshade next to tree
 const l=group('table lamp',-6.95,0,-.2);cylinder(l,.12,.12,1.0,0,.5,0,materials.gold);const shade=new THREE.Mesh(new THREE.CylinderGeometry(.20,.48,.55,24,1,true),mat(0xf4db9e,.7,0,{side:THREE.DoubleSide}));shade.position.y=1.3;l.add(shade);const point=new THREE.PointLight(0xffdf9c,6,3);point.position.y=1.35;l.add(point);
 // wall clock
 const clockGroup=group('clock',2.85,4.68,-4.51);const dial=cylinder(clockGroup,.32,.32,.06,0,0,0,materials.gold,36);dial.rotation.x=Math.PI/2;const face=plane(clockGroup,.53,.53,0,0,.04,mat(0xf3dbad,.45));cylinder(clockGroup,.015,.015,.34,0,.07,.075,materials.iron,8).rotation.z=.22;
}
function makeTableProps(){const g=group('table decor',.2,1.38,2.05);
 // vintage musical carousel
 carousel=new THREE.Group();carousel.position.set(-1.8,0,0);g.add(carousel);cylinder(carousel,.55,.55,.13,0,.09,0,materials.woodDark,32);cylinder(carousel,.49,.49,.07,0,.18,0,materials.gold,32);cylinder(carousel,.045,.045,.92,0,.68,0,materials.gold,12);const roof=cone(carousel,.62,.35,0,1.19,0,materials.red,16);cylinder(carousel,.56,.56,.06,0,.98,0,materials.gold,32);for(let i=0;i<5;i++){let a=i*Math.PI*2/5;const x=Math.cos(a)*.38,z=Math.sin(a)*.38;cylinder(carousel,.018,.018,.65,x,.56,z,materials.gold,8);const horse=box(carousel,.15,.15,.25,x,.48,z,materials.ivory);horse.rotation.y=-a;sphere(carousel,.09,x+.07,.56,z,materials.ivory,9)}const carouselLight=new THREE.PointLight(0xffcf81,6,2);carouselLight.position.y=.94;carousel.add(carouselLight);mark(carousel,'carousel');
 // snow globe with ceramic base and transparent glass shell
 globe=new THREE.Group();globe.position.set(1.88,0,.1);g.add(globe);cylinder(globe,.5,.56,.20,0,.1,0,materials.woodDark,32);cylinder(globe,.46,.45,.09,0,.23,0,materials.gold,32);const glass=sphere(globe,.53,0,.73,0,matPhysical(0xc5f3ff,.03,0,{transparent:true,opacity:.25,depthWrite:false,side:THREE.DoubleSide,transmission:0.7,thickness:.4,ior:1.4}),32);glass.castShadow=false;cone(globe,.22,.45,0,.63,0,materials.green,12);sphere(globe,.045,0,.91,0,materials.starlight,9);for(let i=0;i<14;i++)sphere(globe,.015,(Math.random()-.5)*.7,.45+Math.random()*.6,(Math.random()-.5)*.6,materials.ivory,7);mark(globe,'globe');
 // steaming mug
 const cup=group('milk',.7,1.42,1.44);const cupMesh=cylinder(cup,.19,.16,.38,0,.21,0,materials.ivory,20);const handle=torus(cup,.13,.04,.23,.2,0,materials.ivory);handle.rotation.y=Math.PI/2;mark(cup,'milk');
 // wish book
 bookGroup=new THREE.Group();bookGroup.position.set(-.1,.05,.28);g.add(bookGroup);bookGroup.rotation.y=-.15;box(bookGroup,.82,.08,.6,0,0,0,materials.redVelvet);box(bookGroup,.74,.025,.54,0,.065,0,materials.ivory);box(bookGroup,.83,.04,.6,0,.09,0,materials.redVelvet);labelPlane(bookGroup,'WISH\nBOOK',.48,.26,0,.13,.03,{bg:'#581e24',font:'bold 100px Georgia'}).rotation.x=-Math.PI/2;mark(bookGroup,'book');
 // cookies and plate
 const plate=group('cookies',.2,1.45,1.75);const disc=cylinder(plate,.39,.37,.048,0,0,0,materials.ivory,32);for(let i=0;i<5;i++){const a=i/5*Math.PI*2;const cookie=cylinder(plate,.08,.09,.045,Math.cos(a)*.2,.06,Math.sin(a)*.2,mat(0xad7540,.76),7)}mark(plate,'cookies');
 // nutcracker on side table
 const n=group('nutcracker',2.5,1.44,2.0);cylinder(n,.18,.20,.36,0,.18,0,materials.black,12);box(n,.35,.54,.24,0,.61,0,materials.red);sphere(n,.20,0,1.0,0,materials.ivory,16);cylinder(n,.21,.23,.31,0,1.35,0,materials.black,20);cylinder(n,.29,.27,.055,0,1.49,0,materials.gold,20);for(let i of [-1,1]){sphere(n,.027,i*.08,1.035,.19,materials.black,8);box(n,.09,.34,.1,i*.23,.67,0,materials.red)}mark(n,'nutcracker');
}
function makeTrain(){train=group('midnight train',-5.55,.15,3.28);const track=new THREE.Mesh(new THREE.TorusGeometry(1.45,.025,8,100),materials.iron);track.rotation.x=Math.PI/2;track.position.set(0,-.065,0);train.add(track);for(let i=0;i<32;i++){const a=i/32*Math.PI*2;let tie=box(train,.36,.03,.10,Math.cos(a)*1.45,-.064,Math.sin(a)*1.45,materials.woodDark,{shadow:false});tie.rotation.y=-a}const cars=new THREE.Group();train.add(cars);for(let k=0;k<3;k++){const c=new THREE.Group();const angle=k*.43;c.position.set(Math.cos(angle)*1.45,0,Math.sin(angle)*1.45);c.rotation.y=-angle+Math.PI/2;cars.add(c);box(c,.56,.25,.31,0,.16,0,k===0?materials.red:materials.green);if(k===0){cylinder(c,.20,.20,.30,-.06,.42,0,materials.red,12);cylinder(c,.12,.12,.19,.12,.42,0,materials.gold,12);cylinder(c,.055,.055,.3,.22,.55,0,materials.black,10)}else createGift(c,0,.28,0,.22,.16,.18,materials.red);for(const x of [-.19,.19])for(const z of [-.18,.18]){const wheel=cylinder(c,.085,.085,.04,x,.04,z,materials.black);wheel.rotation.x=Math.PI/2}}train.userData.cars=cars;mark(train,'train')}
function makeGarlands(){for(let i=0;i<3;i++){const y=5.76-i*.28;const pts=[];for(let j=0;j<=42;j++){const x=-7.5+j*15/42;pts.push(new THREE.Vector3(x,y-.17*Math.sin(j/42*Math.PI*4),-4.47))}const gar=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),120,.04,6),materials.green);scene.add(gar);for(let j=0;j<=24;j++){const x=-7.5+j*15/24,y2=y-.17*Math.sin(j/24*Math.PI*4);let b=sphere(scene,.055,x,y2,-4.40,new THREE.MeshBasicMaterial({color:[0xffd87a,0xff886a,0xd7f4ed][j%3]}),8);b.castShadow=false}}}
function makeSnow(){const count=250;let geometry=new THREE.BufferGeometry(),arr=new Float32Array(count*3);for(let i=0;i<count;i++){arr[i*3]=(Math.random()-.5)*5.8+5.4;arr[i*3+1]=Math.random()*5.5;arr[i*3+2]=-4.68+Math.random()*.05}geometry.setAttribute('position',new THREE.BufferAttribute(arr,3));snowPoints=new THREE.Points(geometry,new THREE.PointsMaterial({color:0xd9ebff,size:.045,transparent:true,opacity:.67,depthWrite:false}));scene.add(snowPoints);snowPositions=arr}
const focusPresets={
 calendar:{pos:[-2.65,4.95,.5],target:[-2.65,4.95,-4.4],hint:'Advent Calendar · 13–25 December'},
 tree:{pos:[-4.35,3.5,4.7],target:[-4.7,2.3,-1.8],hint:'Christmas Tree · change the fairy lights'},
 fireplace:{pos:[.4,2.65,2.0],target:[.4,1.7,-4.0],hint:'Fireplace · stoke the flames'},
 window:{pos:[4.8,3.8,2.0],target:[5.33,3.3,-4.4],hint:'Window · discover the northern lights'},
 carousel:{pos:[-1.7,3.25,5.1],target:[-1.6,2.15,2.05],hint:'Music-box carousel · spin the horses'},
 globe:{pos:[2.1,3.3,5],target:[2.05,2.2,2.05],hint:'Snow globe · shake the magic snow'},
 train:{pos:[-5.3,2.5,6.0],target:[-5.55,.3,3.28],hint:'Toy train · deliver the gifts'},
 gifts:{pos:[-3.8,2.4,4.8],target:[-4.7,.35,.9],hint:'Presents · reveal a surprise'},
 book:{pos:[0,3.2,5],target:[0,1.53,2.35],hint:'Wish Book · write down a Christmas wish'},
 cookies:{pos:[.4,3.25,5],target:[.4,1.5,1.75],hint:'Christmas cookies · inspect the treats'},
 nutcracker:{pos:[2.5,3.3,5],target:[2.7,2.1,2],hint:'Nutcracker · salute the visitors'},
 milk:{pos:[.7,3.3,5],target:[.7,1.6,1.44],hint:'Warm milk · make the cup steam'}
};
const takeCamera=(key)=>{focusTarget=key;const f=focusPresets[key];if(!f)return;desiredCameraPosition.set(...f.pos);desiredCameraTarget.set(...f.target);showHint(f.hint)};
function roomView(){focusTarget=null;desiredCameraPosition.set(0,4.55,12.4);desiredCameraTarget.set(0,2.6,-1.5);showHint('Back to the room')}
function showHint(msg){hint.textContent=msg;hint.classList.add('show');clearTimeout(showHint.t);showHint.t=setTimeout(()=>hint.classList.remove('show'),2400)}
function chime(freq=620){if(!audioEnabled)return;try{audioCtx??=new(window.AudioContext||window.webkitAudioContext)();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='sine';o.frequency.setValueAtTime(freq,audioCtx.currentTime);o.frequency.exponentialRampToValueAtTime(freq*.75,audioCtx.currentTime+.35);g.gain.setValueAtTime(.0001,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.065,audioCtx.currentTime+.025);g.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+.38);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+.42)}catch{}}
let effects=[];function sparkle(count=25,color=0xffe6a2){const preset=focusPresets[focusTarget]||focusPresets.calendar;const center=new THREE.Vector3(...preset.target);for(let i=0;i<count;i++){const p=sphere(scene,.017+Math.random()*.025,center.x+(Math.random()-.5)*2,center.y+(Math.random()-.5)*1.6,center.z+.3+Math.random()*1.4,new THREE.MeshBasicMaterial({color,transparent:true,opacity:1,depthWrite:false}),6);p.castShadow=false;effects.push({mesh:p,age:0,vx:(Math.random()-.5)*.025,vy:.008+Math.random()*.02})}}
function visit(key){if(!focusPresets[key])return;takeCamera(key);chime();switch(key){
 case 'calendar':setTimeout(openCalendar,370);break;
 case 'tree':{tree.userData.mode=(tree.userData.mode||0)+1;const colors=[[0xffe4aa,0xe66f76,0xbfefff],[0xffd991,0xff8c6f,0xffeabd],[0xc2ebff,0xa0a7ff,0xffffff]];treeLights.forEach((l,i)=>l.material.color.setHex(colors[tree.userData.mode%3][i%3]));sparkle(30);break}
 case 'fireplace':fireplaceLight.intensity=38;sparkle(18,0xffb562);setTimeout(()=>{fireplaceLight.intensity=18},1600);break;
 case 'window':aurora.material.opacity=aurora.material.opacity>.18?.08:.37;sparkle(12,0x92efff);break;
 case 'carousel':carousel.userData.spinning=!carousel.userData.spinning;sparkle(12);break;
 case 'train':train.userData.moving=!train.userData.moving;sparkle(15);break;
 case 'globe':globe.userData.shake=1;sparkle(36,0xd5f2ff);break;
 case 'gifts':sparkle(35,0xffd68c);break;
 case 'book':setTimeout(()=>window.playChristmasGame(14),400);break;
 case 'cookies':sparkle(10);break;
 case 'milk':sparkle(6,0xffffff);break;
 case 'nutcracker':sparkle(20);break;
}}
let gameOpen=false;
const storage={get(key){try{return localStorage.getItem(key)}catch{return null}},set(key,value){try{localStorage.setItem(key,value)}catch{}}};
const games=mountGames({onReward:(day,label)=>{updateCalendar();sparkle(40);chime(940);showHint(`Day ${day} completed · ${label}`)},onOpenChange:v=>{gameOpen=v;$('#gameModal').setAttribute('aria-hidden',String(!v))},onFx:(n,color)=>sparkle(n,0xffdf8f)});
window.playChristmasGame=day=>games.openDay(day);
function unlock(day){const today=new Date();return freePlay||(today.getMonth()===11&&today.getDate()>=day)||(today.getMonth()===0&&today.getFullYear()>2026)}
function updateCalendar(){const grid=$('#doorGrid');grid.replaceChildren();const played=games.completed();const conf=games.getDayGames();for(let day=13;day<=25;day++){const b=document.createElement('button');b.className='door'+(played[day]?' done':'')+(unlock(day)?'':' locked');b.innerHTML=`<b>${day}</b><small>${conf[day].title}</small>`;b.setAttribute('aria-label',`December ${day}: ${conf[day].title}${unlock(day)?'':' (locked)'}`);b.onclick=()=>{if(!unlock(day)){showHint(`December ${day} is locked. Enable Free Play to explore.`);return}b.classList.add('opening');chime(540+day*12);setTimeout(()=>{closeCalendar();games.openDay(day)},330)};grid.appendChild(b)}$('#starCount').textContent=games.completedCount()}
function openCalendar(){if(gameOpen)return;$('#adventOverlay').classList.add('show');$('#adventOverlay').setAttribute('aria-hidden','false');updateCalendar();chime(890)}
function closeCalendar(){$('#adventOverlay').classList.remove('show');$('#adventOverlay').setAttribute('aria-hidden','true')}
$('#calendarButton').onclick=()=>{takeCamera('calendar');setTimeout(openCalendar,300)};
$('#fallbackCalendar').onclick=openCalendar;
$('#closeCalendar').onclick=closeCalendar;
$('#adventOverlay').addEventListener('click',e=>{if(e.target.id==='adventOverlay')closeCalendar()});
$('#resetCamera').onclick=roomView;
$('#freePlay').onclick=()=>{freePlay=!freePlay;$('#freePlay').textContent=freePlay?'✧ FREE PLAY ON':'⌛ COUNTDOWN MODE';$('#freePlay').classList.toggle('active',freePlay);$('#freePlay').setAttribute('aria-pressed',String(freePlay));updateCalendar()};
$('#sound').onclick=()=>{audioEnabled=!audioEnabled;$('#sound').textContent=audioEnabled?'♫ SOUND ON':'♫ SOUND OFF';$('#sound').setAttribute('aria-pressed',String(audioEnabled));chime()};
$('#enter').onclick=()=>{$('#intro').classList.add('hidden');setTimeout(()=>$('#intro').style.display='none',800);chime(740)};
window.addEventListener('keydown',e=>{if(e.key==='Escape'){if(gameOpen)games.closeModal();else if($('#adventOverlay').classList.contains('show'))closeCalendar();else roomView()}});
function pointerFromEvent(e){const r=renderer.domElement.getBoundingClientRect();pointer.x=(e.clientX-r.left)/r.width*2-1;pointer.y=-(e.clientY-r.top)/r.height*2+1}
function pick(e){pointerFromEvent(e);raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(solid,false);for(const h of hit){let o=h.object;let day=o.userData.day;while(o&&!o.userData.pick)o=o.parent;if(o?.userData.pick){return {key:o.userData.pick,day}}}return null}
function onMove(e){if(dragging){const dx=(e.clientX-down.x)/Math.max(300,canvasHost.clientWidth),dy=(e.clientY-down.y)/Math.max(300,canvasHost.clientHeight);targetLook.x=THREE.MathUtils.clamp(targetLook.x+dx*.6,-.35,.35);targetLook.y=THREE.MathUtils.clamp(targetLook.y+dy*.25,-.15,.16);down.x=e.clientX;down.y=e.clientY;return}const h=pick(e);hovering=h?.key||null;renderer.domElement.style.cursor=hovering?'pointer':'grab';if(hovering)hint.textContent=focusPresets[hovering]?.hint||hovering;hint.classList.toggle('show',!!hovering)}
function attachPointerHandlers(){
renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;down={x:e.clientX,y:e.clientY};renderer.domElement.style.cursor='grabbing'});
let clickOrigin={x:0,y:0};
renderer.domElement.addEventListener('pointerdown',e=>{clickOrigin={x:e.clientX,y:e.clientY}});
renderer.domElement.addEventListener('pointerup',e=>{dragging=false;const d=Math.hypot(e.clientX-clickOrigin.x,e.clientY-clickOrigin.y);if(d<12&&!gameOpen&&!$('#adventOverlay').classList.contains('show')){const hit=pick(e);if(hit){if(hit.key==='calendar'&&hit.day)takeCamera('calendar');visit(hit.key)}}});
renderer.domElement.addEventListener('pointermove',onMove);renderer.domElement.addEventListener('pointerleave',()=>{dragging=false;hint.classList.remove('show')});
}
function onResize(){if(!camera||!renderer)return;const w=canvasHost.clientWidth,h=canvasHost.clientHeight;camera.aspect=w/h;camera.fov=w<700?54:42;camera.updateProjectionMatrix();renderer.setSize(w,h);renderer.setPixelRatio(Math.min(window.devicePixelRatio,w<750?1.25:1.7))}window.addEventListener('resize',onResize);
function animate(){const t=clock.getElapsedTime();cameraPosition.lerp(desiredCameraPosition,.045);cameraTarget.lerp(desiredCameraTarget,.055);look.x=THREE.MathUtils.lerp(look.x,targetLook.x,.03);look.y=THREE.MathUtils.lerp(look.y,targetLook.y,.03);camera.position.copy(cameraPosition).add(new THREE.Vector3(look.x*1.2,look.y*.4,0));camera.lookAt(cameraTarget.clone().add(new THREE.Vector3(look.x*.5,look.y*.3,0)));
 fireplaceLight.intensity=(fireplaceLight.intensity>18.2?fireplaceLight.intensity*.995:18)+Math.sin(t*10)*1.25+Math.sin(t*17)*.8;fireMeshes.forEach((f,i)=>{f.scale.y=.8+Math.sin(t*(4+i*.24)+i)*.22;f.position.y=.85+Math.sin(t*(3+i*.2)+i)*.05});
 starMesh.rotation.y+=.002;aurora.material.opacity+=Math.sin(t*.75)*.0004;
 if(globe?.userData.shake>0){globe.rotation.z=Math.sin(t*25)*globe.userData.shake*.18;globe.userData.shake=Math.max(0,globe.userData.shake-.017)}else globe.rotation.z=THREE.MathUtils.lerp(globe.rotation.z,0,.1);
 if(carousel?.userData.spinning)carousel.rotation.y+=.014;
 if(train?.userData.moving){train.userData.cars.rotation.y=t*.24}
 if(snowPositions){for(let i=0;i<snowPositions.length;i+=3){snowPositions[i+1]-=.006;if(snowPositions[i+1]<.5)snowPositions[i+1]=5.3}snowPoints.geometry.attributes.position.needsUpdate=true}
 effects=effects.filter(p=>{p.age++;p.mesh.position.x+=p.vx;p.mesh.position.y+=p.vy;p.mesh.material.opacity=1-p.age/70;if(p.age>70){scene.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();return false}return true});renderer.render(scene,camera);requestAnimationFrame(animate)}
try{sceneSetup();constructRoom();makeFurniture();makeFireplace();makeWindow();makeTree();makeCalendar();makeGifts();makeTableProps();makeTrain();makeGarlands();makeSnow();attachPointerHandlers();updateCalendar();window.christmasThreeReady=true;animate();}catch(err){console.error(err);$('#sceneError').hidden=false;$('#sceneError').querySelector('p').textContent=err.message||'The 3D scene could not load.';}
