(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  let sb = null;
  let availableCharacters = [];
  let events = [];
  let pools = [];
  let eventNotes = new Map();
  let poolNotes = new Map();
  let skins = [];
  let feedback = [];
  let feedbackAttachments = new Map();
  let toastTimer = 0;

  const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  function toast(message) {
    const node = $('adminToast'); node.textContent = message; node.classList.remove('hidden');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => node.classList.add('hidden'), 3200);
  }
  function statusOf(item) {
    const now = Date.now(), start = Date.parse(item.starts_at), end = Date.parse(item.ends_at);
    if (Number.isFinite(end) && end < now) return '已結束';
    if (Number.isFinite(start) && start > now) return '即將開始';
    return '進行中';
  }
  function displayDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '未設定' : date.toLocaleString('zh-TW', { year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' });
  }
  function toDateTimeLocal(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
  }
  function fromDateTimeLocal(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  function setStatus(message, isError = false) {
    $('adminStatus').textContent = message;
    $('adminStatus').style.color = isError ? '#a94848' : '';
  }
  function assertPeriod(starts, ends) {
    const start = fromDateTimeLocal(starts), end = fromDateTimeLocal(ends);
    if (!start || !end || Date.parse(end) <= Date.parse(start)) {
      throw new Error('請設定有效期限，結束時間必須晚於開始時間。');
    }
    return { starts_at:start, ends_at:end };
  }
  function renderCharacterPicker(selectedKeys = []) {
    const picker = $('poolCharacterPicker'); picker.innerHTML = '';
    if (!availableCharacters.length) {
      picker.appendChild(make('span', 'muted', '目前還沒有可加入卡池的角色。'));
      return;
    }
    availableCharacters.forEach(character => {
      const label = make('label', 'picker-option');
      const input = document.createElement('input');
      input.type = 'checkbox'; input.name = 'poolCharacter'; input.value = character.character_key;
      input.checked = selectedKeys.includes(character.character_key);
      label.append(input, make('span', '', character.display_name)); picker.appendChild(label);
    });
  }
  function renderEvents() {
    const box = $('eventAdminList'); box.innerHTML = '';
    if (!events.length) { box.appendChild(make('div','empty-state','尚未建立活動。')); return; }
    events.forEach(item => {
      const row = make('div','admin-item-row');
      const info = make('div','admin-item-main');
      info.append(make('b','',item.title), make('small','',`${statusOf(item)}｜獎勵：${Number(item.reward_amount || 0).toLocaleString('zh-TW')} 小奇點｜${displayDate(item.starts_at)} ～ ${displayDate(item.ends_at)}`));
      if (item.description) info.append(make('small','',item.description));
      const note = eventNotes.get(item.id);
      if (note) info.append(make('small','',`管理員備註：${note}`));
      const actions = make('div','admin-item-actions');
      const edit = make('button','soft-button','編輯'); edit.type='button'; edit.dataset.editEvent=item.id;
      const remove = make('button','danger-button','刪除'); remove.type='button'; remove.dataset.deleteEvent=item.id;
      actions.append(edit,remove); row.append(info,actions); box.appendChild(row);
    });
  }
  function renderPools() {
    const box = $('poolAdminList'); box.innerHTML = '';
    if (!pools.length) { box.appendChild(make('div','empty-state','尚未建立卡池。')); return; }
    pools.forEach(item => {
      const row = make('div','admin-item-row');
      const info = make('div','admin-item-main');
      const characterNames = item.characterNames || [];
      info.append(make('b','',item.title), make('small','',`${statusOf(item)}｜角色 ${characterNames.length} 位：${characterNames.join('、') || '尚未設定'}｜獎勵：${item.reward || '未設定'}`), make('small','',`${displayDate(item.starts_at)} ～ ${displayDate(item.ends_at)}`));
      if (item.description) info.append(make('small','',item.description));
      const note = poolNotes.get(item.id);
      if (note) info.append(make('small','',`管理員備註：${note}`));
      const actions = make('div','admin-item-actions');
      const edit = make('button','soft-button','編輯'); edit.type='button'; edit.dataset.editPool=item.id;
      const remove = make('button','danger-button','刪除'); remove.type='button'; remove.dataset.deletePool=item.id;
      actions.append(edit,remove); row.append(info,actions); box.append(row);
    });
  }
  async function loadAll() {
    const previouslySelectedKeys = [...document.querySelectorAll('input[name="poolCharacter"]:checked')].map(input => input.value);
    setStatus('正在同步雲端活動、卡池與私人備註……');
    const [eventResult, poolResult, eventNoteResult, poolNoteResult, relationResult, characterResult, skinResult, feedbackResult, attachmentResult] = await Promise.all([
      sb.from('tcs_events').select('*').order('starts_at', { ascending:false }),
      sb.from('tcs_gacha_pools').select('*').order('starts_at', { ascending:false }),
      sb.from('tcs_event_private_notes').select('event_id,note'),
      sb.from('tcs_gacha_pool_private_notes').select('pool_id,note'),
      sb.from('tcs_gacha_pool_characters').select('pool_id,character_key'),
      sb.from('tcs_gacha_characters').select('character_key,display_name,enabled').eq('enabled',true).order('display_name'),
      sb.from('tcs_skins').select('*').order('sort_order').order('name'),
      sb.from('tcs_feedback').select('*').order('created_at',{ascending:false}).limit(100),
      sb.from('tcs_feedback_attachments').select('*').order('created_at',{ascending:true})
    ]);
    const error = eventResult.error || poolResult.error || eventNoteResult.error || poolNoteResult.error || relationResult.error || characterResult.error || skinResult.error || feedbackResult.error || attachmentResult.error;
    if (error) throw error;
    events = eventResult.data || []; pools = poolResult.data || [];
    eventNotes = new Map((eventNoteResult.data || []).map(row => [row.event_id,row.note]));
    poolNotes = new Map((poolNoteResult.data || []).map(row => [row.pool_id,row.note]));
    const links = relationResult.data || [], catalogue = characterResult.data || [];
    availableCharacters = catalogue;
    renderSkinCharacterOptions();
    skins = skinResult.data || [];
    feedback = feedbackResult.data || [];
    feedbackAttachments = new Map();
    (attachmentResult.data || []).forEach(row => {
      if (!feedbackAttachments.has(row.feedback_id)) feedbackAttachments.set(row.feedback_id, []);
      feedbackAttachments.get(row.feedback_id).push(row);
    });
    pools = pools.map(pool => ({ ...pool, characterKeys: links.filter(link => link.pool_id === pool.id).map(link => link.character_key), characterNames: links.filter(link => link.pool_id === pool.id).map(link => catalogue.find(character => character.character_key === link.character_key)?.display_name).filter(Boolean) }));
    renderCharacterPicker(previouslySelectedKeys);
    renderEvents(); renderPools(); renderSkins(); renderFeedback();
    setStatus(`雲端同步完成｜活動 ${events.length} 筆｜卡池 ${pools.length} 筆｜角色 ${availableCharacters.length} 位｜外觀 ${skins.length} 款｜意見 ${feedback.length} 則`);
  }
  function resetEventForm() {
    $('eventForm').reset(); $('eventId').value=''; $('eventBannerUrl').value=''; $('eventFormHeading').textContent='活動管理'; $('saveEventButton').textContent='新增活動'; $('cancelEventEdit').classList.add('hidden');
  }
  function resetPoolForm() {
    $('poolForm').reset(); $('poolId').value=''; $('poolBannerUrl').value=''; $('poolFormHeading').textContent='卡池管理'; $('savePoolButton').textContent='新增卡池'; $('cancelPoolEdit').classList.add('hidden'); renderCharacterPicker([]);
  }
  function editEvent(id) {
    const item = events.find(row => row.id === id); if (!item) return;
    $('eventId').value=item.id; $('eventTitle').value=item.title; $('eventDescription').value=item.description || '';
    $('eventReward').value=String(item.reward_amount ?? (Number(String(item.reward || '').match(/\d+/)?.[0]) || 0)); $('eventStarts').value=toDateTimeLocal(item.starts_at); $('eventEnds').value=toDateTimeLocal(item.ends_at);
    $('eventNote').value=eventNotes.get(item.id) || ''; $('eventBannerUrl').value=item.banner_url || ''; $('eventFormHeading').textContent='編輯活動：'+item.title;
    $('saveEventButton').textContent='儲存活動修改'; $('cancelEventEdit').classList.remove('hidden'); $('eventForm').scrollIntoView({behavior:'smooth',block:'start'});
  }
  function editPool(id) {
    const item = pools.find(row => row.id === id); if (!item) return;
    $('poolId').value=item.id; $('poolTitle').value=item.title; $('poolDescription').value=item.description || '';
    $('poolReward').value=item.reward || ''; $('poolStarts').value=toDateTimeLocal(item.starts_at); $('poolEnds').value=toDateTimeLocal(item.ends_at);
    $('poolNote').value=poolNotes.get(item.id) || ''; $('poolBannerUrl').value=item.banner_url || ''; $('poolFormHeading').textContent='編輯卡池：'+item.title;
    $('savePoolButton').textContent='儲存卡池修改'; $('cancelPoolEdit').classList.remove('hidden'); renderCharacterPicker(item.characterKeys || []);
    $('poolForm').scrollIntoView({behavior:'smooth',block:'start'});
  }
  async function saveEvent(event) {
    event.preventDefault();
    try {
      const id = $('eventId').value;
      const period = assertPeriod($('eventStarts').value,$('eventEnds').value);
      const rewardAmount = Number($('eventReward').value);
      if (!Number.isInteger(rewardAmount) || rewardAmount < 0 || rewardAmount > 1000000) throw new Error('活動獎勵請輸入 0 至 1,000,000 的整數小奇點。');
      let bannerUrl = $('eventBannerUrl').value.trim();
      const bannerFile = $('eventBannerFile').files?.[0];
      if (bannerFile) {
        setStatus('正在上傳活動橫幅（支援 GIF）……');
        const upload = await TCSCloud.uploadBanner(bannerFile);
        bannerUrl = upload.publicUrl;
      }
      const payload = { title:$('eventTitle').value.trim(), description:$('eventDescription').value.trim(), reward:`小奇點 ${rewardAmount}`, reward_amount:rewardAmount, banner_url:bannerUrl || null, ...period };
      if (!payload.title) throw new Error('請輸入活動主題。');
      const result = id
        ? await sb.from('tcs_events').update(payload).eq('id',id).select('id').single()
        : await sb.from('tcs_events').insert(payload).select('id').single();
      if (result.error) throw result.error;
      const notePayload = { event_id:result.data.id, note:$('eventNote').value.trim() };
      const noteResult = await sb.from('tcs_event_private_notes').upsert(notePayload,{onConflict:'event_id'});
      if (noteResult.error) throw noteResult.error;
      toast(id ? '活動已更新。' : '活動已發布。'); resetEventForm(); await loadAll();
    } catch (error) { toast(error.message || '活動儲存失敗。'); }
  }
  async function savePool(event) {
    event.preventDefault();
    try {
      const id = $('poolId').value;
      const period = assertPeriod($('poolStarts').value,$('poolEnds').value);
      const selectedKeys = [...document.querySelectorAll('input[name="poolCharacter"]:checked')].map(input => input.value);
      if (!selectedKeys.length) throw new Error('卡池至少要選擇一位可抽角色。');
      let bannerUrl = $('poolBannerUrl').value.trim();
      const bannerFile = $('poolBannerFile').files?.[0];
      if (bannerFile) {
        setStatus('正在上傳抽卡橫幅（支援 GIF）……');
        const upload = await TCSCloud.uploadBanner(bannerFile);
        bannerUrl = upload.publicUrl;
      }
      const payload = { title:$('poolTitle').value.trim(), description:$('poolDescription').value.trim(), reward:$('poolReward').value.trim(), banner_url:bannerUrl || null, ...period };
      if (!payload.title) throw new Error('請輸入卡池主題。');
      const result = id
        ? await sb.from('tcs_gacha_pools').update(payload).eq('id',id).select('id').single()
        : await sb.from('tcs_gacha_pools').insert(payload).select('id').single();
      if (result.error) throw result.error;
      const poolId = result.data.id;
      if (id) {
        const removed = await sb.from('tcs_gacha_pool_characters').delete().eq('pool_id',poolId);
        if (removed.error) throw removed.error;
      }
      const links = await sb.from('tcs_gacha_pool_characters').insert(selectedKeys.map(character_key => ({pool_id:poolId,character_key})));
      if (links.error) throw links.error;
      const note = await sb.from('tcs_gacha_pool_private_notes').upsert({pool_id:poolId,note:$('poolNote').value.trim()},{onConflict:'pool_id'});
      if (note.error) throw note.error;
      toast(id ? '卡池已更新。' : '卡池已發布。'); resetPoolForm(); await loadAll();
    } catch (error) { toast(error.message || '卡池儲存失敗。'); }
  }
  function renderSkinCharacterOptions(selected = $('skinCharacter')?.value) {
    const select=$('skinCharacter');
    if(!select)return;
    select.innerHTML='';
    availableCharacters.forEach(character=>{
      const option=document.createElement('option');
      option.value=character.character_key;
      option.textContent=character.display_name;
      select.appendChild(option);
    });
    if(selected && availableCharacters.some(character=>character.character_key===selected)) select.value=selected;
    else if(availableCharacters.length) select.value=availableCharacters[0].character_key;
  }

  function renderSkins() {
    const box = $('skinAdminList'); box.innerHTML = '';
    if (!skins.length) { box.appendChild(make('div','empty-state','目前尚未建立外觀。')); return; }
    skins.forEach(item => {
      const row = make('div','admin-item-row');
      const main = make('div','admin-item-main');
      const title = make('b','',item.name);
      const character = availableCharacters.find(c => c.character_key === item.character_key)?.display_name || item.character_key;
      const small = make('small','',`${character}｜兌換需要 ${item.duplicate_cost} 個外觀碎片｜${item.enabled ? '上架中' : '已下架'}`);
      const detail = make('small','',item.description || '未填寫說明');
      if (item.image_url) {
        const preview = document.createElement('img');
        preview.src = item.image_url; preview.alt = item.name;
        preview.style.cssText = 'width:88px;height:72px;object-fit:contain;image-rendering:pixelated;border:1px solid #e6e6e4;border-radius:8px;background:#fff';
        main.append(preview);
      }
      main.append(title,small,detail);
      const actions = make('div','admin-item-actions');
      const edit = make('button','soft-button','編輯'); edit.type='button'; edit.dataset.editSkin=item.id;
      const remove = make('button','danger-button','刪除'); remove.type='button'; remove.dataset.deleteSkin=item.id;
      actions.append(edit,remove); row.append(main,actions); box.appendChild(row);
    });
  }

  function renderFeedback() {
    const box = $('feedbackAdminList'); box.innerHTML = '';
    if (!feedback.length) { box.appendChild(make('div','empty-state','目前沒有玩家意見。')); return; }
    feedback.forEach(item => {
      const row = make('div','admin-item-row');
      row.style.alignItems = 'flex-start';
      const main = make('div','admin-item-main');
      const header = make('b','',item.subject || '玩家意見');
      const meta = make('small','',`${item.user_email || '未提供 Email'}｜${displayDate(item.created_at)}｜${({new:'未處理',processing:'處理中',closed:'已完成'})[item.status] || item.status}`);
      const message = make('small','',item.message);
      message.style.cssText='white-space:pre-wrap;line-height:1.7;color:#556176';
      main.append(header,meta,message);
      const files = feedbackAttachments.get(item.id) || [];
      files.forEach(file => {
        const download = make('button','soft-button',`下載：${file.original_name}`);
        download.type='button'; download.dataset.feedbackDownload=file.storage_path;
        download.dataset.filename=file.original_name;
        main.appendChild(download);
      });
      const actions = make('div','admin-item-actions');
      const processing = make('button','soft-button','處理中'); processing.type='button'; processing.dataset.feedbackStatus=item.id; processing.dataset.status='processing';
      const close = make('button','soft-button','已處理'); close.type='button'; close.dataset.feedbackStatus=item.id; close.dataset.status='closed';
      actions.append(processing,close); row.append(main,actions); box.appendChild(row);
    });
  }

  function resetSkinForm() {
    $('skinForm').reset(); $('skinId').value=''; $('skinImageUrl').value='';
    $('skinName').value=''; $('skinCost').value='5'; $('skinOrder').value='0'; $('skinEnabled').checked=true;
    $('skinImageFile').required=true; $('saveSkinButton').textContent='新增外觀';
    $('cancelSkinEdit').classList.add('hidden');
  }

  function editSkin(id) {
    const item = skins.find(row => row.id === id); if (!item) return;
    $('skinId').value=item.id; renderSkinCharacterOptions(item.character_key); $('skinCharacter').value=item.character_key;
    $('skinName').value=item.name; $('skinDescription').value=item.description || '';
    $('skinCost').value=String(item.duplicate_cost || 5); $('skinOrder').value=String(item.sort_order || 0);
    $('skinImageUrl').value=item.image_url || ''; $('skinEnabled').checked=!!item.enabled;
    $('skinImageFile').value=''; $('skinImageFile').required=false;
    $('saveSkinButton').textContent='儲存外觀修改'; $('cancelSkinEdit').classList.remove('hidden');
    $('skinForm').scrollIntoView({behavior:'smooth',block:'start'});
  }

  async function saveSkin(event) {
    event.preventDefault();
    try {
      const id = $('skinId').value;
      const name = $('skinName').value.trim();
      const characterKey = $('skinCharacter').value;
      const cost = Number($('skinCost').value);
      if (!name) throw new Error('請輸入外觀名稱。');
      if (!Number.isInteger(cost) || cost < 1 || cost > 5000) throw new Error('碎片需求必須是 1 至 5,000 的整數。');
      let imageUrl = $('skinImageUrl').value.trim();
      const file = $('skinImageFile').files?.[0];
      if (file) {
        setStatus('正在上傳外觀圖片……');
        const upload = await TCSCloud.uploadBanner(file);
        imageUrl = upload.publicUrl;
      }
      if (!imageUrl) throw new Error('請先上傳外觀圖片或 GIF。');
      const payload = {
        character_key:characterKey, name, description:$('skinDescription').value.trim(),
        duplicate_cost:cost, image_url:imageUrl, enabled:$('skinEnabled').checked,
        sort_order:Math.max(0,Math.floor(Number($('skinOrder').value)||0))
      };
      const result = id
        ? await sb.from('tcs_skins').update(payload).eq('id',id).select('id').single()
        : await sb.from('tcs_skins').insert(payload).select('id').single();
      if (result.error) throw result.error;
      toast(id ? '角色外觀已更新。' : '角色外觀已上架。');
      resetSkinForm(); await loadAll();
    } catch (error) { toast(error.message || '外觀儲存失敗。'); }
  }

  async function downloadFeedbackAttachment(path, filename) {
    const url = await TCSCloud.getFeedbackDownloadUrl(path);
    const link = document.createElement('a');
    link.href=url; link.target='_blank'; link.rel='noopener'; link.download=filename || '';
    document.body.appendChild(link); link.click(); link.remove();
  }

  async function handleListAction(event) {
    const button = event.target.closest('button'); if (!button) return;
    try {
      if (button.dataset.editEvent) return editEvent(button.dataset.editEvent);
      if (button.dataset.editPool) return editPool(button.dataset.editPool);
      if (button.dataset.editSkin) return editSkin(button.dataset.editSkin);
      if (button.dataset.feedbackDownload) return await downloadFeedbackAttachment(button.dataset.feedbackDownload,button.dataset.filename);
      if (button.dataset.feedbackStatus) {
        const result = await sb.from('tcs_feedback').update({status:button.dataset.status,updated_at:new Date().toISOString()}).eq('id',button.dataset.feedbackStatus);
        if (result.error) throw result.error;
        toast('意見狀態已更新。'); await loadAll(); return;
      }
      if (button.dataset.deleteEvent) {
        const item = events.find(row => row.id === button.dataset.deleteEvent);
        if (!item || !confirm(`確定刪除活動「${item.title}」？`)) return;
        const result = await sb.from('tcs_events').delete().eq('id',item.id); if (result.error) throw result.error;
        toast('活動已刪除。'); await loadAll();
      }
      if (button.dataset.deleteSkin) {
        const item = skins.find(row => row.id === button.dataset.deleteSkin);
        if (!item || !confirm(`確定刪除外觀「${item.name}」？已兌換的玩家仍保有本機記錄，但外觀圖將無法再載入。`)) return;
        const result = await sb.from('tcs_skins').delete().eq('id',item.id); if (result.error) throw result.error;
        toast('外觀已刪除。'); await loadAll();
      }
      if (button.dataset.deletePool) {
        const item = pools.find(row => row.id === button.dataset.deletePool);
        if (!item || !confirm(`確定刪除卡池「${item.title}」？`)) return;
        const result = await sb.from('tcs_gacha_pools').delete().eq('id',item.id); if (result.error) throw result.error;
        toast('卡池已刪除。'); await loadAll();
      }
    } catch (error) { toast(error.message || '操作失敗。'); }
  }
  async function init() {
    try {
      await TCSCloud.init();
      sb = TCSCloud.getClient();
      const user = await TCSCloud.requireAdmin();
      $('adminGate').classList.add('hidden'); $('adminWorkspace').classList.remove('hidden'); $('adminSignOutButton').classList.remove('hidden');
      $('adminIdentity').textContent=user.email || '管理員';
      await TCSCloud.syncCharacterCatalogue();
      await loadAll();
      $('eventForm').addEventListener('submit',saveEvent);
      $('poolForm').addEventListener('submit',savePool);
      $('skinForm').addEventListener('submit',saveSkin);
      $('cancelEventEdit').addEventListener('click',resetEventForm);
      $('cancelPoolEdit').addEventListener('click',resetPoolForm);
      $('cancelSkinEdit').addEventListener('click',resetSkinForm);
      $('eventAdminList').addEventListener('click',handleListAction);
      $('poolAdminList').addEventListener('click',handleListAction);
      $('skinAdminList').addEventListener('click',handleListAction);
      $('feedbackAdminList').addEventListener('click',handleListAction);
      $('adminSignOutButton').addEventListener('click',async()=>{try{await TCSCloud.signOut();location.href='index.html';}catch(error){toast(error.message);}});
      TCSCloud.watchPublicContent(() => loadAll().catch(error => setStatus(error.message,true)));
      sb.channel('tcs-admin-feedback').on('postgres_changes',{event:'*',schema:'public',table:'tcs_feedback'},() => loadAll().catch(error => setStatus(error.message,true))).subscribe();
    } catch (error) {
      $('adminGate').classList.remove('hidden');
      $('adminGateMessage').textContent=error.message || '請先登入管理員 Google 帳號。';
      $('adminGoogleLogin').addEventListener('click',async()=>{try{await TCSCloud.signIn();}catch(loginError){toast(loginError.message || 'Google 登入失敗。');}});
      $('adminSignOutButton').classList.add('hidden');
    }
  }
  document.addEventListener('DOMContentLoaded',init);
})();
