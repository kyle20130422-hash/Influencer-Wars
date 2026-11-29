window.ProgressionSystem = (() => {
  const fallback = [
    {id:'damage',name:'全面攻勢',category:'通用強化',description:'所有武器與技能傷害增加 8%。',apply:p=>p.damageMultiplier*=1.08},
    {id:'speed',name:'靈活步伐',category:'通用強化',description:'移動速度增加 8%。',apply:p=>p.moveSpeed*=1.08},
    {id:'health',name:'體力訓練',category:'通用強化',description:'最大生命值增加 20，並恢復 20 點。',apply:p=>{p.maxHp+=20;p.hp=Math.min(p.maxHp,p.hp+20);}},
    {id:'magnet',name:'粉絲磁場',category:'通用強化',description:'經驗晶片吸取範圍增加 20%。',apply:p=>p.magnet*=1.2},
    {id:'area',name:'擴音器',category:'通用強化',description:'範圍技能效果增加 10%。',apply:p=>p.areaMultiplier*=1.1},
    {id:'recovery',name:'應援補給',category:'通用強化',description:'每秒生命回復增加 0.15 HP。',apply:p=>p.recovery+=.15}
  ];
  const weaponUpgradeTypes = {
    zunSlash: [
      {type:'damage',name:'斬擊強化',description:'星氣爆元斬傷害 +18%。',apply:m=>m.damageMultiplier*=1.18},
      {type:'speed',name:'極速連斬',description:'星氣爆元斬攻擊速度 +15%。',apply:m=>m.cooldownMultiplier*=.85},
      {type:'range',name:'龍脈擴張',description:'斬擊範圍 +20%，額外命中 1 名敵人。',apply:m=>{m.rangeMultiplier*=1.20;m.targetBonus+=1;}}
    ],
    fireGold: [
      {type:'damage',name:'純金加重',description:'金條攻擊傷害 +14%。',apply:m=>m.damageMultiplier*=1.14},
      {type:'speed',name:'快速出金',description:'金條攻擊速度 +12%。',apply:m=>m.cooldownMultiplier*=.88},
      {type:'projectile',name:'加量不加價',description:'每次金條攻擊投擲物 +1。',apply:m=>m.projectileBonus+=1},
      {type:'pierce',name:'高密度金條',description:'金條額外穿透 1 名敵人。',apply:m=>m.pierceBonus+=1}
    ],
    fireFist: [
      {type:'damage',name:'重拳訓練',description:'獸控之拳傷害 +14%。',apply:m=>m.damageMultiplier*=1.14},
      {type:'speed',name:'拳速提升',description:'獸控之拳攻擊速度 +12%。',apply:m=>m.cooldownMultiplier*=.88},
      {type:'range',name:'震波擴大',description:'拳擊範圍 +14%，並增加擊中目標數。',apply:m=>{m.rangeMultiplier*=1.14;m.targetBonus+=1;}}
    ],
    maiGull: [
      {type:'damage',name:'強力海鷗',description:'海鷗攻擊傷害 +14%。',apply:m=>m.damageMultiplier*=1.14},
      {type:'speed',name:'飛行編隊',description:'海鷗出擊速度 +12%。',apply:m=>m.cooldownMultiplier*=.88},
      {type:'projectile',name:'海鷗增援',description:'每次召喚海鷗數量 +1。',apply:m=>m.projectileBonus+=1},
      {type:'pierce',name:'俯衝穿透',description:'海鷗額外穿透 1 名敵人。',apply:m=>m.pierceBonus+=1}
    ],
    maiProtected: [
      {type:'damage',name:'宣導震撼力',description:'保育宣導音波傷害 +14%。',apply:m=>m.damageMultiplier*=1.14},
      {type:'speed',name:'快速宣導',description:'保育宣導攻擊速度 +12%。',apply:m=>m.cooldownMultiplier*=.88},
      {type:'range',name:'擴大宣導範圍',description:'音波範圍 +14%，暈眩時間小幅增加。',apply:m=>{m.rangeMultiplier*=1.14;m.stunBonus+=.25;}}
    ]
  };

  function shuffle(list) {
    const a=list.slice();
    for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
    return a;
  }
  function ensureWeapon(p,id) {
    p.weaponLevels ||= {};
    p.weaponMods ||= {};
    p.evolvedWeapons ||= {};
    if(!p.weaponMods[id])p.weaponMods[id]={damageMultiplier:1,cooldownMultiplier:1,projectileBonus:0,pierceBonus:0,rangeMultiplier:1,targetBonus:0,stunBonus:0};
    if(!Number.isFinite(p.weaponLevels[id]))p.weaponLevels[id]=p.skills[id]||0;
    return p.weaponMods[id];
  }
  function isRoleWeapon(id,state) {
    const skill=CreatorData.skills[id];
    return !!(skill&&skill.weapon&&skill.owner===state.characterId);
  }
  function weaponUpgradeChoices(id,state) {
    const skill=CreatorData.skills[id],p=state.player,level=p.weaponLevels?.[id]||p.skills[id]||1;
    if(level>=7||p.evolvedWeapons?.[id])return [];
    const variants=shuffle(weaponUpgradeTypes[id]||[
      {type:'damage',name:'武器傷害強化',description:skill.name+' 傷害 +14%。',apply:m=>m.damageMultiplier*=1.14},
      {type:'speed',name:'武器攻速強化',description:skill.name+' 攻擊速度 +12%。',apply:m=>m.cooldownMultiplier*=.88},
      {type:'range',name:'武器範圍強化',description:skill.name+' 攻擊範圍 +14%。',apply:m=>m.rangeMultiplier*=1.14}
    ]);
    // 每個已持有武器最多同時提供兩種不同強化，避免升級畫面被同一把武器塞滿。
    return variants.slice(0,2).map(v=>({
      id:`weapon:${id}:${v.type}`,sourceId:id,modType:v.type,weaponVariant:v,
      name:v.name,category:`武器強化・Lv.${level} → Lv.${level+1}`,
      description:v.description+`（選擇後武器升至 Lv.${level+1}${level+1===7?'，並立即自動進化':''}）`,kind:'weaponUpgrade'
    }));
  }
  function getChoices(state) {
    const char=CreatorData.characters[state.characterId],p=state.player;
    p.weaponLevels ||= {};
    p.weaponMods ||= {};
    p.evolvedWeapons ||= {};
    if(!p.weaponLevels[char.initialSkill])p.weaponLevels[char.initialSkill]=p.skills[char.initialSkill]||1;
    for(const id of char.skills){if(isRoleWeapon(id,state)&&(p.skills[id]||0)>0)ensureWeapon(p,id);}
    const candidates=[];

    for(const id of char.skills) {
      const skill=CreatorData.skills[id],level=p.skills[id]||0;
      if(skill.weapon) {
        if(level===0)candidates.push({id:'unlockWeapon:'+id,sourceId:id,name:'新武器：'+skill.name,category:'解鎖角色武器',description:skill.description,kind:'unlockWeapon'});
        else candidates.push(...weaponUpgradeChoices(id,state));
      } else if(level===0) {
        candidates.push({id:'unlock:'+id,sourceId:id,name:'解鎖能力：'+skill.name,category:'角色專屬能力・'+skill.category,description:skill.description,kind:'unlockSkill'});
      } else if(level<(skill.maxLevel||5)) {
        candidates.push({id:'skill:'+id,sourceId:id,name:'強化能力：'+skill.name,category:'角色能力強化 Lv.'+level,description:'提升效果並縮短冷卻。'+skill.description,kind:'upgradeSkill'});
      }
    }

    for(const [id,skill] of Object.entries(SkillData.universal)) {
      const level=p.skills[id]||0;
      if(level===0)candidates.push({id:'unlock:'+id,sourceId:id,name:'新能力：'+skill.name,category:'通用能力',description:skill.description,kind:'unlockSkill'});
      else if(level<(skill.maxLevel||5))candidates.push({id:'skill:'+id,sourceId:id,name:'強化能力：'+skill.name,category:'通用能力強化 Lv.'+level,description:'提升效果並縮短冷卻。'+skill.description,kind:'upgradeSkill'});
    }
    for(const [id,passive] of Object.entries(SkillData.passives)) {
      const level=p.passives[id]||0;
      if(level<passive.maxLevel)candidates.push({id:'passive:'+id,sourceId:id,name:(level===0?'取得被動：':'強化被動：')+passive.name,category:passive.category+(level?' Lv.'+level:''),description:passive.description,kind:'passive'});
    }
    const base=fallback.map(c=>({...c,kind:'base'}));
    const weaponOptions=candidates.filter(c=>c.kind==='weaponUpgrade');
    const guaranteedWeapon=weaponOptions.length?weaponOptions[Math.floor(Math.random()*weaponOptions.length)]:null;
    const rest=shuffle([...candidates.filter(c=>c.kind!=='weaponUpgrade'),...base]);
    const picks=guaranteedWeapon?[guaranteedWeapon,...rest.slice(0,2)]:rest.slice(0,3);
    while(picks.length<3)picks.push(base[(picks.length+state.level)%base.length]);
    return picks;
  }
  function applyChoice(choice,state) {
    const p=state.player;
    if(choice.kind==='unlockWeapon') {
      const skill=CreatorData.skills[choice.sourceId];
      p.skills[choice.sourceId]=1;p.weaponLevels ||= {};p.weaponLevels[choice.sourceId]=1;
      ensureWeapon(p,choice.sourceId);
      window.GameAudio.play('levelUp',.65);
      return '取得新武器：'+skill.name+' Lv.1';
    }
    if(choice.kind==='weaponUpgrade') {
      const id=choice.sourceId,skill=CreatorData.skills[id],mods=ensureWeapon(p,id);
      const current=p.weaponLevels[id]||p.skills[id]||1;
      if(current>=7)return skill.evolutionName+' 已達最高階';
      choice.weaponVariant.apply(mods);
      const next=current+1;p.weaponLevels[id]=next;p.skills[id]=next;
      if(next>=7) {
        p.evolvedWeapons[id]=true;
        state.effects.push({kind:'weaponEvolve',x:p.x,y:p.y,radius:235,life:1.15,maxLife:1.15,color:'#f4d47d'});
        state.shake=Math.max(state.shake,11);
        state.message=`武器進化！${skill.name} → ${skill.evolutionName||'新境界'}`;
        state.messageTime=3.2;
        window.GameAudio.play('levelUp',.95);
        return `武器進化！${skill.evolutionName||skill.name}`;
      }
      return `${skill.name} 升至 Lv.${next}：${choice.weaponVariant.name}`;
    }
    if(choice.kind==='unlockSkill') {
      p.skills[choice.sourceId]=1;
      const data=CreatorData.skills[choice.sourceId]||SkillData.universal[choice.sourceId];
      window.GameAudio.play(choice.sourceId);
      return '已解鎖能力：'+data.name;
    }
    if(choice.kind==='upgradeSkill') {
      const data=CreatorData.skills[choice.sourceId]||SkillData.universal[choice.sourceId];
      p.skills[choice.sourceId]=Math.min(data.maxLevel||5,(p.skills[choice.sourceId]||0)+1);
      return '能力強化：'+data.name;
    }
    if(choice.kind==='passive') {
      const id=choice.sourceId;p.passives[id]=(p.passives[id]||0)+1;
      switch(id) {
        case 'bell': p.cooldownMultiplier*=.94; break;
        case 'membership': {p.maxHp+=15;const heal=15*(p.healingMultiplier||1);p.hp=Math.min(p.maxHp,p.hp+heal);break;}
        case 'algorithm': p.xpMultiplier*=1.1;break;
        case 'chat': p.magnet*=1.25;break;
        case 'support': p.damageMultiplier*=1.08;break;
      }
      return '被動能力提升：'+SkillData.passives[id].name;
    }
    choice.apply(p);return choice.name;
  }
  return {getChoices,applyChoice,ensureWeapon,isRoleWeapon};
})();
