window.CombatSystem = (() => {
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const rand=(a,b)=>a+Math.random()*(b-a);
  function nearest(state,max=Infinity,from=state.player) {
    let chosen=null,bd=max;
    for(const e of state.enemies){if(e.hp<=0)continue;const d=dist(from,e);if(d<bd){bd=d;chosen=e;}}
    return chosen;
  }
  function damage(state,e,amount) {
    if(!e||e.hp<=0)return;
    e.hp-=amount;e.flash=.09;
    if(e.hp<=0){e.hp=0;state.kills++;state.gems.push({x:e.x,y:e.y,value:e.boss?24:e.xp||1,r:e.boss?8:5,life:30});
      for(let i=0;i<(e.boss?22:7);i++){const a=Math.random()*Math.PI*2,v=30+Math.random()*120;state.particles.push({x:e.x,y:e.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.4,max:.4,color:e.color,r:2+Math.random()*2});}
      if(e.boss){const heal=15*(state.player.healingMultiplier||1);state.player.hp=Math.min(state.player.maxHp,state.player.hp+heal);state.message='Boss 擊敗！生命恢復 '+Math.round(heal);state.messageTime=2;}
    }
  }
  function hitRadius(state, radius, amount, options={}) {
    const p=state.player, r=radius*p.areaMultiplier;
    for(const e of state.enemies){if(e.hp<=0)continue;if(dist(p,e)<=r+e.r){damage(state,e,amount);if(options.stun)e.stun=Math.max(e.stun||0,options.stun);if(options.knockback){const d=dist(p,e)||1;e.x+=(e.x-p.x)/d*options.knockback;e.y+=(e.y-p.y)/d*options.knockback;}if(options.burn){e.burn=Math.max(e.burn,options.burn);e.burnDps=Math.max(e.burnDps||0,amount*.18);}}
    }
    state.effects.push({kind:options.effect||'ring',x:p.x,y:p.y,radius:r,life:.55,maxLife:.55,color:options.color||'#d9f4ff'});
  }
  function fireProjectile(state, skillId, skill, level, target, extra={}) {
    const p=state.player;
    if(!target)return;
    const dx=target.x-p.x,dy=target.y-p.y,d=Math.hypot(dx,dy)||1,a=Math.atan2(dy,dx);
    const count=extra.count||1,spread=extra.spread||.12;
    const isWeapon=!!p.weaponLevels?.[skillId],mods=isWeapon?(p.weaponMods?.[skillId]||{}):{};
    const levelScale=isWeapon?1+(level-1)*.06:1+(level-1)*.23;
    const baseDamage=(skill.damage||20)*levelScale*(mods.damageMultiplier||1)*p.damageMultiplier*(extra.damageMultiplier||1);
    const speed=(skill.speed||400)*(extra.speedMultiplier||1);
    for(let i=0;i<count;i++){
      const ang=a+(i-(count-1)/2)*spread;
      state.shots.push({kind:extra.kind||skillId,x:p.x+Math.cos(ang)*14,y:p.y+Math.sin(ang)*14,vx:Math.cos(ang)*speed,vy:Math.sin(ang)*speed,speed,age:0,ttl:extra.ttl||2.2,damage:baseDamage,pierce:(skill.pierce||0)+(mods.pierceBonus||0)+Math.floor((level-1)/2)+(extra.pierceBonus||0),hit:[],r:extra.r||6,homing:extra.homingOverride??(skill.homing||0),targetId:target.id});
    }
    window.GameAudio.play(skillId,.55);
  }
  function chainAttack(state, amount, count, range, color, skillId) {
    const first=nearest(state,range);
    if(!first)return;
    const pts=[{x:state.player.x,y:state.player.y}],used=new Set();let cur=first;used.add(cur);pts.push({x:cur.x,y:cur.y});damage(state,cur,amount);
    for(let n=1;n<count;n++){
      let next=null,bd=range;
      for(const e of state.enemies){if(e.hp<=0||used.has(e))continue;const d=dist(cur,e);if(d<bd){bd=d;next=e;}}
      if(!next)break;cur=next;used.add(cur);pts.push({x:cur.x,y:cur.y});damage(state,cur,amount*.72);
    }
    state.effects.push({kind:'chain',points:pts,color,life:.3,maxLife:.3});
    window.GameAudio.play(skillId,.5);
  }
  function configuredCooldown(state,id,fallback) {
    const char=CreatorData.characters[state.characterId];
    const index=char?.skills?.indexOf(id) ?? -1;
    const value=index>=0?Number(char.stats?.cooldowns?.[index]):NaN;
    return Number.isFinite(value)&&value>0?value:fallback;
  }
  function playCharacterAnimation(state,skillId,duration=.48,priorityOverride=0) {
    const p=state.player,char=CreatorData.characters[state.characterId];
    if(!p||!char)return;
    const index=Array.isArray(char.skills)?char.skills.indexOf(skillId):-1;
    const definition=CreatorData.skills[skillId]||SkillData.universal[skillId];
    const priority=Math.max(priorityOverride,index+1,definition?.trigger==='ultimate'?4:0);
    if((p.animationTimer||0)>0&&(p.animationPriority||0)>priority)return;
    p.animationPriority=priority;
    const special=index>=0?'skill'+(index+1):'';
    const animations=char.animations||{};
    const hasSpecial=!!(special&&animations[special]);
    const hasAttack=!!animations.attack;
    p.animationState=hasAttack?'attack':(hasSpecial?special:'idle');
    p.animationTimer=(hasAttack&&hasSpecial)?0.12:(hasSpecial?duration:(hasAttack?Math.max(.2,duration):0));
    p.animationNextState=hasAttack&&hasSpecial?special:'';
    p.animationNextTimer=hasAttack&&hasSpecial?duration:0;
  }
  function isWeapon(state,id) {
    const skill=CreatorData.skills[id];
    return !!(skill&&skill.weapon&&skill.owner===state.characterId);
  }
  function getWeaponMods(state,id) {
    const p=state.player;
    if(!p.weaponMods)p.weaponMods={};
    return p.weaponMods[id]||(p.weaponMods[id]={damageMultiplier:1,cooldownMultiplier:1,projectileBonus:0,pierceBonus:0,rangeMultiplier:1,targetBonus:0,stunBonus:0});
  }
  function evolvedWeaponAttack(state,id,skill,level,amount,mods) {
    const p=state.player,target=nearest(state,760);
    if(id==='zunSlash') {
      // 龍脈斬：大幅擴張前方斬擊扇形，四重劍氣對範圍內敵人造成連續重擊。
      const range=skill.radius*3.35*p.areaMultiplier*(mods.rangeMultiplier||1);
      const dir=p.facingX||1;
      const halfAngle=1.30;
      let totalHits=0;
      for(const e of state.enemies){
        if(e.hp<=0)continue;
        const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy);
        const forward=dx*dir,side=Math.abs(dy);
        if(d<=range+e.r&&forward>=-e.r&&side<=Math.max(52,forward)*Math.tan(halfAngle)){
          // 四重劍氣：總倍率 4.6 倍，並以短暫硬直防止敵人直接穿過斬擊區。
          for(let pulse=0;pulse<4;pulse++)damage(state,e,amount*1.15);
          e.stun=Math.max(e.stun||0,.22);
          totalHits++;
        }
      }
      for(let i=0;i<5;i++)state.effects.push({kind:'evolvedSlash',x:p.x,y:p.y,direction:dir,radius:range*(.62+i*.095),life:.42+i*.045,maxLife:.62,color:['#fff0b4','#f6dc8c','#c7b5ff','#a18be8','#f8efcf'][i]});
      state.shake=13;
      state.message='星氣爆元・龍脈斬！四重龍脈劍氣命中 '+totalHits+' 名敵人！';state.messageTime=1.7;
      window.GameAudio.play(id,.95);return true;
    }
    if(id==='fireGold') {
      const center=target||{x:p.x+p.facingX*180,y:p.y};
      const count=11+(mods.projectileBonus||0)*2;
      for(let i=0;i<count;i++){
        const offset=(i-(count-1)/2)*18+(Math.random()-.5)*12;
        state.shots.push({kind:'goldRain',x:center.x+offset,y:center.y-150-Math.random()*75,vx:(Math.random()-.5)*34,vy:440+Math.random()*70,speed:470,age:0,ttl:1.35,damage:amount*2.05,pierce:4+(mods.pierceBonus||0),hit:[],r:9,homing:0,targetId:center.id});
      }
      state.effects.push({kind:'goldRain',x:center.x,y:center.y,radius:105,life:.68,maxLife:.68,color:'#f4d17c'});state.shake=9;window.GameAudio.play(id,.95);return true;
    }
    if(id==='fireFist') {
      const angle=p.facingX<0?Math.PI:0,count=5+(mods.projectileBonus||0);
      for(let i=0;i<count;i++){
        const a=angle+(i-(count-1)/2)*.23;
        state.shots.push({kind:'fistWave',x:p.x+Math.cos(a)*18,y:p.y+Math.sin(a)*18,vx:Math.cos(a)*420,vy:Math.sin(a)*420,speed:420,age:0,ttl:1.7,damage:amount*2.15,pierce:5+(mods.pierceBonus||0),hit:[],r:12,homing:0});
      }
      state.effects.push({kind:'fistWave',x:p.x,y:p.y,direction:p.facingX,radius:220,life:.48,maxLife:.48,color:'#ff9868'});state.shake=10;window.GameAudio.play(id,.9);return true;
    }
    if(id==='maiGull') {
      if(!target)return false;
      const fake={...skill,speed:skill.speed*1.18,damage:skill.damage*1.7,pierce:skill.pierce+3,homing:4.2};
      fireProjectile(state,id,fake,level,target,{kind:'gull',count:8+(mods.projectileBonus||0)*2,spread:1.05,r:8,damageMultiplier:1.18,homingOverride:4.2,pierceBonus:2,ttl:3.1});
      state.effects.push({kind:'gullSwarm',x:p.x,y:p.y,radius:115,life:.55,maxLife:.55,color:'#e6f8ff'});return true;
    }
    if(id==='maiProtected') {
      state.weaponFields ||= [];
      state.weaponFields.push({kind:'gullSanctuary',life:5.2,tick:0,interval:.82,radius:285*p.areaMultiplier*(mods.rangeMultiplier||1),damage:amount*1.55,stun:1.0+(mods.stunBonus||0),sourceId:id});
      state.message='海鷗保育結界展開！';state.messageTime=1.8;
      state.effects.push({kind:'sanctuary',x:p.x,y:p.y,radius:285,life:.7,maxLife:.7,color:'#8ddcf1'});window.GameAudio.play(id,.85);return true;
    }
    return false;
  }
  function updateWeaponFields(state,dt) {
    const p=state.player;state.weaponFields ||= [];
    for(let i=state.weaponFields.length-1;i>=0;i--){
      const field=state.weaponFields[i];field.life-=dt;field.tick-=dt;
      if(field.tick<=0){
        field.tick=field.interval;
        for(const e of state.enemies){if(e.hp<=0)continue;if(dist(p,e)<=field.radius+e.r){damage(state,e,field.damage);e.stun=Math.max(e.stun||0,field.stun);}}
        state.effects.push({kind:'sanctuary',x:p.x,y:p.y,radius:field.radius,life:.48,maxLife:.48,color:'#8ddcf1'});
      }
      if(field.life<=0)state.weaponFields.splice(i,1);
    }
  }

  function useSkill(state,id) {
    const skill=CreatorData.skills[id]||SkillData.universal[id];
    if(!skill)return false;
    const p=state.player,isWeaponSkill=isWeapon(state,id),level=isWeaponSkill?(p.weaponLevels?.[id]||p.skills[id]||0):(p.skills[id]||0);
    if(level<=0)return false;
    const mods=isWeaponSkill?getWeaponMods(state,id):{};
    const cd=configuredCooldown(state,id,skill.cooldown||5)*p.cooldownMultiplier*(mods.cooldownMultiplier||1)/Math.max(1,1+(level-1)*(isWeaponSkill ? .035 : .055));
    if((p.cooldowns[id]||0)>0)return false;
    p.cooldowns[id]=cd;
    playCharacterAnimation(state,id,skill.trigger==='ultimate'?.82:.48);
    const levelScale=isWeaponSkill?1+(level-1)*.06:1+(level-1)*.23;
    const amount=(skill.damage||20)*levelScale*(mods.damageMultiplier||1)*p.damageMultiplier;
    if(isWeaponSkill&&p.evolvedWeapons?.[id])return evolvedWeaponAttack(state,id,skill,level,amount,mods);
    switch(id){
      case 'zunSlash': {
        const radius=skill.radius*p.areaMultiplier*(1+(level-1)*.06)*(mods.rangeMultiplier||1);
        const dir=p.facingX||1;
        const targets=state.enemies.filter(e=>{
          if(e.hp<=0)return false;
          const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy),forward=dx*dir;
          return d<radius+e.r&&forward>=-e.r&&Math.abs(dy)<=Math.max(28,forward)*Math.tan(.98);
        }).sort((a,b)=>dist(p,a)-dist(p,b));
        const maxTargets=2+Math.floor(level/2)+(mods.targetBonus||0);
        targets.slice(0,maxTargets).forEach(e=>damage(state,e,amount));
        state.effects.push({kind:'slash',x:p.x,y:p.y,direction:dir,radius,life:.28,maxLife:.28,color:'#f2d37c'});
        window.GameAudio.play(id,.72);break;
      }
      case 'fireGold': fireProjectile(state,id,skill,level,nearest(state,680),{kind:'gold',count:1+(level>=3?1:0)+(mods.projectileBonus||0),spread:.16,r:7});break;
      case 'fireFist': {
        const radius=skill.radius*p.areaMultiplier*(1+(level-1)*.04)*(mods.rangeMultiplier||1);
        const targets=state.enemies.filter(e=>e.hp>0&&dist(p,e)<radius+e.r).sort((a,b)=>dist(p,a)-dist(p,b)).slice(0,2+Math.floor(level/2)+(mods.targetBonus||0));
        for(const e of targets){damage(state,e,amount);const d=dist(p,e)||1;e.x+=(e.x-p.x)/d*(skill.knockback+level*15);e.y+=(e.y-p.y)/d*(skill.knockback+level*15);}
        state.effects.push({kind:'fist',x:p.x+p.facingX*22,y:p.y,radius,life:.22,maxLife:.22,color:'#ff9a66'});window.GameAudio.play(id,.65);break;
      }
      case 'maiGull': fireProjectile(state,id,skill,level,nearest(state,700),{kind:'gull',count:1+(level>=4?1:0)+(mods.projectileBonus||0),spread:.22,r:7});break;
      case 'maiProtected': hitRadius(state,skill.radius*(1+(level-1)*.05)*(mods.rangeMultiplier||1),amount*.35,{stun:skill.stun+level*.18+(mods.stunBonus||0),effect:'sonic',color:'#8ddcf1'});window.GameAudio.play(id,.6);break;
      case 'subscribe': {
        const target=nearest(state,650);if(!target)break;
        const fake={...skill,speed:340,damage:skill.damage+(level-1)*8,pierce:0};
        fireProjectile(state,id,fake,level,target,{kind:'fan',count:Math.min(5,skill.shots+Math.floor((level-1)/2)),spread:.38,r:5});break;
      }
      case 'like': hitRadius(state,skill.radius*(1+(level-1)*.1),amount,{effect:'like',color:'#f1d273'});window.GameAudio.play(id,.55);break;
      case 'share': chainAttack(state,amount,skill.bounces+Math.floor((level-1)/2),skill.range*(1+(level-1)*.06),'#9de3c8',id);break;
      default: return false;
    }
    return true;
  }
  function update(state,dt) {
    const p=state.player;
    updateWeaponFields(state,dt);
    for(const id of Object.keys(p.cooldowns))p.cooldowns[id]=Math.max(0,p.cooldowns[id]-dt);
    const char=CreatorData.characters[state.characterId];
    for(const id of [...char.skills,'subscribe','like','share']){
      const skill=CreatorData.skills[id]||SkillData.universal[id];
      if(!skill||(p.skills[id]||0)<=0||skill.trigger==='dash'||skill.trigger==='ultimate')continue;
      if((p.cooldowns[id]||0)<=0)useSkill(state,id);
    }
  }
  function useDash(state) {
    const p=state.player,skill=CreatorData.skills.zunFly;
    if(state.characterId!=='zun'||(p.skills.zunFly||0)<=0||(p.dashCooldown||0)>0)return false;
    let dx=state.input.x,dy=state.input.y;
    if(!dx&&!dy){const t=nearest(state,Infinity);if(t){dx=p.x-t.x;dy=p.y-t.y;}else dx=p.facingX||1;}
    const len=Math.hypot(dx,dy)||1;dx/=len;dy/=len;
    p.dashVX=dx*skill.speed;p.dashVY=dy*skill.speed;p.dashTime=skill.duration*(1+(p.skills.zunFly-1)*.12);p.invulnerable=Math.max(p.invulnerable,skill.invulnerable);p.dashCooldown=configuredCooldown(state,'zunFly',skill.cooldown)*p.cooldownMultiplier/Math.max(1,1+(p.skills.zunFly-1)*.08);playCharacterAnimation(state,'zunFly',.5,4);
    state.effects.push({kind:'dash',x:p.x,y:p.y,life:.35,maxLife:.35,color:'#b9a6ff'});window.GameAudio.play('zunFly',.75);return true;
  }
  function useUltimate(state) {
    const char=CreatorData.characters[state.characterId],id=char.ultimateSkill,skill=CreatorData.skills[id],p=state.player;
    if((p.skills[id]||0)<=0||(p.ultimateCooldown||0)>0)return false;
    const level=p.skills[id],amount=skill.damage*(1+(level-1)*.24)*p.damageMultiplier;
    playCharacterAnimation(state,id,.9);
    if(id==='zunDragon'){
      hitRadius(state,skill.radius*(1+(level-1)*.08),amount,{stun:skill.stun+level*.25,effect:'dragon',color:'#9d8add',knockback:45});
      state.shake=12;state.message='我的右手！撐不住了！黑延龍之力！';
    }else if(id==='fireStar'){
      hitRadius(state,skill.radius*(1+(level-1)*.08),amount,{burn:skill.burn+level*.35,effect:'fire',color:'#f08b5d',knockback:65});
      state.shake=14;state.message='星氣爆元斬火火放！青青石！';
    }else if(id==='maiHeadache'){
      hitRadius(state,skill.radius*(1+(level-1)*.08),amount,{stun:skill.stun+level*.1,effect:'headache',color:'#90d9ee'});
      state.shake=9;state.message='頭痛攻擊！';
    }
    p.ultimateCooldown=configuredCooldown(state,id,skill.cooldown)*p.cooldownMultiplier/Math.max(1,1+(level-1)*.07);
    state.messageTime=2.4;window.GameAudio.play(id,.9);return true;
  }
  return {update,useSkill,useDash,useUltimate,damage,nearest,updateWeaponFields};
})();
