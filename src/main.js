(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const overlays = ['homeOverlay','gachaOverlay','eventsOverlay','skinsOverlay','feedbackOverlay','selectOverlay','mapSelectOverlay','helpOverlay','upgradeOverlay','pauseOverlay','resultOverlay'];
  let selectedCharacter = 'zun', selectedMap = 'twitch', selectedPool = '', selectedSkinCharacter = 'all', selectedFeedbackFiles = [], mode = 'menu', engine, lastMessage = '', toastTimer = 0;
  function show(id) { overlays.forEach(x => { const el=$(x); if(el)el.classList.toggle('hidden',x!==id); }); }
  function hideOverlays() { overlays.forEach(x => { const el=$(x); if(el)el.classList.add('hidden'); }); }
  function formatTime(value) { const sec=Math.floor(value),min=Math.floor(sec/60);return String(min).padStart(2,'0')+':'+String(sec%60).padStart(2,'0'); }
  function getBest() { try { return Number(localStorage.getItem('tcSurvivalBest')||0); } catch (_) { return 0; } }
  function setBest(value) { try { if(value>getBest())localStorage.setItem('tcSurvivalBest',String(value)); } catch (_) {} }
  function setMode(next) { mode=next; document.body.classList.toggle('in-game',next==='playing'||next==='paused'||next==='level'); }
  function menu() {
    setMode('menu'); if(engine)engine.stop(); $('hud').classList.add('hidden');$('skillStrip').classList.add('hidden');
    $('bestRecord').textContent='最佳紀錄：'+(getBest()?formatTime(getBest()):'尚無'); renderAllMeta(); show('homeOverlay'); if(engine)engine.render();
  }
  function startGame() {
    setMode('playing');lastMessage='';hideOverlays();$('hud').classList.remove('hidden');$('skillStrip').classList.remove('hidden');$('clearRewardResult').classList.add('hidden');engine.start(selectedCharacter,selectedMap);updateHud(engine.state);
  }
  function pauseGame() {
    if(mode==='playing'){setMode('paused');engine.pause();show('pauseOverlay');}
    else if(mode==='paused'){setMode('playing');hideOverlays();engine.resume();}
  }
  function toast(text) { const el=$('toast');el.textContent=text;el.classList.remove('hidden');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.add('hidden'),2300); }
  function updateCurrency() {
    const profile=GameMeta.getProfile();
    $('topCurrency').textContent=profile.currency.toLocaleString('zh-TW');
    $('gachaCurrency').textContent=profile.currency.toLocaleString('zh-TW');
    $('eventCurrency').textContent=profile.currency.toLocaleString('zh-TW');
  }
  function updateHud(state) {
    if(!state)return;const p=state.player;
    $('hpText').textContent=Math.ceil(p.hp)+' / '+Math.ceil(p.maxHp);$('hpBar').style.width=(100*p.hp/p.maxHp)+'%';
    $('levelText').textContent=state.level;$('xpText').textContent=Math.floor(state.xp)+' / '+state.xpNeed;$('xpBar').style.width=(100*state.xp/state.xpNeed)+'%';
    $('timeText').textContent=formatTime(state.time);$('killText').textContent=state.kills;
    const map=MapData.maps[state.mapId];$('mapNameText').textContent=map.shortName;$('mapBonusText').textContent=map.bonusText;
    const char=CreatorData.characters[state.characterId],initial=CreatorData.skills[char.initialSkill];
    const initialLevel=p.weaponLevels?.[char.initialSkill]||p.skills[char.initialSkill]||1;
    $('basicSkillText').textContent=(p.evolvedWeapons?.[char.initialSkill]?(initial.evolutionName||initial.name):initial.name)+' Lv.'+initialLevel;
    const skillIcon=$('basicSkillText').parentElement?.querySelector('.tcs-skill-icon');
    const art=window.TCSArt?.characters?.[state.characterId];
    if(skillIcon&&art?.skillIcon&&skillIcon.getAttribute('src')!==art.skillIcon)skillIcon.src=art.skillIcon;
    const weaponLines=[];
    for(const id of char.skills){const skill=CreatorData.skills[id],lv=p.weaponLevels?.[id]||0;if(skill.weapon&&lv>0){const evolved=!!p.evolvedWeapons?.[id];weaponLines.push(evolved?`${skill.evolutionName||skill.name} MAX`:`${skill.name} Lv.${lv}/7`);}}
    $('weaponProgressText').textContent=weaponLines.join('｜')||'尚未取得其他武器';
    const unlocked=[];for(const id of char.skills){const lv=p.skills[id]||0;if(lv>0&&!CreatorData.skills[id].weapon)unlocked.push(CreatorData.skills[id].name+' Lv.'+lv);}
    for(const [id,skill] of Object.entries(SkillData.universal)){const lv=p.skills[id]||0;if(lv>0)unlocked.push(skill.name+' Lv.'+lv);}
    $('unlockedSkillText').textContent=unlocked.join('、')||'—';
    const passives=Object.entries(p.passives).filter(([,lv])=>lv>0).map(([id,lv])=>SkillData.passives[id].name+' Lv.'+lv);$('passiveText').textContent=passives.join('、')||'尚未取得';
    const hasDash=state.characterId==='zun'&&(p.skills.zunFly||0)>0;$('dashButton').disabled=!hasDash||(p.dashCooldown||0)>0;$('dashButton').textContent=!hasDash?'閃避未解鎖':(p.dashCooldown>0?'閃避 '+p.dashCooldown.toFixed(1)+'s':'閃避 [Shift]');
    const ultId=char.ultimateSkill,hasUltimate=(p.skills[ultId]||0)>0;$('ultimateButton').disabled=!hasUltimate||(p.ultimateCooldown||0)>0;$('ultimateButton').textContent=!hasUltimate?'大招未解鎖':(p.ultimateCooldown>0?'大招 '+p.ultimateCooldown.toFixed(1)+'s':'大招 [Space]');
    if(state.messageTime>0&&state.message&&state.message!==lastMessage){lastMessage=state.message;toast(state.message);}if(state.messageTime<=0)lastMessage='';
  }
  function openUpgrade(state) {
    setMode('level');show('upgradeOverlay');const box=$('upgradeChoices');box.innerHTML='';const choices=ProgressionSystem.getChoices(state);
    for(const choice of choices){const button=document.createElement('button');button.className='upgrade-card upgrade-'+choice.kind;const kind=document.createElement('span');kind.className='kind';kind.textContent=choice.category;const title=document.createElement('b');title.textContent=choice.name;const desc=document.createElement('small');desc.textContent=choice.description;button.append(kind,title,desc);button.addEventListener('click',()=>{const notice=ProgressionSystem.applyChoice(choice,engine.state);setMode('playing');hideOverlays();toast(notice);updateHud(engine.state);engine.continueAfterLevel();},{once:true});box.appendChild(button);}
  }
  function finish(state,won) {
    setMode('result');$('hud').classList.add('hidden');$('skillStrip').classList.add('hidden');setBest(state.time);
    let reward=0;if(won){const result=GameMeta.recordClear();reward=result.reward;}
    $('resultTitle').textContent=won?'生存成功！':'挑戰結束';
    $('resultDescription').textContent=won?'你撐過了 5 分鐘生存挑戰。地圖：'+MapData.maps[state.mapId].name:'生命值歸零了。地圖：'+MapData.maps[state.mapId].name+'；本次未達成通關條件，因此沒有發放通關獎勵。';
    $('resultTime').textContent=formatTime(state.time);$('resultKills').textContent=state.kills;$('resultLevel').textContent=state.level;
    const rewardBox=$('clearRewardResult');
    if(won){rewardBox.textContent=`通關獎勵：✦ ${reward.toLocaleString('zh-TW')} 小奇點已存入帳戶。`;rewardBox.classList.remove('hidden');}else rewardBox.classList.add('hidden');
    updateCurrency();renderHomeSummary();show('resultOverlay');
  }
  function renderHomeSummary() {
    const profile=GameMeta.getProfile(),events=window.TCSCloud?.getEvents?.() || GameMeta.activeEvents();
    const visibleEvents=events.filter(event=>event.status!=='ended');
    $('homeEventSummary').textContent=visibleEvents.length?`目前有 ${visibleEvents.length} 個活動`:'目前沒有進行中的活動';
    $('homeCollectionSummary').textContent=`目前收藏 ${Object.values(profile.inventory).reduce((a,b)=>a+Number(b||0),0)} 張角色卡`;
    const duplicateTotal=Object.values(profile.duplicateTokens||{}).reduce((sum,value)=>sum+Number(value||0),0);
    const ownedSkinTotal=Object.values(profile.ownedSkins||{}).filter(Boolean).length;
    const skinSummary=$('homeSkinSummary');
    if(skinSummary)skinSummary.textContent=`外觀碎片 ${duplicateTotal} 個｜已兌換外觀 ${ownedSkinTotal} 款`;
    $('bestRecord').textContent='最佳紀錄：'+(getBest()?formatTime(getBest()):'尚無');
  }
  function createEl(tag,cls,text) { const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el; }
  function addEmpty(container,text) { container.appendChild(createEl('div','empty-state',text)); }
  function formatDate(value) { if(!value)return '不限時間';const date=new Date(value);return Number.isNaN(date.getTime())?'不限時間':date.toLocaleString('zh-TW',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}); }
  function addCardArtwork(container,card) {
    const profile=GameMeta.getProfile();
    const skinId=profile.equippedSkins?.[card.id];
    const skin=(window.TCSCloud?.getSkins?.() || []).find(item=>item.id===skinId);
    const src=skin?.image_url || card.animations?.idle || window.TCSArt?.characters?.[card.id]?.animations?.idle || '';
    if(src){const img=document.createElement('img');img.src=src;img.alt=card.name;container.appendChild(img);}
    else container.appendChild(createEl('span','card-initial',card.name.slice(0,1)));
  }
  function renderCollection(containerId) {
    const container=$(containerId);container.innerHTML='';const {cards}=GameMeta.getContent(),profile=GameMeta.getProfile();
    const owned=cards.filter(card=>(profile.inventory[card.id]||0)>0);
    if(!owned.length){addEmpty(container,'目前還沒有角色卡；新增角色並開放卡池後，就能開始收藏。');return;}
    owned.forEach(card=>{
      const item=createEl('div','collection-card');const art=createEl('div','collection-art');addCardArtwork(art,card);
      const info=createEl('div','collection-info');
      const duplicateCount=Number(profile.duplicateTokens?.[card.id]||0);
      info.append(createEl('b','',card.name),createEl('small','',`持有 ${profile.inventory[card.id]} 張｜外觀碎片 ${duplicateCount}`));
      item.append(art,info);container.appendChild(item);
    });
  }
  function renderGacha() {
    const pools=window.TCSCloud?.getPools?.() || [],select=$('gachaPoolSelect'),previous=selectedPool;select.innerHTML='';
    if(!pools.length){const option=document.createElement('option');option.value='';option.textContent='目前沒有可用卡池';select.appendChild(option);selectedPool='';}
    else{pools.forEach(pool=>{const option=document.createElement('option');option.value=pool.id;option.textContent=pool.title+(pool.status==='upcoming'?'（即將開始）':pool.status==='ended'?'（已結束）':'');select.appendChild(option);});selectedPool=pools.some(p=>p.id===previous)?previous:pools[0].id;select.value=selectedPool;}
    const pool=pools.find(p=>p.id===selectedPool);$('gachaPoolTitle').textContent=pool?pool.title:'尚未開放卡池';
    const bannerHost=$('gachaBanner');
    let bannerImage=bannerHost.querySelector('.gacha-banner-media');
    if(pool?.banner_url){
      if(!bannerImage){bannerImage=createEl('img','gacha-banner-media');bannerImage.alt='卡池橫幅';bannerImage.draggable=false;bannerHost.insertBefore(bannerImage,bannerHost.firstChild);}
      if(bannerImage.src!==pool.banner_url)bannerImage.src=pool.banner_url;
      bannerHost.classList.add('has-custom-banner');
    }else{bannerImage?.remove();bannerHost.classList.remove('has-custom-banner');}
    const start=pool?.starts_at || pool?.startAt,end=pool?.ends_at || pool?.endAt;
    const cardCount=pool?.cardIds?.length || 0;
    $('gachaPoolDescription').textContent=pool?[pool.description||'卡池內收錄的角色皆為等機率招募。',pool.reward?`獎勵：${pool.reward}`:'',`收錄角色：${(pool.characterNames||[]).join('、') || cardCount+' 位'}`,`期限：${formatDate(start)} ～ ${formatDate(end)}`].filter(Boolean).join('｜'):'管理員發布卡池並加入可抽角色後，即可開始招募。';
    const canDraw=!!pool&&pool.status==='active'&&cardCount>0;
    $('drawOneButton').disabled=!canDraw;$('drawTenButton').disabled=!canDraw;
    $('gachaRateNote').textContent=!pool?'目前沒有已發布的卡池。':pool.status==='upcoming'?'此卡池尚未開始，開放時間到了即可招募。':pool.status==='ended'?'此卡池已結束，無法再進行招募。':!cardCount?'此卡池的角色資料尚未同步至目前遊戲版本。':'卡池內所有角色皆為等機率招募，沒有稀有度分類。';
    updateCurrency();renderCollection('collectionGrid');
  }
  function renderDrawResults(results) {
    const box=$('gachaResults');box.innerHTML='';box.className='gacha-results';
    results.forEach((card,index)=>{
      const item=createEl('div','draw-result-card');const number=createEl('small','draw-number',String(index+1).padStart(2,'0'));
      const art=createEl('div','draw-card-art');addCardArtwork(art,card);const name=createEl('b','',card.name);item.append(number,art,name);box.appendChild(item);
    });
  }
  function performDraw(count) {
    const before=GameMeta.getProfile().duplicateTokens || {};
    const beforeTotal=Object.values(before).reduce((sum,value)=>sum+Number(value||0),0);
    const result=GameMeta.draw(selectedPool,count);if(!result.ok){toast(result.message);return;}
    const after=GameMeta.getProfile().duplicateTokens || {};
    const afterTotal=Object.values(after).reduce((sum,value)=>sum+Number(value||0),0);
    const gained=Math.max(0,afterTotal-beforeTotal);
    renderDrawResults(result.results);updateCurrency();renderCollection('collectionGrid');renderHomeSummary();renderSkins();
    const message=`招募完成，消耗 ${result.cost} 小奇點，剩餘 ${result.balance}。`+(gained?`重複角色轉換成 ${gained} 個外觀碎片。`:'');
    toast(message);
  }
  function renderSkins() {
    const container=$('skinList'); if(!container)return;
    container.innerHTML='';
    const profile=GameMeta.getProfile();
    const skins=window.TCSCloud?.getSkins?.() || [];
    const characters=GameMeta.getContent().cards;
    const summary=$('skinFragmentSummary');
    const filters=$('skinCharacterFilters');
    const totalTokens=Object.values(profile.duplicateTokens||{}).reduce((sum,value)=>sum+Number(value||0),0);
    const ownedCount=Object.values(profile.ownedSkins||{}).filter(Boolean).length;
    $('skinTokenTotal').textContent=totalTokens.toLocaleString('zh-TW');
    if(summary){
      summary.innerHTML='';
      characters.forEach(character=>{
        const count=Number(profile.duplicateTokens?.[character.id]||0);
        const item=createEl('div','skin-token-card');
        item.append(createEl('span','skin-token-avatar',character.name.slice(0,1)),createEl('span','skin-token-name',character.name),createEl('small','skin-token-caption','專屬碎片'),createEl('b','skin-token-count',String(count)));
        summary.appendChild(item);
      });
    }
    if(filters){
      filters.innerHTML='';
      const addFilter=(id,label,count)=>{
        const suffix='（'+count+'）';
        const button=createEl('button',selectedSkinCharacter===id?'skin-filter active':'skin-filter',label+suffix);
        button.type='button';button.dataset.skinFilter=id;filters.appendChild(button);
      };
      addFilter('all','全部外觀',skins.length);
      characters.forEach(character=>addFilter(character.id,character.name,skins.filter(skin=>skin.character_key===character.id).length));
    }
    const status=$('skinCollectionStatus');
    if(status)status.textContent='上架 '+skins.length+' 款｜已擁有 '+ownedCount+' 款';
    const visibleSkins=skins.filter(skin=>selectedSkinCharacter==='all'||skin.character_key===selectedSkinCharacter);
    if(!skins.length){addEmpty(container,'目前沒有上架外觀。管理員上架後，外觀會自動出現在這裡。');return;}
    if(!visibleSkins.length){addEmpty(container,'這名角色目前沒有上架外觀，請切換其他角色分類。');return;}
    visibleSkins.forEach(skin=>{
      const character=characters.find(card=>card.id===skin.character_key) || {name:skin.character_key};
      const available=Number(profile.duplicateTokens?.[skin.character_key]||0);
      const cost=Math.max(1,Number(skin.duplicate_cost)||5);
      const owned=!!profile.ownedSkins?.[skin.id];
      const equipped=profile.equippedSkins?.[skin.character_key]===skin.id;
      const card=createEl('article','skin-card');
      const art=createEl('div','skin-art');
      const image=createEl('img','');image.src=skin.image_url||'';image.alt=skin.name;image.loading='lazy';image.draggable=false;
      image.onerror=()=>{art.innerHTML='';art.appendChild(createEl('span','skin-art-fallback','NO IMAGE'));};
      art.appendChild(image);
      const info=createEl('div','skin-info');
      const state=createEl('span',equipped?'skin-state equipped':owned?'skin-state owned':'skin-state available',equipped?'EQUIPPED':owned?'OWNED':'EXCHANGE');
      info.append(state,createEl('b','',skin.name),createEl('small','', '角色：'+character.name),createEl('p','',skin.description||'角色限定外觀。'),createEl('small','', '需求：'+cost+' 碎片｜目前：'+available));
      const action=createEl('button',equipped?'skin-equipped':'skin-action',equipped?'已裝備':owned?'裝備外觀':'兌換外觀（'+cost+'）');
      action.type='button';action.disabled=equipped||(!owned&&available<cost);
      if(!owned)action.dataset.redeemSkin=skin.id;else if(!equipped)action.dataset.equipSkin=skin.id;
      info.appendChild(action);card.append(art,info);container.appendChild(card);
    });
  }
  function renderEvents() {
    const container=$('eventList');container.innerHTML='';
    const events=window.TCSCloud?.getEvents?.() || GameMeta.activeEvents();
    if(!events.length){addEmpty(container,'目前沒有進行中的活動。活動開放後會顯示在這裡。');updateCurrency();return;}
    events.forEach(event=>{
      const card=createEl('article','event-card');
      const status=event.status || (Date.parse(event.starts_at || event.startAt)>Date.now()?'即將開始':'進行中');
      const start=event.starts_at || event.startAt, end=event.ends_at || event.endAt;
      const header=createEl('div','event-card-header');
      header.append(createEl('span','event-tag',status),createEl('small','event-dates',`${formatDate(start)} ～ ${formatDate(end)}`));
      if(event.banner_url){
        const banner=createEl('img','event-banner');banner.src=event.banner_url;banner.alt=event.title+' 活動橫幅';banner.loading='lazy';banner.draggable=false;card.appendChild(banner);
      }
      const title=createEl('h3','',event.title),desc=createEl('p','',event.description||'活動內容尚未填寫。');
      card.append(header,title,desc);
      const footer=createEl('div','event-card-footer');
      footer.append(createEl('b','event-reward',`獎勵：${Number(event.reward_amount || 0).toLocaleString('zh-TW')} 小奇點`));
      if (status === 'active' || status === '進行中') {
        const claim=createEl('button','soft-button',event.claimed?'已領取':'領取獎勵');
        claim.type='button'; claim.dataset.claimEvent=event.id; claim.disabled=!!event.claimed;
        footer.appendChild(claim);
      } else if (status === 'upcoming' || status === '即將開始') {
        footer.append(createEl('small','','活動開始後即可領取'));
      }
      card.appendChild(footer); container.appendChild(card);
    });
    updateCurrency();
  }
  function renderAllMeta() { updateCurrency();renderHomeSummary();renderGacha();renderEvents();renderSkins(); }
  async function refreshFeedbackAccount() {
    const status=$('feedbackAccountStatus'),button=$('feedbackLoginButton');
    if(!status||!button)return;
    try{
      const user=await TCSCloud.getSessionUser();
      if(user){
        status.textContent='已登入：'+(user.email||'Google 帳號');
        status.classList.add('is-signed-in');button.textContent='已登入，可送出回報';button.disabled=true;
      }else{
        status.textContent='尚未登入 Google 帳號';
        status.classList.remove('is-signed-in');button.textContent='使用 Google 登入';button.disabled=false;
      }
    }catch(error){status.textContent='無法確認登入狀態，請重新整理頁面。';button.disabled=false;}
  }
  function renderFeedbackFiles() {
    const box=$('feedbackFileList');if(!box)return;
    box.innerHTML='';
    if(!selectedFeedbackFiles.length){box.classList.remove('has-files');return;}
    box.classList.add('has-files');
    selectedFeedbackFiles.forEach((file,index)=>{
      const row=createEl('div','feedback-file-item');
      const details=createEl('span','feedback-file-details');
      const size=file.size>=1024*1024?(file.size/1024/1024).toFixed(1)+' MB':Math.max(1,Math.round(file.size/1024))+' KB';
      details.append(createEl('b','',file.name),createEl('small','',size));
      const remove=createEl('button','feedback-file-remove','移除');remove.type='button';remove.dataset.removeFeedbackFile=String(index);
      row.append(details,remove);box.appendChild(row);
    });
  }
  function addFeedbackFiles(fileList) {
    const merged=[...selectedFeedbackFiles];
    Array.from(fileList||[]).forEach(file=>{
      if(!merged.some(old=>old.name===file.name&&old.size===file.size&&old.lastModified===file.lastModified))merged.push(file);
    });
    if(merged.length>5)toast('一次最多附加 5 個檔案。');
    const limited=merged.slice(0,5);
    const oversized=limited.filter(file=>file.size>20*1024*1024);
    if(oversized.length)toast('每個附件大小上限為 20 MB：'+oversized.map(file=>file.name).join('、'));
    selectedFeedbackFiles=limited.filter(file=>file.size<=20*1024*1024);
    renderFeedbackFiles();
    $('feedbackAttachmentHint').textContent=selectedFeedbackFiles.length?'已選擇 '+selectedFeedbackFiles.length+' / 5 個附件。':'尚未選擇附件。';
  }
  function openPage(id) {
    if(engine&&(mode==='playing'||mode==='paused'||mode==='level'))return;
    setMode('menu');renderAllMeta();show(id);
    if(id==='feedbackOverlay')refreshFeedbackAccount();
  }
  function syncManagedCharacters() {
    const cards = GameMeta.getContent().cards;
    cards.forEach(card => {
      const character = CreatorData.characters[card.id];
      if (!character) return;
      character.name = card.name;
      character.stats = { ...character.stats, ...(card.stats || {}) };
      const builtInAnimations = character.animations || window.TCSArt?.characters?.[card.id]?.animations || {};
      const managedAnimations = Object.fromEntries(Object.entries(card.animations || {}).filter(([, value]) => String(value || '').trim()));
      character.animations = { ...builtInAnimations, ...managedAnimations };
      const equippedSkinId=GameMeta.getProfile().equippedSkins?.[card.id];
      const equippedSkin=(window.TCSCloud?.getSkins?.() || []).find(skin=>skin.id===equippedSkinId);
      if(equippedSkin?.image_url){
        // 單張外觀圖套用到所有動畫狀態，避免攻擊／技能時又跳回預設造型。
        Object.keys(character.animations || {}).forEach(state=>{character.animations[state]=equippedSkin.image_url;});
      }
      const homeSprite=document.querySelector(`.home-character-${card.id}`);
      if(homeSprite)homeSprite.src=equippedSkin?.image_url || window.TCSArt?.characters?.[card.id]?.animations?.idle || '';
      const button = document.querySelector(`[data-character="${card.id}"]`);
      if (button) {
        const title = button.querySelector('h3');
        if (title) title.textContent = card.name;
        const portrait = button.querySelector('.character-placeholder');
        if (portrait) {
          const idle = character.animations?.idle || '';
          if (idle) {
            let image = portrait.querySelector('img');
            if (!image) { portrait.textContent = ''; image = document.createElement('img'); image.alt = card.name; image.className = 'character-select-sprite'; portrait.appendChild(image); }
            if (image.src !== idle) image.src = idle;
          } else {
            portrait.querySelector('img')?.remove();
            portrait.textContent = card.name.slice(0,1);
          }
        }
      }
    });
  }
  async function init() {
    try { await TCSCloud.init(); await TCSCloud.refreshPublicContent(); } catch (error) { console.warn('[TCSCloud] 雲端內容載入失敗：',error); }
    try { await window.TCSArtReady; } catch (error) { console.warn('[TCSArt] 美術資源初始化失敗：',error); }
    syncManagedCharacters();
    engine=new GameEngine($('gameCanvas'),{onUpdate:updateHud,onLevelUp:openUpgrade,onFinish:finish});engine.render();renderAllMeta();show('homeOverlay');
    $('chooseCharacterButton').addEventListener('click',()=>show('selectOverlay'));
    $('helpButton').addEventListener('click',()=>show('helpOverlay'));
    $('closeHelpButton').addEventListener('click',()=>show('homeOverlay'));
    $('backToMenuButton').addEventListener('click',()=>show('homeOverlay'));
    $('startGameButton').addEventListener('click',()=>show('mapSelectOverlay'));
    $('backToCharacterButton').addEventListener('click',()=>show('selectOverlay'));
    $('startSelectedMapButton').addEventListener('click',startGame);
    $('pauseButton').addEventListener('click',pauseGame);$('resumeButton').addEventListener('click',pauseGame);
    $('restartButton').addEventListener('click',startGame);$('quitButton').addEventListener('click',menu);
    $('retryButton').addEventListener('click',startGame);$('resultMenuButton').addEventListener('click',menu);
    $('dashButton').addEventListener('click',()=>{if(mode==='playing'&&CombatSystem.useDash(engine.state))updateHud(engine.state);});
    $('ultimateButton').addEventListener('click',()=>{if(mode==='playing'&&CombatSystem.useUltimate(engine.state))updateHud(engine.state);});
    $('openGachaButton').addEventListener('click',()=>openPage('gachaOverlay'));
    $('openEventsButton').addEventListener('click',()=>openPage('eventsOverlay'));
    $('openCollectionButton').addEventListener('click',()=>openPage('gachaOverlay'));
    $('openSkinsButton').addEventListener('click',()=>openPage('skinsOverlay'));
    $('topSkinsButton').addEventListener('click',()=>openPage('skinsOverlay'));
    $('openFeedbackButton').addEventListener('click',()=>openPage('feedbackOverlay'));
    $('topFeedbackButton').addEventListener('click',()=>openPage('feedbackOverlay'));
    $('topHomeButton').addEventListener('click',menu);$('topEventsButton').addEventListener('click',()=>openPage('eventsOverlay'));$('topGachaButton').addEventListener('click',()=>openPage('gachaOverlay'));
    $('accountButton').addEventListener('click',async()=>{try{const user=await TCSCloud.getSessionUser();if(user){if(confirm('要登出目前的 Google 帳號嗎？'))await TCSCloud.signOut();}else await TCSCloud.signIn();}catch(error){toast(error.message||'Google 登入操作失敗。');}});
    $('gachaBackButton').addEventListener('click',menu);$('eventsBackButton').addEventListener('click',menu);
    $('skinsBackButton').addEventListener('click',menu);$('feedbackBackButton').addEventListener('click',menu);
    $('gachaPoolSelect').addEventListener('change',event=>{selectedPool=event.target.value;renderGacha();$('gachaResults').textContent='選擇卡池並進行招募，結果會顯示在這裡。';$('gachaResults').className='gacha-results empty-state';});
    $('drawOneButton').addEventListener('click',()=>performDraw(1));$('drawTenButton').addEventListener('click',()=>performDraw(10));
    $('skinList').addEventListener('click',event=>{
      const button=event.target.closest('[data-redeem-skin],[data-equip-skin]');if(!button)return;
      const skinId=button.dataset.redeemSkin||button.dataset.equipSkin;
      const skin=(TCSCloud.getSkins()||[]).find(item=>item.id===skinId);if(!skin)return;
      const result=button.dataset.redeemSkin?GameMeta.redeemSkin(skin):GameMeta.equipSkin(skin);
      toast(result.message);if(result.ok){syncManagedCharacters();renderSkins();renderCollection('collectionGrid');renderHomeSummary();}
    });
    $('feedbackForm').addEventListener('submit',async event=>{
      event.preventDefault();
      const files=[...selectedFeedbackFiles];
      if(files.length>5){toast('一次最多附加 5 個檔案。');return;}
      if(files.some(file=>file.size>20*1024*1024)){toast('每個附件大小上限為 20 MB。');return;}
      if(!$('feedbackSubject').value.trim()||!$('feedbackMessage').value.trim()){toast('請填寫回報主旨與詳細內容。');return;}
      $('sendFeedbackButton').disabled=true;$('sendFeedbackButton').textContent='正在送出……';
      try{
        const category=$('feedbackCategory')?.value||'其他';
        const subject='['+category+'] '+$('feedbackSubject').value.trim();
        const result=await TCSCloud.submitFeedback(subject,$('feedbackMessage').value,files);
        if(result.needsLogin){toast(result.message);await TCSCloud.signIn();return;}
        if(!result.ok){toast(result.message||'送出失敗。');return;}
        $('feedbackForm').reset();selectedFeedbackFiles=[];renderFeedbackFiles();$('feedbackMessageCount').textContent='0';$('feedbackAttachmentHint').textContent=result.message;
        toast(result.message);openPage('homeOverlay');
      }catch(error){toast(error.message||'意見送出失敗。');}
      finally{$('sendFeedbackButton').disabled=false;$('sendFeedbackButton').textContent='送出意見回報';}
    });
    $('feedbackLoginButton').addEventListener('click',async()=>{try{await TCSCloud.signIn();}catch(error){toast(error.message||'Google 登入失敗。');}});
    $('feedbackMessage').addEventListener('input',()=>{$('feedbackMessageCount').textContent=String($('feedbackMessage').value.length);});
    $('feedbackFiles').addEventListener('change',event=>{addFeedbackFiles(event.target.files);event.target.value='';});
    $('feedbackFileList').addEventListener('click',event=>{
      const button=event.target.closest('[data-remove-feedback-file]');if(!button)return;
      selectedFeedbackFiles.splice(Number(button.dataset.removeFeedbackFile),1);renderFeedbackFiles();
      $('feedbackAttachmentHint').textContent=selectedFeedbackFiles.length?'已選擇 '+selectedFeedbackFiles.length+' / 5 個附件。':'尚未選擇附件。';
    });
    const dropzone=$('feedbackDropzone');
    dropzone.addEventListener('dragover',event=>{event.preventDefault();dropzone.classList.add('dragging');});
    dropzone.addEventListener('dragleave',()=>dropzone.classList.remove('dragging'));
    dropzone.addEventListener('drop',event=>{event.preventDefault();dropzone.classList.remove('dragging');addFeedbackFiles(event.dataTransfer.files);});
    $('skinCharacterFilters').addEventListener('click',event=>{
      const button=event.target.closest('[data-skin-filter]');if(!button)return;
      selectedSkinCharacter=button.dataset.skinFilter;renderSkins();
    });
    refreshFeedbackAccount();
    $('eventList').addEventListener('click',async event=>{
      const button=event.target.closest('[data-claim-event]'); if(!button)return;
      button.disabled=true;
      try {
        const result=await TCSCloud.claimEvent(button.dataset.claimEvent);
        if(result.needsLogin){toast(result.message);await TCSCloud.signIn();return;}
        if(!result.ok){toast(result.message);button.disabled=false;return;}
        const credited=GameMeta.creditEventReward(button.dataset.claimEvent,result.reward);
        toast(credited.message); await TCSCloud.refreshPublicContent(); renderEvents();renderHomeSummary();updateCurrency();
      } catch(error){toast(error.message||'活動獎勵領取失敗。');button.disabled=false;}
    });
    document.querySelectorAll('[data-character]').forEach(button=>button.addEventListener('click',()=>{selectedCharacter=button.dataset.character;document.querySelectorAll('[data-character]').forEach(item=>item.classList.toggle('selected',item===button));}));
    document.querySelectorAll('[data-map]').forEach(button=>button.addEventListener('click',()=>{selectedMap=button.dataset.map;document.querySelectorAll('[data-map]').forEach(item=>item.classList.toggle('selected',item===button));}));
    window.addEventListener('keydown',event=>{
      if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(event.key)&&mode==='playing')event.preventDefault();
      if(mode==='playing'){
        engine.keys[event.key]=true;
        if(event.code==='Space'){event.preventDefault();CombatSystem.useUltimate(engine.state);}
        if(event.code==='ShiftLeft'||event.code==='ShiftRight')CombatSystem.useDash(engine.state);
        if(event.key==='Escape')pauseGame();
      }else if(mode==='paused'&&event.key==='Escape')pauseGame();
      else if(mode==='menu'&&event.key==='Enter'&&document.activeElement===document.body)show('selectOverlay');
    });
    window.addEventListener('keyup',event=>{if(engine)engine.keys[event.key]=false;});
    window.addEventListener('storage',event=>{
      if(event.key==='tcSurvivalContentV1'){syncManagedCharacters();renderAllMeta();}
      if(event.key==='tcSurvivalProfileV1'){updateCurrency();renderHomeSummary();renderGacha();renderEvents();renderSkins();}
    });
    window.addEventListener('focus',()=>{TCSCloud.refreshPublicContent().then(()=>{renderAllMeta();}).catch(error=>console.warn('[TCSCloud]',error));});
    try { TCSCloud.watchPublicContent(()=>{renderAllMeta();}); } catch (error) { console.warn('[TCSCloud] 即時同步未啟用：',error); }
    window.addEventListener('blur',()=>{if(mode==='playing')pauseGame();});
    window.addEventListener('contextmenu',event=>event.preventDefault());
  }
  document.addEventListener('DOMContentLoaded',init);
})();
