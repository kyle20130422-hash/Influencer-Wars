/* 本機遊戲資料層：小奇點、角色卡、卡池與活動。角色不使用稀有度。 */
window.GameMeta = (() => {
  'use strict';
  const PROFILE_KEY = 'tcSurvivalProfileV1';
  const CONTENT_KEY = 'tcSurvivalContentV1';
  const clone = value => JSON.parse(JSON.stringify(value));
  const uid = prefix => prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  const DEFAULT_STATS = { cooldowns: [1, 5, 15], attack: 100, hp: 100, speed: 205, recovery: 0 };
  const defaultAnimations = () => ({ idle: '', attack: '', skill1: '', skill2: '', skill3: '' });
  const safeRead = (key, fallback) => {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : clone(fallback); }
    catch (_) { return clone(fallback); }
  };
  const safeWrite = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (_) { return false; }
  };
  const defaultProfile = () => ({ currency: 0, totalClears: 0, inventory: { zun:1, fire:1, mai:1 }, duplicateTokens: {}, ownedSkins: {}, equippedSkins: {}, eventProgress: {}, claimedEvents: [], drawHistory: [] });
  const builtInCharacters = () => [
    { id:'zun', name:'尊', stats:{ cooldowns:[0.62,7.5,19], attack:125, hp:100, speed:205, recovery:0 } },
    { id:'fire', name:'放火', stats:{ cooldowns:[0.95,1.75,24], attack:100, hp:100, speed:205, recovery:0 } },
    { id:'mai', name:'歐麥麥麥', stats:{ cooldowns:[1.1,23,8.5], attack:100, hp:100, speed:205, recovery:0.2 } }
  ].map(item => normalizeCard({ ...item, animations:defaultAnimations() }));
  const defaultContent = () => ({ schemaVersion:3, clearReward:100, cards:builtInCharacters(), pools:[], events:[] });
  let profile = safeRead(PROFILE_KEY, defaultProfile());
  let content = safeRead(CONTENT_KEY, defaultContent());

  function sanitizeStats(input = {}) {
    const source = input || {};
    const cooldowns = Array.isArray(source.cooldowns) ? source.cooldowns : DEFAULT_STATS.cooldowns;
    const clamp = (v, min, max, fallback) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
    };
    return {
      cooldowns: [0, 1, 2].map(i => clamp(cooldowns[i], 0.1, 120, DEFAULT_STATS.cooldowns[i])),
      attack: clamp(source.attack, 1, 1000, DEFAULT_STATS.attack),
      hp: clamp(source.hp, 1, 10000, DEFAULT_STATS.hp),
      speed: clamp(source.speed, 10, 1000, DEFAULT_STATS.speed),
      recovery: clamp(source.recovery, 0, 100, DEFAULT_STATS.recovery)
    };
  }
  function normalizeCard(card) {
    const oldAnimations = card.animations || {};
    // v0.5 舊版卡片的 imageData 改作待命動畫，並丟棄 rarity 欄位。
    return {
      id: String(card.id || uid('character')),
      name: String(card.name || '未命名角色'),
      animations: {
        idle: String(oldAnimations.idle || card.imageData || ''),
        attack: String(oldAnimations.attack || ''),
        skill1: String(oldAnimations.skill1 || ''),
        skill2: String(oldAnimations.skill2 || ''),
        skill3: String(oldAnimations.skill3 || '')
      },
      stats: sanitizeStats(card.stats || DEFAULT_STATS),
      createdAt: card.createdAt || new Date().toISOString()
    };
  }
  function normalize() {
    profile = { ...defaultProfile(), ...(profile || {}) };
    profile.currency = Math.max(0, Number(profile.currency) || 0);
    profile.totalClears = Math.max(0, Number(profile.totalClears) || 0);
    profile.inventory = profile.inventory && typeof profile.inventory === 'object' ? profile.inventory : {};
    ['zun','fire','mai'].forEach(id => { if (!Object.prototype.hasOwnProperty.call(profile.inventory,id)) profile.inventory[id] = 1; });
    profile.duplicateTokens = profile.duplicateTokens && typeof profile.duplicateTokens === 'object' ? profile.duplicateTokens : {};
    profile.ownedSkins = profile.ownedSkins && typeof profile.ownedSkins === 'object' ? profile.ownedSkins : {};
    profile.equippedSkins = profile.equippedSkins && typeof profile.equippedSkins === 'object' ? profile.equippedSkins : {};
    profile.eventProgress = profile.eventProgress && typeof profile.eventProgress === 'object' ? profile.eventProgress : {};
    profile.claimedEvents = Array.isArray(profile.claimedEvents) ? profile.claimedEvents : [];
    profile.drawHistory = Array.isArray(profile.drawHistory) ? profile.drawHistory : [];
    const previousSchemaVersion = Number(content?.schemaVersion || 0);
    const needsCharacterSeed = previousSchemaVersion < 2;
    content = { ...defaultContent(), ...(content || {}) };
    content.cards = Array.isArray(content.cards) ? content.cards.map(normalizeCard) : [];
    if (needsCharacterSeed) {
      const existing = new Set(content.cards.map(card => card.id));
      builtInCharacters().forEach(character => { if (!existing.has(character.id)) content.cards.push(character); });
    }
    // v3：尊的基礎攻擊提升至 125，並升級初始斬擊與黑延龍大招冷卻資料。
    // 只遷移一次，日後管理員仍可在角色後台自行調整數值。
    if (previousSchemaVersion < 3) {
      const zunCard = content.cards.find(card => card.id === 'zun');
      if (zunCard) {
        const oldCooldowns = Array.isArray(zunCard.stats?.cooldowns) ? zunCard.stats.cooldowns : [];
        const usedBuiltInCooldowns = oldCooldowns.length === 3 && oldCooldowns[0] === 0.82 && oldCooldowns[1] === 7.5 && oldCooldowns[2] === 22;
        zunCard.stats = sanitizeStats({
          ...zunCard.stats,
          attack: Math.max(125, Number(zunCard.stats?.attack) || 100),
          cooldowns: usedBuiltInCooldowns ? [0.62, 7.5, 19] : oldCooldowns
        });
      }
    }
    content.schemaVersion = 3;
    content.pools = Array.isArray(content.pools) ? content.pools : [];
    content.events = Array.isArray(content.events) ? content.events : [];
    content.clearReward = Math.max(0, Math.floor(Number(content.clearReward) || 0));
    delete content.rates;
    persist();
  }
  function persist() {
    const a = safeWrite(PROFILE_KEY, profile);
    const b = safeWrite(CONTENT_KEY, content);
    return a && b;
  }
  function getProfile() { return clone(profile); }
  function getContent() { return clone(content); }
  function inDateRange(item, now = Date.now()) {
    if (!item.enabled) return false;
    const start = item.startAt ? Date.parse(item.startAt) : NaN;
    const end = item.endAt ? Date.parse(item.endAt) : NaN;
    if (Number.isFinite(start) && now < start) return false;
    if (Number.isFinite(end) && now > end) return false;
    return true;
  }
  function setRemotePools(pools) {
    const cards = new Set(content.cards.map(card => card.id));
    content.pools = (Array.isArray(pools) ? pools : []).map(pool => ({
      id: String(pool.id), title: String(pool.title || '未命名卡池'),
      description: String(pool.description || ''), reward: String(pool.reward || ''),
      cardIds: [...new Set((pool.cardIds || []).map(String))].filter(id => cards.has(id)),
      startAt: pool.starts_at || pool.startAt || '', endAt: pool.ends_at || pool.endAt || '',
      enabled: pool.enabled !== false, createdAt: pool.created_at || new Date().toISOString()
    }));
  }
  function activePools() { return content.pools.filter(p => inDateRange(p) && p.cardIds.some(id => content.cards.some(c => c.id === id))); }
  function activeEvents() { return content.events.filter(e => inDateRange(e)); }
  function saveClearReward(value) {
    const n = Math.floor(Number(value));
    if (!Number.isFinite(n) || n < 0 || n > 1000000) return { ok: false, message: '通關獎勵需為 0 至 1,000,000 的整數。' };
    content.clearReward = n; persist(); return { ok: true, message: '通關獎勵設定已儲存。' };
  }
  function recordClear() {
    const reward = content.clearReward;
    profile.currency += reward;
    profile.totalClears += 1;
    activeEvents().forEach(event => {
      if (Number(event.goalClears) > 0 && !profile.claimedEvents.includes(event.id)) {
        profile.eventProgress[event.id] = (profile.eventProgress[event.id] || 0) + 1;
      }
    });
    persist();
    return { reward, balance: profile.currency, totalClears: profile.totalClears };
  }
  function creditEventReward(eventId, amount) {
    const id = String(eventId);
    if (profile.claimedEvents.includes(id)) return { ok:false, message:'這個活動獎勵已領取。' };
    const reward = Math.max(0, Math.min(1000000, Math.floor(Number(amount) || 0)));
    profile.currency += reward; profile.claimedEvents.push(id); persist();
    return { ok:true, reward, balance:profile.currency, message:`已領取 ${reward} 小奇點！` };
  }
  function claimEvent(eventId) {
    const event = activeEvents().find(e => e.id === eventId);
    if (!event || Number(event.goalClears) <= 0) return { ok: false, message: '此活動沒有可領取的通關獎勵。' };
    if (profile.claimedEvents.includes(eventId)) return { ok: false, message: '這個活動獎勵已領取。' };
    const progress = Number(profile.eventProgress[eventId] || 0);
    if (progress < Number(event.goalClears)) return { ok: false, message: '尚未達成活動條件。' };
    const reward = Math.max(0, Math.floor(Number(event.reward) || 0));
    profile.currency += reward;
    profile.claimedEvents.push(eventId);
    persist();
    return { ok: true, reward, balance: profile.currency, message: `已領取 ${reward} 小奇點！` };
  }
  function addCard(input) {
    const name = String(input.name || '').trim();
    if (!name) return { ok: false, message: '請輸入角色名稱。' };
    if (content.cards.some(c => c.name.toLowerCase() === name.toLowerCase())) return { ok: false, message: '角色名稱已存在。' };
    const card = normalizeCard({ id: uid('character'), name, animations: input.animations || defaultAnimations(), stats: input.stats || DEFAULT_STATS, createdAt: new Date().toISOString() });
    content.cards.push(card);
    if (!persist()) { content.cards.pop(); return { ok: false, message: '儲存失敗，可能是動畫資料超過瀏覽器本機儲存容量。請縮小動畫檔案。' }; }
    return { ok: true, card: clone(card), message: `已建立角色：${name}` };
  }
  function updateCard(cardId, input) {
    const card = content.cards.find(c => c.id === cardId);
    if (!card) return { ok: false, message: '找不到這名角色。' };
    const name = String(input.name || '').trim();
    if (!name) return { ok: false, message: '請輸入角色名稱。' };
    if (content.cards.some(c => c.id !== cardId && c.name.toLowerCase() === name.toLowerCase())) return { ok: false, message: '角色名稱已被其他角色使用。' };
    const old = clone(card);
    card.name = name;
    card.animations = { ...defaultAnimations(), ...(input.animations || card.animations) };
    card.stats = sanitizeStats(input.stats || card.stats);
    if (!persist()) { Object.assign(card, old); return { ok: false, message: '儲存失敗，可能是動畫資料超過瀏覽器本機儲存容量。' }; }
    return { ok: true, card: clone(card), message: `已更新角色：${name}` };
  }
  function deleteCard(cardId) {
    const card = content.cards.find(c => c.id === cardId);
    if (!card) return { ok: false, message: '找不到這名角色。' };
    content.cards = content.cards.filter(c => c.id !== cardId);
    content.pools.forEach(pool => { pool.cardIds = pool.cardIds.filter(id => id !== cardId); });
    persist(); return { ok: true, message: `已刪除角色：${card.name}` };
  }
  function addPool(input) {
    const title = String(input.title || '').trim();
    const cardIds = [...new Set(input.cardIds || [])].filter(id => content.cards.some(c => c.id === id));
    if (!title) return { ok: false, message: '請輸入卡池名稱。' };
    if (!cardIds.length) return { ok: false, message: '至少選擇一名角色才能建立卡池。' };
    const pool = { id: uid('pool'), title, description: String(input.description || '').trim(), cardIds, startAt: input.startAt || '', endAt: input.endAt || '', enabled: !!input.enabled, createdAt: new Date().toISOString() };
    content.pools.push(pool); persist(); return { ok: true, pool: clone(pool), message: `已建立卡池：${title}` };
  }
  function updatePool(poolId, patch) {
    const pool = content.pools.find(p => p.id === poolId); if (!pool) return { ok: false, message: '找不到卡池。' };
    if (typeof patch.enabled === 'boolean') pool.enabled = patch.enabled;
    if (patch.title !== undefined) pool.title = String(patch.title).trim() || pool.title;
    persist(); return { ok: true };
  }
  function deletePool(poolId) { content.pools = content.pools.filter(p => p.id !== poolId); persist(); return { ok: true }; }
  function addEvent(input) {
    const title = String(input.title || '').trim();
    if (!title) return { ok: false, message: '請輸入活動名稱。' };
    const goal = Math.max(0, Math.floor(Number(input.goalClears) || 0));
    const reward = Math.max(0, Math.floor(Number(input.reward) || 0));
    const event = { id: uid('event'), title, description: String(input.description || '').trim(), goalClears: goal, reward, startAt: input.startAt || '', endAt: input.endAt || '', enabled: !!input.enabled, createdAt: new Date().toISOString() };
    content.events.push(event); persist(); return { ok: true, event: clone(event), message: `已新增活動：${title}` };
  }
  function updateEvent(eventId, patch) {
    const event = content.events.find(e => e.id === eventId); if (!event) return { ok: false, message: '找不到活動。' };
    if (typeof patch.enabled === 'boolean') event.enabled = patch.enabled;
    if (patch.title !== undefined) event.title = String(patch.title).trim() || event.title;
    persist(); return { ok: true };
  }
  function deleteEvent(eventId) { content.events = content.events.filter(e => e.id !== eventId); persist(); return { ok: true }; }
  function pickCard(pool) {
    const cards = content.cards.filter(c => pool.cardIds.includes(c.id));
    if (!cards.length) return null;
    return clone(cards[Math.floor(Math.random() * cards.length)]);
  }
  function redeemSkin(skin) {
    if (!skin || !skin.id || !skin.character_key) return { ok:false, message:'外觀資料無效。' };
    const id = String(skin.id);
    const characterId = String(skin.character_key);
    const cost = Math.max(1, Math.floor(Number(skin.duplicate_cost) || 5));
    if (!(Number(profile.inventory[characterId]) > 0)) return { ok:false, message:'必須先擁有這名角色才能兌換外觀。' };
    if (profile.ownedSkins[id]) return { ok:false, message:'你已經擁有這個外觀。' };
    const balance = Number(profile.duplicateTokens[characterId] || 0);
    if (balance < cost) return { ok:false, message:`外觀碎片不足，需要 ${cost} 個，目前有 ${balance} 個。` };
    profile.duplicateTokens[characterId] = balance - cost;
    profile.ownedSkins[id] = true;
    profile.equippedSkins[characterId] = id;
    if (!persist()) {
      profile.duplicateTokens[characterId] = balance;
      delete profile.ownedSkins[id];
      delete profile.equippedSkins[characterId];
      return { ok:false, message:'外觀兌換儲存失敗，請重新嘗試。' };
    }
    return { ok:true, message:`已兌換「${skin.name}」，並立即裝備。`, balance:profile.duplicateTokens[characterId] };
  }
  function equipSkin(skin) {
    if (!skin || !profile.ownedSkins[String(skin.id)]) return { ok:false, message:'尚未擁有這個外觀。' };
    profile.equippedSkins[String(skin.character_key)] = String(skin.id);
    persist();
    return { ok:true, message:`已裝備「${skin.name}」。` };
  }
  function unequipSkin(characterId) {
    delete profile.equippedSkins[String(characterId)];
    persist();
    return { ok:true, message:'已恢復角色預設外觀。' };
  }

  function draw(poolId, count) {
    const n = Number(count);
    if (![1, 10].includes(n)) return { ok: false, message: '抽卡次數不正確。' };
    const pool = activePools().find(p => p.id === poolId);
    if (!pool) return { ok: false, message: '目前沒有可使用的卡池。' };
    const cost = n === 1 ? 100 : 900;
    if (profile.currency < cost) return { ok: false, message: `小奇點不足，需要 ${cost} 個，目前有 ${profile.currency} 個。` };
    const results = [];
    for (let i = 0; i < n; i++) { const card = pickCard(pool); if (card) results.push(card); }
    if (results.length !== n) return { ok: false, message: '卡池角色資料不完整，請檢查後台設定。' };
    profile.currency -= cost;
    results.forEach(card => {
      const previousCopies = Number(profile.inventory[card.id] || 0);
      if (previousCopies > 0) profile.duplicateTokens[card.id] = (Number(profile.duplicateTokens[card.id]) || 0) + 1;
      profile.inventory[card.id] = previousCopies + 1;
    });
    profile.drawHistory.unshift({ at: new Date().toISOString(), poolId: pool.id, poolTitle: pool.title, count: n, cost, cardNames: results.map(c => c.name) });
    profile.drawHistory = profile.drawHistory.slice(0, 30);
    persist();
    return { ok: true, results, cost, balance: profile.currency };
  }
  normalize();
  return { getProfile, getContent, setRemotePools, activePools, activeEvents, saveClearReward, recordClear, claimEvent, creditEventReward, redeemSkin, equipSkin, unequipSkin, addCard, updateCard, deleteCard, addPool, updatePool, deletePool, addEvent, updateEvent, deleteEvent, draw, persist };
})();
