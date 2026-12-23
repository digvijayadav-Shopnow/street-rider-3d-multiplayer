/* STREET RIDER 3D
 * GitHub Pages hosts this frontend. For online multiplayer, deploy server/ separately
 * and replace SERVER_URL below with your deployed HTTPS Socket.IO server URL.
 */
const SERVER_URL = "https://YOUR-MULTIPLAYER-SERVER.example.com";
const socketAvailable = typeof io === "function";
let socket = null, online = false, myId = "local", room = "PUNE-RACE";
let players = new Map(), keys = {}, touch = {left:false,right:false,gas:false,brake:false};
let scene, camera, renderer, clock, bike, bikeParts = [], roadGroup;
let speed = 0, steer = 0, distance = 0, lastSend = 0, gameStarted = false;
const maxSpeed = 58;

const $ = id => document.getElementById(id);
function toast(msg){const t=$("toast");t.textContent=msg;t.style.opacity=1;clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.style.opacity=0,2200);}
function init3D(){
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9bbbd0);
  scene.fog = new THREE.Fog(0x9bbbd0, 55, 230);
  camera = new THREE.PerspectiveCamera(66, innerWidth/innerHeight, .1, 500);
  camera.position.set(0,5.8,11.5);
  renderer = new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  document.body.appendChild(renderer.domElement);
  clock = new THREE.Clock();

  scene.add(new THREE.HemisphereLight(0xdceeff,0x46523c,2.0));
  const sun = new THREE.DirectionalLight(0xffedce,2.4);
  sun.position.set(-25,45,18);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(sun);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600,600),new THREE.MeshStandardMaterial({color:0x527348,roughness:1}));
  ground.rotation.x=-Math.PI/2;ground.position.y=-.08;ground.receiveShadow=true;scene.add(ground);
  buildTrack();
  bike = makeBike(0xff3c31,"YOU");
  bike.position.set(0,0,3);scene.add(bike);
  addScenery();
  window.addEventListener("resize",onResize);
  animate();
}
function mat(color,roughness=.7,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness});}
function box(parent,w,h,d,material,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function cylinder(parent,r1,r2,h,material,x,y,z,rotZ=0){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,18),material);m.position.set(x,y,z);m.rotation.z=rotZ;m.castShadow=true;parent.add(m);return m;}
function buildTrack(){
  roadGroup=new THREE.Group();scene.add(roadGroup);
  const asphalt=mat(0x343a40,1), white=mat(0xf2f2e9), yellow=mat(0xffd15b);
  const road=new THREE.Mesh(new THREE.PlaneGeometry(15,360),asphalt);road.rotation.x=-Math.PI/2;road.position.set(0,0,-95);road.receiveShadow=true;roadGroup.add(road);
  for(let x of [-7.25,7.25]){const line=new THREE.Mesh(new THREE.BoxGeometry(.18,.035,360),yellow);line.position.set(x,.025,-95);roadGroup.add(line);}
  for(let x of [-2.5,2.5])for(let z=-270;z<90;z+=12){const dash=new THREE.Mesh(new THREE.BoxGeometry(.13,.025,5),white);dash.position.set(x,.035,z);roadGroup.add(dash);}
  // subtle rumble strips at the track edges
  for(let x of [-7.7,7.7]){const edge=new THREE.Mesh(new THREE.BoxGeometry(.8,.04,360),mat(0x9b3434));edge.position.set(x,.01,-95);roadGroup.add(edge);}
}
function makeBike(color,name){
  const g=new THREE.Group();g.userData.riderName=name;g.userData.wheels=[];
  const rubber=mat(0x101216), metal=mat(0x9ba8b4,.25,.8), body=mat(color,.3,.35), dark=mat(0x171c22,.5), glass=mat(0x75b8d0,.2,.3);
  // wheels: cylinders lie across the bike width
  for(const z of [-1.0,1.0]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.22,24),rubber);wheel.rotation.z=Math.PI/2;wheel.position.set(0,.48,z);wheel.castShadow=true;g.add(wheel);g.userData.wheels.push(wheel);
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.24,16),metal);hub.rotation.z=Math.PI/2;hub.position.set(0,.48,z);g.add(hub);}
  // frame, tank, seat, fairing
  box(g,.16,.18,1.45,metal,0,.82,0);
  const tank=new THREE.Mesh(new THREE.SphereGeometry(.48,20,14),body);tank.scale.set(.78,.65,1.0);tank.position.set(0,1.15,-.05);tank.castShadow=true;g.add(tank);
  box(g,.48,.18,.7,dark,0,1.03,.72);
  const fairing=new THREE.Mesh(new THREE.SphereGeometry(.48,20,16),body);fairing.scale.set(.8,1.05,.62);fairing.position.set(0,1.05,-.82);fairing.castShadow=true;g.add(fairing);
  box(g,.34,.1,.16,mat(0xf4f2d8),0,1.16,-1.19);
  // rider torso and helmet
  const rider=mat(0x202b3b), helmet=mat(0xf2c14e,.25,.2);
  const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.24,.55,5,10),rider);torso.position.set(0,1.65,.18);torso.rotation.x=-.3;g.add(torso);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.23,16,12),helmet);head.position.set(0,2.08,-.12);g.add(head);
  cylinder(g,.055,.055,.9,metal,0,1.25,-.65,Math.PI/2);
  g.scale.setScalar(.92);
  return g;
}
function addScenery(){
  const trunk=mat(0x60452f), leaves=mat(0x315b3a), rock=mat(0x7b8585);
  for(let z=-275;z<80;z+=13){
    for(let side of [-1,1]){
      const x=side*(11+Math.random()*9);
      const tree=new THREE.Group();scene.add(tree);
      cylinder(tree,.18,.25,2.5,trunk,0,1.25,0);
      const crown=new THREE.Mesh(new THREE.ConeGeometry(1.25,3,7),leaves);crown.position.y=3.1;crown.castShadow=true;tree.add(crown);
      tree.position.set(x,0,z+Math.random()*6);
      if(Math.random()>.6){const b=new THREE.Mesh(new THREE.DodecahedronGeometry(1.0),rock);b.position.set(side*(9+Math.random()*3),.55,z-4);b.scale.set(1.3,.7,1);scene.add(b);}
    }
  }
}
function onResize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);}
function connectMultiplayer(name,roomName){
  room=roomName;
  if(!socketAvailable || SERVER_URL.includes("YOUR-MULTIPLAYER")){toast("Server URL not configured — starting solo demo.");startGame(false);return;}
  try{
    socket=io(SERVER_URL,{transports:["websocket","polling"],timeout:5000});
    socket.on("connect",()=>{online=true;myId=socket.id;$("connection").textContent="● ONLINE";$("connection").style.color="#8ff0a4";socket.emit("joinRace",{name,room});startGame(true);});
    socket.on("connect_error",()=>{online=false;$("connection").textContent="CONNECTION FAILED";toast("Could not reach server. Check SERVER_URL.");});
    socket.on("raceState",state=>{if(!state||!Array.isArray(state.players))return;const seen=new Set();state.players.forEach(p=>{if(p.id===myId)return;seen.add(p.id);let other=players.get(p.id);if(!other){const color=new THREE.Color().setHSL(Math.random(),.75,.52);other=makeBike(color,"");scene.add(other);players.set(p.id,other);}other.userData.name=p.name;other.userData.targetX=p.x;other.userData.targetZ=p.z;other.userData.targetRot=p.rot;});for(const [id,obj] of players){if(!seen.has(id)){scene.remove(obj);players.delete(id);}}updateLeaderboard(state.players);});
    socket.on("disconnect",()=>{$("connection").textContent="DISCONNECTED";online=false;});
  }catch(e){toast("Multiplayer connection error.");}
}
function startGame(isOnline){
  gameStarted=true;$("menu").classList.add("hidden");$("raceInfo").classList.remove("hidden");$("roomLabel").textContent="ROOM: "+room;$("connection").textContent=isOnline?"● ONLINE":"SOLO DEMO";
  online=isOnline;toast(isOnline?"Joined race room "+room:"Solo practice started");
}
function updateLeaderboard(list){
  const sorted=[...list].sort((a,b)=>(b.distance||0)-(a.distance||0));
  const ol=$("leaderList");ol.innerHTML="";
  sorted.slice(0,7).forEach((p,i)=>{const li=document.createElement("li");li.textContent=(p.id===myId?"YOU":p.name||"Rider")+" — "+Math.floor(p.distance||0)+"m";ol.appendChild(li);});
  $("players").textContent=list.length;
  const pos=sorted.findIndex(p=>p.id===myId)+1;$("position").textContent=pos?pos+"/"+sorted.length:"—";
}
function inputValue(){return {left:keys.ArrowLeft||keys.a||touch.left,right:keys.ArrowRight||keys.d||touch.right,gas:keys.ArrowUp||keys.w||touch.gas,brake:keys.ArrowDown||keys.s||touch.brake};}
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04);
  if(gameStarted){
    const input=inputValue();
    const targetSpeed=input.gas?maxSpeed:input.brake?0:Math.max(0,speed-10*dt);
    speed=THREE.MathUtils.damp(speed,targetSpeed,input.brake?6:3,dt);
    const steerInput=(input.left?1:0)-(input.right?1:0);
    steer=THREE.MathUtils.damp(steer,steerInput,8,dt);
    bike.position.x=THREE.MathUtils.clamp(bike.position.x+steer*speed*.0017*dt*60,-5.7,5.7);
    bike.rotation.z=THREE.MathUtils.damp(bike.rotation.z,-steer*.28,7,dt);
    bike.position.y=Math.sin(performance.now()*.012)*.018;
    bike.userData.wheels.forEach(w=>w.rotation.x-=speed*dt*.11);
    distance+=speed*dt*.12;
    $("speed").textContent=Math.round(speed*3.6);
    // Move track/scenery toward rider to simulate forward motion.
    roadGroup.position.z=(roadGroup.position.z+speed*dt*.16)%12;
    scene.children.forEach(o=>{if(o.userData&&o.userData.scenery)o.position.z+=speed*dt*.16;});
    // Camera follows bike smoothly.
    camera.position.x=THREE.MathUtils.damp(camera.position.x,bike.position.x*.48,3,dt);
    camera.lookAt(bike.position.x*.25,1.1,-10);
    // Keep other riders' positions smoothly interpolated.
    for(const other of players.values()){
      other.position.x=THREE.MathUtils.damp(other.position.x,other.userData.targetX||0,5,dt);
      other.position.z=THREE.MathUtils.damp(other.position.z,other.userData.targetZ||-5,5,dt);
      other.rotation.z=THREE.MathUtils.damp(other.rotation.z,other.userData.targetRot||0,5,dt);
    }
    if(online&&socket&&socket.connected&&performance.now()-lastSend>80){
      lastSend=performance.now();socket.emit("playerUpdate",{x:bike.position.x,z:0,rot:bike.rotation.z,speed,distance});
    }
  }
  renderer.render(scene,camera);
}
window.addEventListener("keydown",e=>{keys[e.key.toLowerCase()]=true;keys[e.key]=true;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key))e.preventDefault();});
window.addEventListener("keyup",e=>{keys[e.key.toLowerCase()]=false;keys[e.key]=false;});
function bindHold(id,key){const el=$(id);el.addEventListener("pointerdown",e=>{e.preventDefault();touch[key]=true;});["pointerup","pointerleave","pointercancel"].forEach(ev=>el.addEventListener(ev,()=>touch[key]=false));}
bindHold("left","left");bindHold("right","right");bindHold("gas","gas");bindHold("brake","brake");
$("joinBtn").addEventListener("click",()=>{const name=$("playerName").value.trim()||"Rider";const roomName=$("roomName").value.trim()||"OPEN-RACE";connectMultiplayer(name,roomName);});
$("demoBtn").addEventListener("click",()=>{room="SOLO";startGame(false);});
init3D();
