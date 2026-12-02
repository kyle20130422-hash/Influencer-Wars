const PIXEL_ENEMY_ART = {
  threads: {
    rows: [
      "....KKKKKK....",
      "...KRRRRRRK...",
      "..KRRRRRRRRK..",
      ".KRRRHHHHHRRRK.",
      ".KRRHSSSSHRRK.",
      ".KRRHWSWSHRRK.",
      "..KRRRSSRRRK..",
      "...KRRRRRRK...",
      "..KRRKRRKRRK..",
      ".KKKRRRRRRKKK.",
      "...KK....KK...",
      "...KK....KK...",
      "..KKK....KKK.."
    ]
  },
  ytMaster: {
    rows: [
      "....KKKK....",
      "...KHHHHK...",
      "..KHHHHHHK..",
      "..KHHKKHHK..",
      "..KCCKKCCK..",
      "...KCCCCK...",
      "..KKBBCCBBKK..",
      ".KKBBBBBBBBKK.",
      ".KBBWBBBBWBBK.",
      "..KKBBBBBBKK..",
      "...KKKBBKKK...",
      "...KK....KK...",
      "..KKK....KKK.."
    ]
  },
  dcKid: {
    rows: [
      "....KKKK....",
      "...KHHHHK...",
      "..KHHHHHHK..",
      ".KHHVVVVHHK.",
      ".KHVVWWVVHK.",
      ".KHVVKKVVHK.",
      "..KHVVVVVHK..",
      "...KPVVVK...",
      "..KPPPVPPPK..",
      ".KKPPPPPPPPKK.",
      "...KK....KK...",
      "..KKK....KKK.."
    ]
  },
  igKid: {
    rows: [
      "...KKKK...",
      "..KHHHHK..",
      ".KHHWWWHK.",
      ".KHPWKPHK.",
      "..KPPPPK..",
      ".KPPPPPPK.",
      "KPPKPPKPPK",
      "..KK..KK..",
      ".KKK..KKK."
    ]
  },
  qingqing: {
    rows: [
      "......KKKKKK......",
      ".....KGGGGGGK.....",
      "....KGGGGGGGGK....",
      "...KGGHHHHHHGGK...",
      "..KGGHSSSSSSHGGK..",
      "..KGGHSWSSWSHGGK..",
      "..KGGHSSSSSSHGGK..",
      "...KGGGSSSSGGGK...",
      "....KRRRRRRRRK....",
      "...KRRRRRRRRRRK...",
      "..KKRRRKKKKRRRKK..",
      "...KRRK....KRRK...",
      "...KRRK....KRRK...",
      "...KKKK....KKKK..."
    ]
  },
  gullWrecker: {
    rows: [
      "....KK......KK....",
      "...KCCK....KCCK...",
      "..KCCCCK..KCCCCK..",
      ".KCCCCCCCCCCCCCCK.",
      "KCCCCCCCCCCCCCCCCK",
      ".KCCCCCCKKCCCCCCK.",
      "..KCCCCKKKKCCCCK..",
      "...KCCKKYYKKCCK...",
      "....KKKYYYYKKK....",
      "......KYYYYK......",
      ".....KYYKKYYK.....",
      "....KK......KK...."
    ]
  },
  deadStudent: {
    rows: [
      ".....KKKKKKKK.....",
      "....KYYYYYYYYK....",
      "...KYYHHHHHHYYK...",
      "..KYYHSSSSSSHYYK..",
      "..KYYHSWSSWSHYYK..",
      "...KYYHSSSSSHYYK...",
      "....KYYYYYYYYK....",
      "...KKKBBBBBBKKK...",
      "..KBBKKBBBBKKBBK..",
      ".KBBBKKBBBBKKBBBK.",
      ".KBBBBBBBBBBBBBBK.",
      "..KKBBKK..KKBBKK..",
      "...KKKK....KKKK..."
    ]
  }
};
const PIXEL_ENEMY_PALETTE = {
  K:'#192033',R:'#b84f72',H:'#702b43',S:'#efb6a9',W:'#fff0d7',
  C:'#75b6d9',B:'#47789f',G:'#edc86e',V:'#8067b0',P:'#df8caf',
  Y:'#d8b65e'
};
window.GameEngine = class GameEngine {
  constructor(canvas, callbacks={}) {
    this.canvas=canvas;
    this.outputCtx=canvas.getContext('2d');
    this.pixelCanvas=document.createElement('canvas');
    this.ctx=this.pixelCanvas.getContext('2d');
    this.pixelBlock=3;
    this.callbacks=callbacks;
    this.width=900; this.height=620; this.dpr=1; this.state=null; this.keys={}; this.lastFrame=0; this.raf=0; this.running=false; this.spriteCache=new Map(); this.artCache=new Map();
    this.resize=()=>{
      const r=this.canvas.getBoundingClientRect();
      this.dpr=Math.min(2,window.devicePixelRatio||1);
      this.width=Math.max(320,r.width); this.height=Math.max(280,r.height);
      this.canvas.width=Math.round(this.width*this.dpr); this.canvas.height=Math.round(this.height*this.dpr);
      this.pixelCanvas.width=Math.max(1,Math.ceil(this.width/this.pixelBlock));
      this.pixelCanvas.height=Math.max(1,Math.ceil(this.height/this.pixelBlock));
      this.ctx.setTransform(1/this.pixelBlock,0,0,1/this.pixelBlock,0,0);
      this.ctx.imageSmoothingEnabled=false;
      this.outputCtx=this.canvas.getContext('2d');
      this.outputCtx.setTransform(1,0,0,1,0,0);
      this.outputCtx.imageSmoothingEnabled=false;
    };
    window.addEventListener('resize',this.resize); this.resize();
  }
  presentPixelFrame(){
    const out=this.outputCtx;
    if(!out)return;
    out.setTransform(1,0,0,1,0,0);
    out.imageSmoothingEnabled=false;
    out.clearRect(0,0,this.canvas.width,this.canvas.height);
    out.drawImage(this.pixelCanvas,0,0,this.canvas.width,this.canvas.height);
  }
  start(characterId,mapId='twitch') {
    const char=CreatorData.characters[characterId];
    const stats=char.stats||{attack:100,hp:100,speed:205,recovery:0};
    const map=MapData.maps[mapId]||MapData.maps.twitch;
    this.state={
      characterId,mapId:map.id,time:0,kills:0,level:1,xp:0,xpNeed:10,waitingLevel:false,ended:false,
      enemies:[],shots:[],enemyShots:[],zones:[],gems:[],particles:[],effects:[],weaponFields:[],
      spawnTimer:.35,bossIndex:0,bossTimes:[60,180,270],bossCount:0,nextEnemyId:1,
      shake:0,message:'',messageTime:0,input:{x:0,y:0},
      player:{x:0,y:0,r:11,hp:stats.hp||100,maxHp:stats.hp||100,speed:stats.speed||205,recovery:Math.max(0,Number(stats.recovery)||0),damageMultiplier:(Number(stats.attack)||100)/100*map.damageMultiplier,
        moveSpeed:map.moveSpeed,areaMultiplier:1,cooldownMultiplier:1,xpMultiplier:1,healingMultiplier:map.healingMultiplier,
        magnet:86,facingX:1,invulnerable:0,dashTime:0,dashVX:0,dashVY:0,dashCooldown:0,
        ultimateCooldown:0,cooldowns:{},skills:{[char.initialSkill]:1},weaponLevels:{[char.initialSkill]:1},weaponMods:{[char.initialSkill]:{damageMultiplier:1,cooldownMultiplier:1,projectileBonus:0,pierceBonus:0,rangeMultiplier:1,targetBonus:0,stunBonus:0}},evolvedWeapons:{},passives:{},burnTick:0,burnTime:0,slowTime:0,stunTime:0,animationState:'idle',animationTimer:0,animationNextState:'',animationNextTimer:0,animationPriority:0}
    };
    this.loadCharacterSprites(char); this.keys={}; this.running=true; this.lastFrame=performance.now(); cancelAnimationFrame(this.raf);
    this.raf=requestAnimationFrame(t=>this.loop(t));
  }
  stop(){this.running=false;cancelAnimationFrame(this.raf);}
  pause(){this.stop();}
  resume(){if(!this.state||this.state.ended||this.state.waitingLevel)return;this.running=true;this.lastFrame=performance.now();this.raf=requestAnimationFrame(t=>this.loop(t));}
  loop(now){if(!this.running||!this.state)return;const dt=Math.min(.033,(now-this.lastFrame)/1000||0);this.lastFrame=now;this.update(dt);this.render();if(this.running)this.raf=requestAnimationFrame(t=>this.loop(t));}
  update(dt){
    const s=this.state;if(!s||s.ended||s.waitingLevel)return;const p=s.player;
    s.time+=dt;s.shake=Math.max(0,s.shake-dt*24);s.messageTime=Math.max(0,s.messageTime-dt);
    p.invulnerable=Math.max(0,p.invulnerable-dt);p.dashCooldown=Math.max(0,p.dashCooldown-dt);p.ultimateCooldown=Math.max(0,p.ultimateCooldown-dt);
    p.slowTime=Math.max(0,p.slowTime-dt);p.stunTime=Math.max(0,p.stunTime-dt);
    this.updatePlayerAnimation(dt,p);
    if(p.recovery>0&&p.hp<p.maxHp)p.hp=Math.min(p.maxHp,p.hp+p.recovery*p.healingMultiplier*dt);
    if(p.burnTime>0){p.burnTime-=dt;p.burnTick-=dt;if(p.burnTick<=0){p.burnTick=.5;this.playerDamage(3,null,'燃燒');}}
    let mx=(this.keys.ArrowRight||this.keys.d||this.keys.D?1:0)-(this.keys.ArrowLeft||this.keys.a||this.keys.A?1:0);
    let my=(this.keys.ArrowDown||this.keys.s||this.keys.S?1:0)-(this.keys.ArrowUp||this.keys.w||this.keys.W?1:0);
    const len=Math.hypot(mx,my)||1;s.input={x:mx,y:my};if(mx)p.facingX=Math.sign(mx);
    if(p.dashTime>0){p.x+=p.dashVX*dt;p.y+=p.dashVY*dt;p.dashTime=Math.max(0,p.dashTime-dt);}
    else if(p.stunTime<=0){const slow=p.slowTime>0?.48:1;p.x+=mx/len*p.speed*p.moveSpeed*slow*dt;p.y+=my/len*p.speed*p.moveSpeed*slow*dt;}
    CombatSystem.update(s,dt);
    this.updateSpawning(dt);this.updateEnemies(dt);this.updateZones(dt);this.updateEnemyShots(dt);this.updateShots(dt);this.updateGems(dt);this.updateEffects(dt);
    if(p.hp<=0){this.finish(false);return;}
    if(s.time>=300)this.finish(true);
    if(this.callbacks.onUpdate)this.callbacks.onUpdate(s);
  }
  updateSpawning(dt){
    const s=this.state;s.spawnTimer-=dt;
    if(s.spawnTimer<=0&&s.enemies.filter(e=>!e.boss).length<62){
      this.spawnEnemy();if(s.time>75&&Math.random()<.25)this.spawnEnemy();
      s.spawnTimer=Math.max(.27,.9-s.time*.00175);
    }
    if(s.bossIndex<s.bossTimes.length&&s.time>=s.bossTimes[s.bossIndex]){this.spawnBoss();s.bossIndex++;}
  }
  spawnEnemy(){
    const s=this.state,p=s.player,angle=Math.random()*Math.PI*2;
    const radius=Math.max(this.width,this.height)*.58+Math.random()*90;
    const pool=Object.values(EnemyData.normal);let roll=Math.random(),picked=pool[pool.length-1];
    for(const type of pool){roll-=type.weight;if(roll<=0){picked=type;break;}}
    const t=s.time,scale=1+Math.min(.85,t*.0035);
    const hp=picked.hp*scale;
    s.enemies.push({id:s.nextEnemyId++,x:p.x+Math.cos(angle)*radius,y:p.y+Math.sin(angle)*radius,
      type:picked.id,name:picked.name,role:picked.role,hp,maxHp:hp,speed:picked.speed*(1+Math.min(.18,t*.0007)),
      damage:picked.damage*(1+Math.min(.45,t*.0014)),r:picked.radius,xp:picked.xp,color:picked.color,sprite:picked.sprite,
      attackRange:picked.range||0,attackType:picked.attack||'contact',attackCooldown:1+Math.random()*1.4,
      stun:0,slow:0,burn:0,burnDps:0,burnTick:0,flash:0,boss:false,rangeBand:30});
  }
  spawnBoss(){
    const s=this.state,p=s.player,def=EnemyData.bosses[s.bossCount]||EnemyData.bosses[2];
    const angle=Math.random()*Math.PI*2,radius=Math.max(this.width,this.height)*.62;
    const hp=def.hp*(1+s.time/600);
    const boss={id:s.nextEnemyId++,x:p.x+Math.cos(angle)*radius,y:p.y+Math.sin(angle)*radius,
      type:'boss',bossId:def.id,name:def.name,targetCharacter:def.targetCharacter,targetName:def.targetName,
      targetMultiplier:def.targetMultiplier,attackType:def.attack,attackCooldown:1.4,damage:def.damage,
      hp,maxHp:hp,speed:def.speed,r:def.radius,xp:def.xp,color:def.color,sprite:def.sprite,stun:0,slow:0,burn:0,burnDps:0,
      burnTick:0,flash:0,boss:true,chargeTime:0,chargeVx:0,chargeVy:0,chargeHit:false};
    s.enemies.push(boss);s.bossCount++;
    s.message=def.name+' 出現！特別注意：'+def.targetName+'！';s.messageTime=3.2;GameAudio.play('boss',.7);
  }
  moveToward(e,p,dt,speed=e.speed){const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;e.x+=dx/d*speed*dt;e.y+=dy/d*speed*dt;return d;}
  moveAway(e,p,dt,speed=e.speed){const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy)||1;e.x+=dx/d*speed*dt;e.y+=dy/d*speed*dt;}
  addZone(source,x,y,options={}){
    const s=this.state;s.zones.push({x,y,radius:options.radius||75,warning:options.warning??.65,life:(options.warning??.65)+.55,
      damage:options.damage||10,slow:options.slow||0,stun:options.stun||0,burn:options.burn||0,
      color:options.color||'#ed8295',kind:options.kind||'control',source,triggered:false});
  }
  enemyProjectile(source,x,y,angle,options={}){
    const speed=options.speed||260;const s=this.state;
    s.enemyShots.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r:options.r||6,
      damage:options.damage||9,ttl:options.ttl||3.2,color:options.color||'#c59ae9',kind:options.kind||'chat',
      source,targetCharacter:source?.targetCharacter,targetMultiplier:source?.targetMultiplier,boss:!!source?.boss,name:source?.name||'敵人'});
  }
  updateEnemies(dt){
    const s=this.state,p=s.player;
    for(const e of s.enemies){
      if(e.hp<=0)continue;
      e.flash=Math.max(0,e.flash-dt);e.stun=Math.max(0,(e.stun||0)-dt);e.slow=Math.max(0,(e.slow||0)-dt);
      e.attackCooldown=Math.max(0,e.attackCooldown-dt);
      if(e.burn>0){e.burn-=dt;e.burnTick-=dt;if(e.burnTick<=0){e.burnTick=.25;CombatSystem.damage(s,e,(e.burnDps||3)*.25);}}
      if(e.hp<=0)continue;
      const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;const enemySpeed=e.speed*(e.slow>0?.48:1);
      if(e.stun<=0){
        if(e.boss&&e.bossId==='deadStudent'&&e.chargeTime>0){
          e.x+=e.chargeVx*dt;e.y+=e.chargeVy*dt;e.chargeTime=Math.max(0,e.chargeTime-dt);
          const cd=Math.hypot(p.x-e.x,p.y-e.y);
          if(cd<p.r+e.r+5&&!e.chargeHit){this.playerDamage(e.damage*1.35,e,'死小學生衝撞');e.chargeHit=true;}
        }else if(e.boss){
          if(e.bossId==='gullWrecker'&&d<205)this.moveAway(e,p,dt,enemySpeed*.72);
          else this.moveToward(e,p,dt,enemySpeed);
        }else if(e.attackType==='knowledgeZone'||e.attackType==='chatProjectile'){
          const desired=e.attackType==='knowledgeZone'?235:285;
          if(d>desired+35)this.moveToward(e,p,dt,enemySpeed);
          else if(d<desired-65)this.moveAway(e,p,dt,enemySpeed*.85);
        }else this.moveToward(e,p,dt,enemySpeed);
      }
      const distance=Math.hypot(p.x-e.x,p.y-e.y);
      if(!e.boss&&e.attackType==='knowledgeZone'&&e.attackCooldown<=0&&distance<365){
        this.addZone(e,p.x,p.y,{radius:83,warning:.72,damage:e.damage,slow:2.1,stun:.22,color:'#78b9ec',kind:'knowledge'});
        e.attackCooldown=4.2+Math.random()*.4;
      }else if(!e.boss&&e.attackType==='chatProjectile'&&e.attackCooldown<=0&&distance<410){
        const a=Math.atan2(p.y-e.y,p.x-e.x);this.enemyProjectile(e,e.x,e.y,a,{speed:300,damage:e.damage,r:6,color:'#b08be8',kind:'chat'});
        e.attackCooldown=2.15+Math.random()*.45;
      }
      if(e.boss&&e.attackCooldown<=0&&e.stun<=0){
        if(e.bossId==='qingqing'){
          this.addZone(e,p.x,p.y,{radius:102,warning:.78,damage:27,slow:.65,burn:2.4,color:'#f18a57',kind:'fire'});
          e.attackCooldown=2.65;
        }else if(e.bossId==='gullWrecker'){
          const base=Math.atan2(p.y-e.y,p.x-e.x);
          for(let i=-2;i<=2;i++)this.enemyProjectile(e,e.x,e.y,base+i*.19,{speed:275,damage:16,r:7,color:'#e3f5fb',kind:'feather'});
          e.attackCooldown=2.2;
        }else if(e.bossId==='deadStudent'){
          if(distance<390){const a=Math.atan2(p.y-e.y,p.x-e.x);e.chargeVx=Math.cos(a)*520;e.chargeVy=Math.sin(a)*520;e.chargeTime=.52;e.chargeHit=false;
            s.effects.push({kind:'charge',x:e.x,y:e.y,x2:p.x,y2:p.y,radius:distance,life:.34,maxLife:.34,color:'#f2d276'});}
          e.attackCooldown=3.35;
        }
      }
      if(distance<p.r+e.r+1&&e.attackCooldown<=0&&!e.boss&&e.attackType!=='knowledgeZone'&&e.attackType!=='chatProjectile'){
        this.playerDamage(e.damage,e,e.name);e.attackCooldown=e.type==='threads'?1.25:.82;
      }else if(distance<p.r+e.r+1&&e.boss&&e.attackCooldown<=0){
        this.playerDamage(e.damage,e,e.name);e.attackCooldown=1.05;
      }
    }
    s.enemies=s.enemies.filter(e=>e.hp>0);
  }
  playerDamage(base,source,label='敵方攻擊'){
    const s=this.state,p=s.player;if(p.invulnerable>0||p.hp<=0)return;
    let amount=base;
    if(source?.boss&&source.targetCharacter===s.characterId)amount*=source.targetMultiplier||3.5;
    p.hp=Math.max(0,p.hp-amount);p.invulnerable=.56;s.shake=Math.max(s.shake,amount>40?11:4);
    s.message=source?.boss&&source.targetCharacter===s.characterId?`角色特攻！${label} 造成 ${Math.ceil(amount)} 傷害！`:`受到攻擊：${label}`;
    s.messageTime=1.25;
  }
  updateZones(dt){
    const s=this.state,p=s.player;
    for(let i=s.zones.length-1;i>=0;i--){const z=s.zones[i];z.warning-=dt;z.life-=dt;
      if(z.warning<=0&&!z.triggered){z.triggered=true;const d=Math.hypot(p.x-z.x,p.y-z.y);
        if(d<p.r+z.radius){this.playerDamage(z.damage,z.source,z.kind==='fire'?'火焰爆發':z.kind==='knowledge'?'科普範圍':'範圍攻擊');
          if(z.slow)p.slowTime=Math.max(p.slowTime,z.slow);if(z.stun)p.stunTime=Math.max(p.stunTime,z.stun);if(z.burn){p.burnTime=Math.max(p.burnTime,z.burn);p.burnTick=.1;}
        }
        s.effects.push({kind:'zone',x:z.x,y:z.y,radius:z.radius,life:.28,maxLife:.28,color:z.color});
      }
      if(z.life<=0)s.zones.splice(i,1);
    }
  }
  updateEnemyShots(dt){
    const s=this.state,p=s.player;
    for(let i=s.enemyShots.length-1;i>=0;i--){const b=s.enemyShots[i];b.x+=b.vx*dt;b.y+=b.vy*dt;b.ttl-=dt;
      if(Math.hypot(p.x-b.x,p.y-b.y)<p.r+b.r){this.playerDamage(b.damage,b,b.kind==='feather'?'羽毛彈':'訊息彈');s.enemyShots.splice(i,1);continue;}
      if(b.ttl<=0||Math.abs(b.x-p.x)>this.width*1.6||Math.abs(b.y-p.y)>this.height*1.6)s.enemyShots.splice(i,1);
    }
  }
  updateShots(dt){
    const s=this.state;
    for(let i=s.shots.length-1;i>=0;i--){const b=s.shots[i];b.age+=dt;b.ttl-=dt;
      if(b.homing>0){let target=null,bd=Infinity;for(const e of s.enemies){if(e.hp<=0||b.hit.includes(e.id))continue;const d=Math.hypot(e.x-b.x,e.y-b.y);if(d<bd){bd=d;target=e;}}
        if(target){const desired=Math.atan2(target.y-b.y,target.x-b.x),speed=Math.hypot(b.vx,b.vy),current=Math.atan2(b.vy,b.vx);let diff=((desired-current+Math.PI*3)%(Math.PI*2))-Math.PI;const a=current+Math.max(-b.homing*dt,Math.min(b.homing*dt,diff));b.vx=Math.cos(a)*speed;b.vy=Math.sin(a)*speed;}}
      b.x+=b.vx*dt;b.y+=b.vy*dt;let removed=false;
      for(const e of s.enemies){if(e.hp<=0||b.hit.includes(e.id))continue;if(Math.hypot(e.x-b.x,e.y-b.y)<e.r+b.r){b.hit.push(e.id);CombatSystem.damage(s,e,b.damage);
        if(b.kind==='gold')s.particles.push({x:b.x,y:b.y,vx:0,vy:0,life:.16,max:.16,color:'#ffe39a',r:5});
        if(b.kind==='gull')s.particles.push({x:b.x,y:b.y,vx:0,vy:0,life:.2,max:.2,color:'#eafaff',r:4});
        if(b.pierce<=0){s.shots.splice(i,1);removed=true;break;}b.pierce--;}}
      if(!removed&&(b.ttl<=0||Math.abs(b.x-s.player.x)>this.width*1.8||Math.abs(b.y-s.player.y)>this.height*1.8))s.shots.splice(i,1);
    }
  }
  updateGems(dt){
    const s=this.state,p=s.player;
    for(let i=s.gems.length-1;i>=0;i--){const g=s.gems[i];g.life-=dt;let d=Math.hypot(g.x-p.x,g.y-p.y);
      if(d<p.magnet){const a=Math.atan2(p.y-g.y,p.x-g.x),v=220+(p.magnet-d)*2.1;g.x+=Math.cos(a)*v*dt;g.y+=Math.sin(a)*v*dt;}
      if(d<p.r+g.r+7){this.gainXp(Math.max(1,Math.floor(g.value*p.xpMultiplier)));s.gems.splice(i,1);}else if(g.life<=0)s.gems.splice(i,1);
    }
  }
  updateEffects(dt){const s=this.state;for(let i=s.effects.length-1;i>=0;i--){const fx=s.effects[i];fx.life-=dt;if(fx.life<=0)s.effects.splice(i,1);}for(let i=s.particles.length-1;i>=0;i--){const q=s.particles[i];q.life-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=Math.pow(.05,dt);q.vy*=Math.pow(.05,dt);if(q.life<=0)s.particles.splice(i,1);}}
  gainXp(value){const s=this.state;if(!s)return;s.xp+=value;if(s.xp>=s.xpNeed&&!s.waitingLevel){s.xp-=s.xpNeed;s.level++;s.xpNeed=Math.floor(10+s.level*6.5);s.waitingLevel=true;this.stop();GameAudio.play('levelUp',.7);if(this.callbacks.onLevelUp)this.callbacks.onLevelUp(s);}}
  continueAfterLevel(){const s=this.state;if(!s)return;s.waitingLevel=false;if(s.xp>=s.xpNeed){s.xp-=s.xpNeed;s.level++;s.xpNeed=Math.floor(10+s.level*6.5);s.waitingLevel=true;if(this.callbacks.onLevelUp)this.callbacks.onLevelUp(s);return;}this.resume();}
  finish(win){const s=this.state;if(!s||s.ended)return;s.ended=true;this.stop();if(this.callbacks.onFinish)this.callbacks.onFinish(s,win);}
  render(){
    const s=this.state,ctx=this.ctx,w=this.width,h=this.height;if(!s){this.drawBackdrop();this.presentPixelFrame();return;}const p=s.player,c=CreatorData.characters[s.characterId];
    ctx.save();ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=false;if(s.shake>0)ctx.translate((Math.random()-.5)*s.shake,(Math.random()-.5)*s.shake);
    const camX=p.x-w/2,camY=p.y-h/2;ctx.translate(-camX,-camY);this.drawWorld(camX,camY,w,h,s.mapId);
    for(const g of s.gems){ctx.fillStyle=g.value>10?'#ffe08c':'#72c9ef';ctx.fillRect(Math.round(g.x-3),Math.round(g.y-3),6,6);ctx.fillStyle='#f4ffff';ctx.fillRect(Math.round(g.x-1),Math.round(g.y-1),2,2);}
    for(const z of s.zones)this.drawZone(z);
    for(const fx of s.effects)this.drawEffect(fx);
    for(const b of s.enemyShots){ctx.fillStyle=b.color;ctx.fillRect(Math.round(b.x-b.r),Math.round(b.y-b.r),Math.max(3,b.r*2),Math.max(3,b.r*2));ctx.fillStyle='#ffffff88';ctx.fillRect(Math.round(b.x-1),Math.round(b.y-1),2,2);}
    for(const b of s.shots){ctx.fillStyle=b.kind==='gold'||b.kind==='goldRain'?'#f3d17c':b.kind==='gull'?'#e8f5f8':b.kind==='fistWave'?'#ff9667':b.kind==='fan'?'#95d8c1':'#fff';ctx.fillRect(Math.round(b.x-b.r),Math.round(b.y-b.r),Math.max(3,b.r*2),Math.max(3,b.r*2));if(b.kind==='goldRain'){ctx.fillStyle='#fff1bd';ctx.fillRect(Math.round(b.x-2),Math.round(b.y-b.r-4),4,5);}}
    for(const e of s.enemies)this.drawEnemy(e);
    for(const q of s.particles){ctx.globalAlpha=Math.max(0,q.life/q.max);ctx.fillStyle=q.color;ctx.fillRect(Math.round(q.x-q.r/2),Math.round(q.y-q.r/2),Math.max(1,q.r),Math.max(1,q.r));}ctx.globalAlpha=1;
    this.drawPlayer(p,c);ctx.restore();
    const boss=s.enemies.find(e=>e.boss);if(boss){const bw=Math.min(420,w*.62),x=(w-bw)/2,y=h-34;ctx.fillStyle='#0b1119e8';ctx.fillRect(x-9,y-30,bw+18,42);ctx.fillStyle='#f4e6de';ctx.font='bold 22px monospace';ctx.textAlign='center';ctx.fillText(boss.name+'  ·  特攻對象：'+boss.targetName,w/2,y-10,bw+4);ctx.fillStyle='#563541';ctx.fillRect(x,y,bw,8);ctx.fillStyle='#e2788c';ctx.fillRect(x,y,bw*Math.max(0,boss.hp/boss.maxHp),8);}
    if(s.messageTime>0){ctx.save();ctx.globalAlpha=Math.min(1,s.messageTime);ctx.textAlign='center';ctx.font='bold 27px monospace';const tw=Math.min(w-24,560);ctx.fillStyle='#111820ed';ctx.fillRect((w-tw)/2,48,tw,55);ctx.fillStyle='#ffe2a0';ctx.fillText(s.message,w/2,83,tw-18);ctx.restore();}
    this.presentPixelFrame();
  }
  drawBackdrop(){this.drawWorld(0,0,this.width,this.height,'twitch');}
  hashTile(x,y){let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);n=Math.imul(n^(n>>>13),1274126177);return (n^(n>>>16))>>>0;}
  drawWorld(cx,cy,w,h,mapId='twitch'){
    const ctx=this.ctx,map=MapData.maps[mapId]||MapData.maps.twitch,p=map.palette,size=40;
    ctx.fillStyle=p.dark;ctx.fillRect(cx,cy,w,h);
    const sx=Math.floor(cx/size),sy=Math.floor(cy/size),ex=Math.ceil((cx+w)/size),ey=Math.ceil((cy+h)/size);
    for(let tx=sx;tx<=ex;tx++)for(let ty=sy;ty<=ey;ty++){
      const x=tx*size,y=ty*size,hv=this.hashTile(tx,ty),tone=(hv%5===0)?p.a:(hv%3===0)?p.b:p.floor;
      ctx.fillStyle=tone;ctx.fillRect(x,y,size,size);ctx.strokeStyle=p.grid+'66';ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,size-1,size-1);
      if(hv%11===0){ctx.fillStyle=p.accent+'35';ctx.fillRect(x+7,y+8,5,3);ctx.fillRect(x+13,y+8,3,3);}
      if(hv%17===0){ctx.fillStyle=p.detail+'30';ctx.fillRect(x+size-9,y+size-11,4,4);}
      if(hv%31===0)this.drawMapProp(x+8,y+9,mapId,hv);
    }
    const background=this.getArtImage(map.background);
    if(background){
      const bw=background.naturalWidth||1152,bh=background.naturalHeight||648;
      const scale=Math.max(w/bw,h/bh),dw=bw*scale,dh=bh*scale;
      ctx.imageSmoothingEnabled=false;
      // 地圖圖面是完整場景底圖，固定填滿鏡頭，避免玩家移動到圖片邊緣後掉出地圖。
      ctx.drawImage(background,cx+(w-dw)/2,cy+(h-dh)/2,dw,dh);
    }else{
      this.drawMapLandmark(mapId,p);
    }
  }
  drawMapProp(x,y,mapId,hv){
    const ctx=this.ctx;
    if(mapId==='twitch'){
      ctx.fillStyle='#17132b';ctx.fillRect(x,y,23,24);ctx.fillStyle='#8d4ed1';ctx.fillRect(x+3,y+3,17,4);ctx.fillStyle='#58d7ec';ctx.fillRect(x+4,y+11,5,4);ctx.fillRect(x+13,y+11,5,4);ctx.fillStyle='#44356c';ctx.fillRect(x+3,y+19,17,3);
    }else if(mapId==='threads'){
      ctx.fillStyle='#1a151e';ctx.fillRect(x,y,25,18);ctx.fillStyle='#d95d82';ctx.fillRect(x+3,y+3,15,3);ctx.fillRect(x+3,y+9,19,3);ctx.fillStyle='#efadc0';ctx.fillRect(x+18,y+3,4,4);ctx.fillRect(x+7,y+14,3,3);
    }else{
      ctx.fillStyle='#121d2a';ctx.fillRect(x,y,25,19);ctx.fillStyle='#71b7e8';ctx.fillRect(x+3,y+3,19,10);ctx.fillStyle='#263b4d';ctx.fillRect(x+5,y+15,15,2);ctx.fillStyle='#e7c56e';ctx.fillRect(x+19,y+4,2,2);
    }
  }
  drawMapLandmark(mapId,p){
    const ctx=this.ctx;
    if(mapId==='twitch'){
      ctx.fillStyle='#17132b';ctx.fillRect(-230,-250,460,78);ctx.fillStyle='#4c2677';ctx.fillRect(-216,-238,432,50);ctx.fillStyle='#ad65ef';ctx.fillRect(-216,-238,432,4);ctx.fillRect(-216,-192,432,3);ctx.fillStyle='#2c2250';ctx.fillRect(-92,-224,184,24);ctx.fillStyle='#57d9f1';ctx.fillRect(-82,-218,164,3);ctx.fillStyle='#ae75ed';ctx.fillRect(-35,-214,70,15);
    }else if(mapId==='threads'){
      ctx.fillStyle='#1a141f';ctx.fillRect(-245,-250,490,76);ctx.fillStyle='#59283e';ctx.fillRect(-230,-237,460,49);ctx.fillStyle='#f0759b';ctx.fillRect(-230,-237,460,4);ctx.fillStyle='#311c2c';ctx.fillRect(-100,-224,200,24);ctx.fillStyle='#e9a6bb';ctx.fillRect(-85,-218,170,3);ctx.fillStyle='#f0759b';ctx.fillRect(-22,-213,44,13);
    }else{
      ctx.fillStyle='#142334';ctx.fillRect(-245,-250,490,78);ctx.fillStyle='#29445d';ctx.fillRect(-230,-237,460,49);ctx.fillStyle='#71b7e8';ctx.fillRect(-230,-237,460,4);ctx.fillStyle='#152232';ctx.fillRect(-100,-224,200,24);ctx.fillStyle='#e7c56e';ctx.fillRect(-88,-218,176,3);ctx.fillStyle='#5b9dcc';ctx.fillRect(-28,-213,56,13);
    }
  }
  getArtImage(src){
    if(!src)return null;
    let entry=this.artCache.get(src);
    if(!entry){
      const image=new Image();
      entry={image,loaded:false,error:false};
      image.onload=()=>{entry.loaded=true;};
      image.onerror=()=>{entry.error=true;};
      this.artCache.set(src,entry);
      image.src=src;
    }
    return entry.loaded&&!entry.error?entry.image:null;
  }
  loadCharacterSprites(char){
    if(!char)return;
    const animations=char.animations||{};
    for(const key of ['idle','attack','skill1','skill2','skill3']){
      const src=animations[key];if(!src)continue;
      const cacheKey=char.id+':'+key,old=this.spriteCache.get(cacheKey);
      if(old&&old.src===src)continue;
      const image=new Image();
      const entry={src,image,loaded:false,sheet:null,error:false};
      image.onload=()=>{
        entry.loaded=true;
        // Animated GIFs are drawn natively by the browser; PNG/JPEG sheets are sliced automatically
        // when they are a clear horizontal or vertical frame strip.
        const mime=(src.match(/^data:image\/([^;]+)/i)||[])[1]||'';
        if(mime!=='gif'&&mime!=='webp'){
          const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
          const ratio=w/Math.max(1,h),inverse=h/Math.max(1,w);
          const horizontal=Math.round(ratio),vertical=Math.round(inverse);
          if(horizontal>=2&&horizontal<=16&&Math.abs(ratio-horizontal)<.16){entry.sheet={direction:'horizontal',frames:horizontal,frameWidth:w/horizontal,frameHeight:h};}
          else if(vertical>=2&&vertical<=16&&Math.abs(inverse-vertical)<.16){entry.sheet={direction:'vertical',frames:vertical,frameWidth:w,frameHeight:h/vertical};}
        }
      };
      image.onerror=()=>{entry.error=true;};
      this.spriteCache.set(cacheKey,entry);image.src=src;
    }
  }
  updatePlayerAnimation(dt,p){
    if(p.animationTimer>0){
      p.animationTimer=Math.max(0,p.animationTimer-dt);
      if(p.animationTimer===0){
        if(p.animationNextState){p.animationState=p.animationNextState;p.animationTimer=p.animationNextTimer||.45;p.animationNextState='';p.animationNextTimer=0;}
        else {p.animationState='idle';p.animationPriority=0;}
      }
    }
  }
  getPlayerAnimation(char,p){
    const animations=char.animations||{};
    const wanted=p.animationState||'idle';
    if(animations[wanted])return wanted;
    if(wanted.startsWith('skill')&&animations.attack)return 'attack';
    if(wanted==='attack'&&animations.idle)return 'idle';
    if(animations.idle)return 'idle';
    return '';
  }
  drawPlayer(p,char){
    const ctx=this.ctx;ctx.save();ctx.translate(Math.round(p.x),Math.round(p.y));
    ctx.globalAlpha=p.invulnerable>0&&Math.floor(performance.now()/65)%2?.35:1;
    const key=this.getPlayerAnimation(char,p),src=key&&(char.animations||{})[key];
    const cacheKey=key&&char.id+':'+key,entry=cacheKey&&this.spriteCache.get(cacheKey);
    if(src&&(!entry||entry.src!==src)){this.loadCharacterSprites(char);}
    const sprite=cacheKey&&this.spriteCache.get(cacheKey);
    if(sprite&&sprite.loaded&&!sprite.error){
      const img=sprite.image,sheet=sprite.sheet;
      let frameW=sheet?sheet.frameWidth:(img.naturalWidth||img.width),frameH=sheet?sheet.frameHeight:(img.naturalHeight||img.height);
      frameW=Math.max(1,frameW);frameH=Math.max(1,frameH);
      const scale=Math.min(68/frameW,78/frameH),drawW=frameW*scale,drawH=frameH*scale;
      if(p.facingX<0)ctx.scale(-1,1);
      ctx.imageSmoothingEnabled=false;
      if(sheet){
        const frame=Math.floor(performance.now()/110)%sheet.frames;
        const sx=sheet.direction==='horizontal'?frame*frameW:0;
        const sy=sheet.direction==='vertical'?frame*frameH:0;
        ctx.drawImage(img,sx,sy,frameW,frameH,-drawW/2,-drawH/2,drawW,drawH);
      }else ctx.drawImage(img,-drawW/2,-drawH/2,drawW,drawH);
    }else{
      ctx.fillStyle=char.color||'#8ecbe7';ctx.fillRect(-9,-11,18,22);
      ctx.fillStyle='#111820';ctx.fillRect(-5,-5,3,3);ctx.fillRect(3,-5,3,3);
      ctx.fillStyle='#f5f0e4';ctx.fillRect(-4,4,8,2);ctx.strokeStyle='#f7f3e7';ctx.strokeRect(-9.5,-11.5,19,23);
    }
    ctx.restore();
  }
  drawEnemy(e){
    const ctx=this.ctx;
    ctx.save();
    ctx.translate(Math.round(e.x),Math.round(e.y));
    ctx.globalAlpha=e.flash>0?.48:1;
    const sprite=this.getArtImage(e.sprite);
    let visual={width:e.r*2,height:e.r*2};
    if(sprite){
      const maxSize=e.boss?104:48,sw=sprite.naturalWidth||sprite.width,sh=sprite.naturalHeight||sprite.height;
      const scale=Math.min(maxSize/sw,maxSize/sh),dw=sw*scale,dh=sh*scale;
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(sprite,-dw/2,-dh/2,dw,dh);
      visual={width:dw,height:dh};
    }else{
      visual=this.drawPixelEnemy(e)||this.drawGenericPixelEnemy(e);
    }
    ctx.restore();
    const barW=Math.max(e.r*2,visual.width*.78);
    const barX=e.x-barW/2;
    const barY=e.y-visual.height/2-(e.boss?11:7);
    if(e.boss||e.hp<e.maxHp){
      ctx.fillStyle='#10151d';
      ctx.fillRect(barX,barY,barW,4);
      ctx.fillStyle=e.boss?'#f28b8d':'#9bd7b5';
      ctx.fillRect(barX,barY,barW*Math.max(0,e.hp/e.maxHp),4);
    }
    if(e.boss){
      ctx.save();
      ctx.font='bold 18px monospace';
      ctx.textAlign='center';
      ctx.fillStyle='#fff2d7';
      ctx.fillText(e.name,e.x,e.y-visual.height/2-16,barW+60);
      ctx.restore();
    }
  }
  drawPixelEnemy(e){
    const art=PIXEL_ENEMY_ART[e.boss?e.bossId:e.type];
    if(!art||!art.rows?.length)return null;
    const ctx=this.ctx,rows=art.rows;
    const cell=e.boss?4:3;
    const cols=Math.max(...rows.map(row=>row.length));
    const width=cols*cell,height=rows.length*cell;
    for(let y=0;y<rows.length;y++){
      const row=rows[y],rowOffset=(cols-row.length)/2;
      for(let x=0;x<row.length;x++){
        const color=PIXEL_ENEMY_PALETTE[row[x]];
        if(!color)continue;
        ctx.fillStyle=color;
        ctx.fillRect(-width/2+(rowOffset+x)*cell,-height/2+y*cell,cell,cell);
      }
    }
    return {width,height};
  }
  drawGenericPixelEnemy(e){
    const ctx=this.ctx,cell=3,rows=[
      "...KKKK...",
      "..KCCCCK..",
      ".KCCWWCCK.",
      ".KCCKKCCK.",
      "..KCCCCK..",
      "...KCCK...",
      "..KK..KK.."
    ];
    const width=rows[0].length*cell,height=rows.length*cell;
    const shade=e.color||'#79a9d8';
    for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++){
      const ch=rows[y][x];if(ch==='.')continue;
      ctx.fillStyle=ch==='K'?'#192033':ch==='W'?'#fff0d7':shade;
      ctx.fillRect(-width/2+x*cell,-height/2+y*cell,cell,cell);
    }
    return {width,height};
  }
  drawZone(z){const ctx=this.ctx;const warning=Math.max(0,Math.min(1,z.warning/.72));ctx.save();ctx.globalAlpha=z.triggered?.14:.10+.18*warning;ctx.fillStyle=z.color;ctx.beginPath();ctx.arc(z.x,z.y,z.radius,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.8;ctx.strokeStyle=z.color;ctx.lineWidth=3;ctx.setLineDash(z.triggered?[]:[7,5]);ctx.beginPath();ctx.arc(z.x,z.y,z.radius,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.restore();}
  drawEffect(fx){const ctx=this.ctx;ctx.save();const alpha=Math.max(0,fx.life/fx.maxLife);ctx.globalAlpha=alpha;
    if(fx.kind==='chain'){ctx.strokeStyle=fx.color;ctx.lineWidth=3;ctx.beginPath();fx.points.forEach((pt,i)=>{if(i===0)ctx.moveTo(pt.x,pt.y);else ctx.lineTo(pt.x,pt.y);});ctx.stroke();}
    else if(fx.kind==='slash'||fx.kind==='fist'||fx.kind==='evolvedSlash'){
      ctx.strokeStyle=fx.color;ctx.lineWidth=fx.kind==='evolvedSlash'?11:7;ctx.beginPath();
      const radius=fx.radius*(fx.kind==='evolvedSlash'?.55:.55),dir=fx.direction||1;
      ctx.arc(fx.x,fx.y,radius,dir>0?-.92:Math.PI-.92,dir>0?.92:Math.PI+.92);ctx.stroke();
      if(fx.kind==='evolvedSlash'){ctx.lineWidth=3;ctx.beginPath();ctx.arc(fx.x,fx.y,radius*.82,dir>0?-.78:Math.PI-.78,dir>0?.78:Math.PI+.78);ctx.stroke();}
    }
    else if(fx.kind==='charge'){ctx.strokeStyle=fx.color;ctx.lineWidth=4;ctx.setLineDash([8,6]);ctx.beginPath();ctx.moveTo(fx.x,fx.y);ctx.lineTo(fx.x2,fx.y2);ctx.stroke();ctx.setLineDash([]);}
    else if(fx.kind==='fistWave'){
      ctx.strokeStyle=fx.color;ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(fx.x,fx.y);ctx.lineTo(fx.x+(fx.direction||1)*fx.radius,fx.y);ctx.stroke();
      ctx.strokeStyle='#ffe0c4';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(fx.x,fx.y-10);ctx.lineTo(fx.x+(fx.direction||1)*fx.radius,fx.y-10);ctx.stroke();
    }
    else if(fx.kind==='goldRain'){
      const r=fx.radius*(.45+(.55-alpha)*.55);ctx.strokeStyle=fx.color;ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(fx.x,fx.y,r,r*.45,0,0,Math.PI*2);ctx.stroke();
      for(let i=-2;i<=2;i++){ctx.fillStyle='#ffe9a6';ctx.fillRect(fx.x+i*r*.28-3,fx.y-r*.35,6,12);}
    }
    else if(fx.kind==='gullSwarm'){
      ctx.strokeStyle=fx.color;ctx.lineWidth=4;const r=fx.radius*(1.25-alpha*.6);for(let i=0;i<8;i++){const a=i*Math.PI/4+alpha*.8;ctx.beginPath();ctx.arc(fx.x+Math.cos(a)*r*.55,fx.y+Math.sin(a)*r*.55,9,Math.PI,0);ctx.stroke();}
    }
    else{const r=fx.radius*(1-alpha*.65);ctx.strokeStyle=fx.color;ctx.lineWidth=fx.kind==='dragon'||fx.kind==='weaponEvolve'?9:5;ctx.beginPath();ctx.arc(fx.x,fx.y,r,0,Math.PI*2);ctx.stroke();if(['dragon','weaponEvolve','sanctuary'].includes(fx.kind)){ctx.beginPath();ctx.arc(fx.x,fx.y,r*.62,0,Math.PI*2);ctx.stroke();if(fx.kind==='weaponEvolve'){ctx.beginPath();ctx.arc(fx.x,fx.y,r*.34,0,Math.PI*2);ctx.stroke();}}}
    ctx.restore();
  }
};
