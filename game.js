import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.185.1/build/three.module.js';

const $ = (id) => document.getElementById(id);
const gameEl = $('game');
const menu = $('menu');
const promptEl = $('prompt');
const promptText = $('promptText');
const toastEl = $('toast');
const hpFill = $('hpFill');
const hpText = $('hpText');
const crystalText = $('crystalText');
const objectiveText = $('objectiveText');
const checkpointText = $('checkpointText');
const bossHud = $('bossHud');
const bossFill = $('bossFill');
const deathEl = $('death');
const victoryEl = $('victory');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04060b);
scene.fog = new THREE.FogExp2(0x050712, 0.012);

const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.08, 400);
camera.rotation.order = 'YXZ';

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio * 1.25, 2.25));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
gameEl.appendChild(renderer.domElement);

const world = new THREE.Group();
scene.add(world);

const hemi = new THREE.HemisphereLight(0x8fcfff, 0x100514, 0.7);
scene.add(hemi);
const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
keyLight.position.set(12, 24, 10);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -45; keyLight.shadow.camera.right = 45; keyLight.shadow.camera.top = 30; keyLight.shadow.camera.bottom = -80;
scene.add(keyLight);

const cyanLight = new THREE.PointLight(0x39f6ff, 42, 55, 2); cyanLight.position.set(-10, 8, -24); scene.add(cyanLight);
const pinkLight = new THREE.PointLight(0xff3ec8, 48, 70, 2); pinkLight.position.set(11, 9, -74); scene.add(pinkLight);

// Star / dust field
{
  const count = 1800;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i*3] = (Math.random() - .5) * 220;
    pos[i*3+1] = Math.random() * 100 - 12;
    pos[i*3+2] = -Math.random() * 210 + 25;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({color:0x91c6ff,size:.12,transparent:true,opacity:.55,depthWrite:false});
  scene.add(new THREE.Points(g,m));
}

const mats = {
  dark: new THREE.MeshStandardMaterial({ color:0x151a2a, roughness:.48, metalness:.72 }),
  dark2: new THREE.MeshStandardMaterial({ color:0x090d16, roughness:.36, metalness:.85 }),
  cyan: new THREE.MeshStandardMaterial({ color:0x1b8994, emissive:0x19dbe8, emissiveIntensity:2.4, roughness:.28, metalness:.5 }),
  pink: new THREE.MeshStandardMaterial({ color:0x9b1b75, emissive:0xff34ca, emissiveIntensity:2.0, roughness:.3, metalness:.5 }),
  yellow: new THREE.MeshStandardMaterial({ color:0x9b7a13, emissive:0xffc72e, emissiveIntensity:2.1, roughness:.38, metalness:.4 }),
  red: new THREE.MeshStandardMaterial({ color:0x8b1823, emissive:0xff233e, emissiveIntensity:2.25, roughness:.32, metalness:.55 }),
  white: new THREE.MeshStandardMaterial({ color:0xc8e5ff, emissive:0x6eaaff, emissiveIntensity:.6, roughness:.2, metalness:.8 }),
  lava: new THREE.MeshStandardMaterial({ color:0x5f061b, emissive:0xff102f, emissiveIntensity:2.8, roughness:.35, metalness:.1 })
};

const colliders = [];
const platforms = [];
const movingPlatforms = [];
const interactables = [];

function addBox({x=0,y=0,z=0,w=4,h=1,d=4,mat=mats.dark,collide=true,cast=true,receive=true,name=''}){
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat);
  mesh.position.set(x,y,z); mesh.castShadow=cast; mesh.receiveShadow=receive; mesh.name=name;
  world.add(mesh);
  if(collide){
    const c={mesh,w,h,d,enabled:true,top:()=>mesh.position.y+h/2};
    colliders.push(c); platforms.push(c);
  }
  return mesh;
}

function neonRail(x,y,z,w,d,color='cyan'){
  const mesh=addBox({x,y,z,w,h:.08,d,mat:mats[color],collide:false,cast:false});
  return mesh;
}

// Environment abyss + lava
addBox({x:0,y:-6,z:-65,w:120,h:1,d:185,mat:mats.lava,collide:false,receive:false});

// Start platform
addBox({x:0,y:0,z:8,w:18,h:2,d:18});
neonRail(0,1.03,8,17.3,17.3,'cyan');

// Obby platforms
const p1=addBox({x:0,y:1,z:-6,w:7,h:1.2,d:7}); neonRail(0,1.63,-6,6.4,6.4,'cyan');
const p2=addBox({x:6,y:2.3,z:-16,w:6,h:1.2,d:6}); neonRail(6,2.93,-16,5.4,5.4,'pink');
const p3=addBox({x:-5,y:4.2,z:-26,w:6,h:1.2,d:6}); neonRail(-5,4.83,-26,5.4,5.4,'yellow');
const cp=addBox({x:0,y:5.8,z:-35,w:10,h:1.4,d:8}); neonRail(0,6.53,-35,9.4,7.4,'cyan');

// Rotating hazard bars
const rotorHub=addBox({x:0,y:7,z:-35,w:1.2,h:1.2,d:1.2,mat:mats.white,collide:false});
const rotor=new THREE.Mesh(new THREE.BoxGeometry(16,.45,.7),mats.red); rotor.position.set(0,7.2,-35); rotor.castShadow=true; world.add(rotor);

// Moving platform
const mover=addBox({x:-7,y:7.2,z:-46,w:6,h:1,d:6,mat:mats.dark}); neonRail(-7,7.72,-46,5.5,5.5,'pink');
const moverCollider=colliders[colliders.length-1];
movingPlatforms.push({mesh:mover, collider:moverCollider, baseX:-7, amp:14, speed:.75, phase:0, lastX:-7});

// Console island + bridge gap
addBox({x:0,y:8.2,z:-55,w:11,h:1.3,d:9}); neonRail(0,8.88,-55,10.4,8.4,'cyan');

// Door wall frame
addBox({x:-7,y:10,z:-64,w:3,h:8,d:2,mat:mats.dark2});
addBox({x:7,y:10,z:-64,w:3,h:8,d:2,mat:mats.dark2});
addBox({x:0,y:14,z:-64,w:17,h:2,d:2,mat:mats.dark2});
const door=addBox({x:0,y:10,z:-64,w:11,h:8,d:1.4,mat:mats.red,name:'door'});
const doorCollider=colliders[colliders.length-1];

// Boss arena
addBox({x:0,y:8,z:-87,w:34,h:1.6,d:36});
neonRail(0,8.84,-87,33.2,35.2,'pink');
for(let i=0;i<8;i++){
  const a=i/8*Math.PI*2;
  const pillar=addBox({x:Math.cos(a)*15,y:11,z:-87+Math.sin(a)*15,w:1.4,h:6,d:1.4,mat:i%2?mats.pink:mats.cyan,collide:false});
  pillar.rotation.y=a;
}

// Decorative floating monoliths
for(let i=0;i<20;i++){
  const h=4+Math.random()*15;
  const x=(Math.random()>.5?1:-1)*(22+Math.random()*25);
  const z=8-Math.random()*130;
  const m=addBox({x,y:h/2-3,z,w:2+Math.random()*4,h,d:2+Math.random()*4,mat:i%3===0?mats.dark2:mats.dark,collide:false});
  m.rotation.y=Math.random();
}

// Crystals
function createCrystal(x,y,z,label){
  const g=new THREE.OctahedronGeometry(.65,0);
  const mesh=new THREE.Mesh(g,mats.cyan); mesh.position.set(x,y,z); mesh.castShadow=true; world.add(mesh);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.05,.05,8,48),mats.pink); ring.position.copy(mesh.position); ring.rotation.x=Math.PI/2; world.add(ring);
  const obj={type:'crystal',label,mesh,ring,active:true,position:mesh.position.clone()}; interactables.push(obj); return obj;
}
const crystals=[createCrystal(0,3,-6,'Núcleo Alpha'),createCrystal(6,4.2,-16,'Núcleo Beta'),createCrystal(-5,6.1,-26,'Núcleo Gamma')];

// Console
const consoleBase=addBox({x:3.5,y:9.35,z:-56,w:2.2,h:1.7,d:1.8,mat:mats.dark2,collide:false});
const consoleScreen=addBox({x:3.5,y:10.4,z:-55.55,w:1.65,h:.9,d:.12,mat:mats.yellow,collide:false});
interactables.push({type:'console',label:'Consola de seguridad',mesh:consoleScreen,position:consoleScreen.position,active:true});

// Checkpoint beacon
const beacon=new THREE.Mesh(new THREE.CylinderGeometry(.35,.65,3,16),mats.yellow); beacon.position.set(-3.5,8.1,-35); world.add(beacon);
const beaconRing=new THREE.Mesh(new THREE.TorusGeometry(1.3,.08,8,40),mats.yellow); beaconRing.position.set(-3.5,9.2,-35); beaconRing.rotation.x=Math.PI/2; world.add(beaconRing);

// Boss model
const boss=new THREE.Group(); boss.position.set(0,12,-92); boss.visible=true; world.add(boss);
const bossCore=new THREE.Mesh(new THREE.IcosahedronGeometry(2.35,2),new THREE.MeshStandardMaterial({color:0x33102c,emissive:0xff174f,emissiveIntensity:3,metalness:.65,roughness:.22})); bossCore.castShadow=true; boss.add(bossCore);
const bossRing1=new THREE.Mesh(new THREE.TorusGeometry(3.4,.18,12,64),mats.pink); bossRing1.rotation.x=Math.PI/2; boss.add(bossRing1);
const bossRing2=new THREE.Mesh(new THREE.TorusGeometry(4.2,.1,10,64),mats.cyan); bossRing2.rotation.y=Math.PI/2; boss.add(bossRing2);
for(let i=0;i<4;i++){
  const arm=addBox({x:0,y:0,z:0,w:1.1,h:4.2,d:1.1,mat:mats.dark2,collide:false}); world.remove(arm); boss.add(arm); arm.position.set(Math.cos(i*Math.PI/2)*4.4,0,Math.sin(i*Math.PI/2)*4.4); arm.rotation.z=i%2?Math.PI/5:-Math.PI/5;
}

// Player state
const player={pos:new THREE.Vector3(0,1.05,10),vel:new THREE.Vector3(),radius:.38,height:1.75,eye:1.62,grounded:false,hp:100,crystals:0,respawn:new THREE.Vector3(0,1.05,10),checkpoint:'Inicio',dashCooldown:0};
let yaw=0,pitch=0,locked=false,doorOpening=false,doorOpen=false,bossActive=false,bossHP=350,bossMaxHP=350,bossDead=false,bossTimer=0,bossSpecial=3.6;
const keys={};
const shots=[]; const enemyShots=[]; const shockwaves=[];
const raycaster=new THREE.Raycaster();

function syncCamera(){camera.position.set(player.pos.x,player.pos.y+player.eye,player.pos.z);camera.rotation.set(pitch,yaw,0);}
syncCamera();

function toast(msg,ms=1600){toastEl.textContent=msg;toastEl.classList.add('show');clearTimeout(toastEl._t);toastEl._t=setTimeout(()=>toastEl.classList.remove('show'),ms)}
function updateHud(){hpText.textContent=Math.max(0,Math.round(player.hp));hpFill.style.width=`${Math.max(0,player.hp)}%`;crystalText.textContent=`${player.crystals}/3`;checkpointText.textContent=`Checkpoint: ${player.checkpoint}`;if(player.crystals<3)objectiveText.textContent='Recoge 3 núcleos de energía.';else if(!doorOpen)objectiveText.textContent='Usa la consola para abrir la cámara.';else if(!bossDead)objectiveText.textContent='Entra a la arena y derrota al Titán.';else objectiveText.textContent='¡Victoria!';}
updateHud();

function resetPlayer(full=false){
  player.pos.copy(player.respawn);player.vel.set(0,0,0);player.hp=100;updateHud();
  if(full){location.reload();}
}

function damage(amount){
  if(bossDead)return;player.hp-=amount;updateHud();
  if(player.hp<=0){document.exitPointerLock?.();deathEl.style.display='grid';setTimeout(()=>{deathEl.style.display='none';resetPlayer();menu.style.display='grid';toast('Haz clic en ENTRAR AL JUEGO para continuar.');},1100)}
}

function isWithinXZ(x,z,c,extra=.34){
  return Math.abs(x-c.mesh.position.x) <= c.w/2+extra && Math.abs(z-c.mesh.position.z) <= c.d/2+extra;
}

function verticalLand(prevY,nextY){
  let landed=false; let best=-Infinity;
  for(const c of colliders){
    if(!c.enabled || !isWithinXZ(player.pos.x,player.pos.z,c))continue;
    const top=c.top();
    if(player.vel.y<=0 && prevY>=top-.12 && nextY<=top+.08 && top>best){best=top;landed=true;}
  }
  if(landed){player.pos.y=best;player.vel.y=0;player.grounded=true;return true;}return false;
}

function blockedAt(x,z){
  for(const c of colliders){
    if(!c.enabled)continue;
    // Only treat tall objects as side blockers. This keeps platforms easy to navigate.
    if(c.h<2.5)continue;
    const minY=c.mesh.position.y-c.h/2,maxY=c.mesh.position.y+c.h/2;
    if(player.pos.y+player.height<minY || player.pos.y>maxY)continue;
    if(Math.abs(x-c.mesh.position.x)<=c.w/2+player.radius && Math.abs(z-c.mesh.position.z)<=c.d/2+player.radius)return true;
  }return false;
}

function interact(){
  const nearest=getNearestInteractable(); if(!nearest)return;
  if(nearest.type==='crystal' && nearest.active){nearest.active=false;nearest.mesh.visible=false;nearest.ring.visible=false;player.crystals++;toast(`💎 ${nearest.label} obtenido`);updateHud();if(player.crystals===3)toast('✓ Los 3 núcleos están listos. Busca la consola.',2200);}
  if(nearest.type==='console'){
    if(player.crystals<3){toast(`Faltan ${3-player.crystals} núcleo(s) de energía.`);return;}
    if(!doorOpen&&!doorOpening){doorOpening=true;toast('🔓 Cámara del Titán desbloqueada',2200);}
    else toast('Acceso autorizado.');
  }
}

function getNearestInteractable(){
  let best=null,dist=2.6;
  for(const it of interactables){if(!it.active)continue;const d=camera.position.distanceTo(it.position);if(d<dist){dist=d;best=it;}}
  return best;
}

function shoot(){
  if(!bossActive||bossDead)return;
  const dir=new THREE.Vector3(0,0,-1).applyEuler(camera.rotation).normalize();
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(.12,10,10),mats.cyan);mesh.position.copy(camera.position).addScaledVector(dir,1);world.add(mesh);shots.push({mesh,vel:dir.multiplyScalar(38),life:2});
}

function bossShoot(){
  const origin=boss.position.clone();const target=camera.position.clone();const dir=target.sub(origin).normalize();
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(.42,14,14),mats.red);mesh.position.copy(origin);mesh.castShadow=true;world.add(mesh);enemyShots.push({mesh,vel:dir.multiplyScalar(12),life:5});
}

function bossWave(){
  const ring=new THREE.Mesh(new THREE.RingGeometry(.7,1.05,64),new THREE.MeshBasicMaterial({color:0xff335a,transparent:true,opacity:.9,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(boss.position.x,8.9,boss.position.z);world.add(ring);shockwaves.push({mesh:ring,r:1,life:2.8,hit:false});toast('⚠ ONDA DE CHOQUE — ¡SALTA!',1200);
}

function activateBoss(){if(bossActive||bossDead)return;bossActive=true;bossHud.style.display='block';toast('⚠ TITÁN NEXUS ACTIVADO',2200);bossTimer=.8;bossSpecial=4;}
function hitBoss(dmg){if(!bossActive||bossDead)return;bossHP-=dmg;bossFill.style.width=`${Math.max(0,bossHP/bossMaxHP*100)}%`;bossCore.material.emissiveIntensity=5;setTimeout(()=>bossCore.material.emissiveIntensity=3,70);if(bossHP<=0){bossDead=true;bossActive=false;bossHud.style.display='none';for(const s of enemyShots)world.remove(s.mesh);enemyShots.length=0;boss.visible=false;updateHud();document.exitPointerLock?.();victoryEl.style.display='grid';}}

function updateMoving(dt,t){
  for(const m of movingPlatforms){const old=m.mesh.position.x;const nx=m.baseX+Math.sin(t*m.speed+m.phase)*m.amp;m.mesh.position.x=nx;const dx=nx-old;
    // carry the player if standing on it
    const top=m.collider.top();if(Math.abs(player.pos.y-top)<.08 && isWithinXZ(player.pos.x,player.pos.z,m.collider,.1))player.pos.x+=dx;
  }
}

function updateInteractables(t){
  for(const c of crystals){if(c.active){c.mesh.rotation.y=t*1.8;c.mesh.position.y=c.position.y+Math.sin(t*2+c.position.z)*.18;c.ring.position.y=c.mesh.position.y;c.ring.rotation.z=t*.8;}}
  beaconRing.rotation.z=t*1.4;beacon.material.emissiveIntensity=1.5+Math.sin(t*3)*.7;
  rotor.rotation.y=t*1.55;
  bossRing1.rotation.z=t*1.2;bossRing2.rotation.x=t*.9;bossCore.rotation.y=t*.7;
  if(!bossDead)boss.position.x=Math.sin(t*.8)*5.5;
}

function updateDoor(dt){if(doorOpening&&!doorOpen){door.position.y+=dt*6;if(door.position.y>17){doorOpen=true;doorOpening=false;doorCollider.enabled=false;toast('Puerta abierta — entra a la arena',1600);updateHud();}}}

function updateProjectiles(dt){
  for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.mesh.position.addScaledVector(s.vel,dt);s.life-=dt;if(bossActive&&s.mesh.position.distanceTo(boss.position)<2.8){hitBoss(18);world.remove(s.mesh);shots.splice(i,1);continue;}if(s.life<=0){world.remove(s.mesh);shots.splice(i,1);}}
  for(let i=enemyShots.length-1;i>=0;i--){const s=enemyShots[i];s.mesh.position.addScaledVector(s.vel,dt);s.life-=dt;if(s.mesh.position.distanceTo(camera.position)<.75){damage(14);world.remove(s.mesh);enemyShots.splice(i,1);continue;}if(s.life<=0){world.remove(s.mesh);enemyShots.splice(i,1);}}
  for(let i=shockwaves.length-1;i>=0;i--){const w=shockwaves[i];w.r+=dt*8;w.life-=dt;w.mesh.scale.setScalar(w.r);w.mesh.material.opacity=Math.max(0,w.life/2.8);const planar=Math.hypot(player.pos.x-w.mesh.position.x,player.pos.z-w.mesh.position.z);if(!w.hit&&Math.abs(planar-w.r)<.9&&player.pos.y<10){w.hit=true;damage(22);}if(w.life<=0){world.remove(w.mesh);shockwaves.splice(i,1);}}
}

function updateBoss(dt){if(!bossActive||bossDead)return;bossTimer-=dt;bossSpecial-=dt;if(bossTimer<=0){bossShoot();bossTimer=1.15+Math.random()*.55;}if(bossSpecial<=0){bossWave();bossSpecial=5.4;}}

function updatePlayer(dt){
  if(!locked)return;
  const speed=7.8;player.dashCooldown=Math.max(0,player.dashCooldown-dt);
  const fwd=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
  const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const move=new THREE.Vector3();
  if(keys.KeyW)move.add(fwd);if(keys.KeyS)move.sub(fwd);if(keys.KeyD)move.add(right);if(keys.KeyA)move.sub(right);if(move.lengthSq()>0)move.normalize();
  const boost=(keys.ShiftLeft||keys.ShiftRight)?1.35:1;
  const dx=move.x*speed*boost*dt,dz=move.z*speed*boost*dt;
  if(!blockedAt(player.pos.x+dx,player.pos.z))player.pos.x+=dx;
  if(!blockedAt(player.pos.x,player.pos.z+dz))player.pos.z+=dz;
  const prevY=player.pos.y;player.vel.y-=20.5*dt;const nextY=player.pos.y+player.vel.y*dt;player.grounded=false;if(!verticalLand(prevY,nextY))player.pos.y=nextY;
  if(player.pos.y<-4.5)killByFall();
  // Checkpoint auto activation
  if(player.pos.z<-31&&player.pos.z>-40&&player.pos.y>5.8&&player.checkpoint!=='Nexus Medio'){player.checkpoint='Nexus Medio';player.respawn.set(0,6.55,-35);toast('✓ CHECKPOINT ACTIVADO');updateHud();}
  if(doorOpen&&player.pos.z<-70)activateBoss();
  syncCamera();
}

let dying=false;
function killByFall(){if(dying)return;dying=true;document.exitPointerLock?.();deathEl.style.display='grid';setTimeout(()=>{deathEl.style.display='none';resetPlayer();dying=false;menu.style.display='grid';},900)}

function showPrompt(){
  if(!locked){promptEl.classList.remove('show');return;}
  const n=getNearestInteractable();if(n){promptText.textContent=n.type==='crystal'?`Recoger ${n.label}`:'Usar consola';promptEl.classList.add('show');}else promptEl.classList.remove('show');
}

// Controls / pointer lock
$('startBtn').addEventListener('click',()=>renderer.domElement.requestPointerLock());
renderer.domElement.addEventListener('click',()=>{if(locked)shoot();});
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===renderer.domElement;menu.style.display=locked?'none':'grid';});
document.addEventListener('mousemove',(e)=>{if(!locked)return;const sens=.0021;yaw-=e.movementX*sens;pitch-=e.movementY*sens;pitch=Math.max(-1.45,Math.min(1.45,pitch));syncCamera();});
document.addEventListener('keydown',(e)=>{keys[e.code]=true;if(e.code==='Space'&&locked&&player.grounded){player.vel.y=9.2;player.grounded=false;}if(e.code==='KeyE'&&locked)interact();});
document.addEventListener('keyup',(e)=>keys[e.code]=false);

$('restartBtn').addEventListener('click',()=>location.reload());
$('howBtn').addEventListener('click',()=>toast('3 cristales → consola → arena → click para disparar.',2600));

let quality=0;
$('qualityBtn').addEventListener('click',()=>{quality=(quality+1)%3;const values=[Math.min(devicePixelRatio*1.25,2.25),Math.min(devicePixelRatio,1.5),1];const names=['ULTRA ✦','ALTO','RÁPIDO'];renderer.setPixelRatio(values[quality]);renderer.setSize(innerWidth,innerHeight);$('qualityBtn').textContent=names[quality];toast(`Calidad: ${names[quality]}`);});

$('shotBtn').addEventListener('click',()=>{
  const oldPR=renderer.getPixelRatio();const oldW=innerWidth,oldH=innerHeight;
  renderer.setPixelRatio(1);renderer.setSize(3840,2160,false);camera.aspect=3840/2160;camera.updateProjectionMatrix();renderer.render(scene,camera);
  const a=document.createElement('a');a.download='neon-titan-obby-4k.png';a.href=renderer.domElement.toDataURL('image/png');a.click();
  renderer.setPixelRatio(oldPR);renderer.setSize(oldW,oldH);camera.aspect=oldW/oldH;camera.updateProjectionMatrix();toast('📸 Captura 4K guardada');
});

addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});

const clock=new THREE.Clock();let elapsed=0;
function animate(){
  const dt=Math.min(clock.getDelta(),.04);elapsed+=dt;
  updateMoving(dt,elapsed);updateInteractables(elapsed);updateDoor(dt);updatePlayer(dt);updateProjectiles(dt);updateBoss(dt);showPrompt();
  renderer.render(scene,camera);requestAnimationFrame(animate);
}
animate();
