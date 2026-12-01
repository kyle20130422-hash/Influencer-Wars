/* Supabase 雲端內容與 Google 登入。瀏覽器只使用 publishable key；權限由資料庫 RLS 強制執行。 */
(() => {
  'use strict';
  const CONFIG = Object.freeze({
    url: 'https://cslomviqbfjtjmjwaamj.supabase.co',
    publishableKey: 'sb_publishable_yYj0TiUkCF1ZOvdLep93dw_gAKWFmQ1',
    adminEmail: 'kyle20130422@gmail.com'
  });
  let client = null;
  let initPromise = null;
  let events = [];
  let pools = [];
  let catalogue = [];
  let skins = [];
  let claimedEventIds = new Set();
  let lastError = '';
  const isAdminEmail = email => String(email || '').trim().toLowerCase() === CONFIG.adminEmail;
  const localDateStatus = item => {
    const now = Date.now(), start = Date.parse(item.starts_at), end = Date.parse(item.ends_at);
    if (Number.isFinite(end) && end < now) return 'ended';
    if (Number.isFinite(start) && start > now) return 'upcoming';
    return 'active';
  };
  function getClient() {
    if (!client) {
      if (!window.supabase?.createClient) throw new Error('Supabase SDK 尚未載入，請確認網路連線。');
      client = window.supabase.createClient(CONFIG.url, CONFIG.publishableKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      });
    }
    return client;
  }
  async function init() {
    if (initPromise) return initPromise;
    initPromise = (async () => {
      getClient();
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      updateAccountButton(data.session?.user || null);
      maybePromptAdmin(data.session?.user || null);
      client.auth.onAuthStateChange((_event, session) => {
        updateAccountButton(session?.user || null);
        maybePromptAdmin(session?.user || null);
        if (session?.user && isAdminEmail(session.user.email)) {
          // 避免在 Auth 狀態回呼內直接執行資料庫請求。
          window.setTimeout(() => refreshPublicContent().catch(error => console.warn('[TCSCloud]', error)), 0);
        }
      });
      return data.session?.user || null;
    })().catch(error => {
      initPromise = null;
      lastError = error.message || String(error);
      console.error('[TCSCloud] 初始化失敗：', error);
      return null;
    });
    return initPromise;
  }
  function updateAccountButton(user) {
    const button = document.getElementById('accountButton');
    if (!button) return;
    if (user) {
      button.textContent = '已登入：' + (user.email || 'Google 帳號');
      button.title = '點擊登出';
      button.dataset.loggedIn = 'true';
    } else {
      button.textContent = '使用 Google 登入';
      button.title = '使用 Google 帳號登入';
      button.dataset.loggedIn = 'false';
    }
  }
  function maybePromptAdmin(user) {
    if (!user || !isAdminEmail(user.email) || /admin\.html$/i.test(location.pathname)) return;
    try {
      const key = 'tcs-admin-prompt-' + user.id + '-' + (user.last_sign_in_at || 'session');
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
      window.setTimeout(() => {
        if (window.confirm('系統偵測到管理員帳號 kyle20130422@gmail.com。是否要進入管理後台？')) {
          location.href = new URL('admin.html', location.href).href;
        }
      }, 250);
    } catch (_) {}
  }
  async function signIn() {
    const sb = getClient();
    const { error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: location.href }
    });
    if (error) throw error;
  }
  async function signOut() {
    const sb = getClient();
    const { error } = await sb.auth.signOut();
    if (error) throw error;
    updateAccountButton(null);
  }
  async function getSessionUser() {
    const sb = getClient();
    const { data, error } = await sb.auth.getSession();
    if (error) throw error;
    return data.session?.user || null;
  }
  async function getUser() {
    const sb = getClient();
    const { data, error } = await sb.auth.getUser();
    if (error) throw error;
    return data.user || null;
  }
  async function requireAdmin() {
    await init();
    const sessionUser = await getSessionUser();
    if (!sessionUser) throw new Error('請先使用管理員 Google 帳號登入。');
    const user = await getUser();
    if (!user || !isAdminEmail(user.email)) throw new Error('此頁面僅限指定管理員帳號使用。');
    return user;
  }
  async function syncCharacterCatalogue() {
    const user = await getUser();
    if (!user || !isAdminEmail(user.email)) throw new Error('只有管理員可以同步卡池角色名單。');
    const cards = (window.GameMeta?.getContent().cards || []);
    if (!cards.length) return [];
    const rows = cards.map(card => ({ character_key: String(card.id), display_name: String(card.name), enabled: true }));
    const { error } = await getClient().from('tcs_gacha_characters').upsert(rows, { onConflict: 'character_key' });
    if (error) throw error;
    return rows;
  }
  async function refreshPublicContent() {
    const sb = getClient();
    const [eventResult, poolResult, relationResult, characterResult, skinResult] = await Promise.all([
      sb.from('tcs_events').select('id,title,description,reward,reward_amount,banner_url,starts_at,ends_at,created_at,updated_at').order('starts_at', { ascending: false }),
      sb.from('tcs_gacha_pools').select('id,title,description,reward,banner_url,starts_at,ends_at,created_at,updated_at').order('starts_at', { ascending: false }),
      sb.from('tcs_gacha_pool_characters').select('pool_id,character_key'),
      sb.from('tcs_gacha_characters').select('character_key,display_name,enabled').eq('enabled', true),
      sb.from('tcs_skins').select('id,character_key,name,description,duplicate_cost,image_url,enabled,sort_order').eq('enabled', true).order('sort_order').order('name')
    ]);
    const currentUser = await getSessionUser();
    let claims = [];
    if (currentUser) {
      const claimResult = await sb.from('tcs_event_claim_locks').select('event_id').eq('user_id', currentUser.id);
      if (claimResult.error) throw claimResult.error;
      claims = claimResult.data || [];
    }
    claimedEventIds = new Set(claims.map(row => row.event_id));
    const firstError = eventResult.error || poolResult.error || relationResult.error || characterResult.error || skinResult.error;
    if (firstError) {
      lastError = firstError.message;
      throw firstError;
    }
    events = (eventResult.data || []).map(item => ({ ...item, status: localDateStatus(item) }));
    catalogue = characterResult.data || [];
    skins = skinResult.data || [];
    const localCards = window.GameMeta?.getContent().cards || [];
    const localById = new Map(localCards.map(card => [String(card.id), card]));
    const cardIdByKey = new Map();
    catalogue.forEach(character => {
      if (localById.has(character.character_key)) cardIdByKey.set(character.character_key, character.character_key);
      else {
        const match = localCards.find(card => String(card.name).trim() === String(character.display_name).trim());
        if (match) cardIdByKey.set(character.character_key, match.id);
      }
    });
    const linksByPool = new Map();
    (relationResult.data || []).forEach(link => {
      if (!linksByPool.has(link.pool_id)) linksByPool.set(link.pool_id, []);
      const localId = cardIdByKey.get(link.character_key);
      if (localId) linksByPool.get(link.pool_id).push(localId);
    });
    pools = (poolResult.data || []).map(item => ({
      ...item,
      status: localDateStatus(item),
      cardIds: [...new Set(linksByPool.get(item.id) || [])],
      characterNames: (relationResult.data || []).filter(link => link.pool_id === item.id)
        .map(link => catalogue.find(character => character.character_key === link.character_key)?.display_name).filter(Boolean)
    }));
    window.GameMeta?.setRemotePools(pools);
    lastError = '';
    return { events: getEvents(), pools: getPools() };
  }
  function sortByStatus(items) {
    const rank = { active: 0, upcoming: 1, ended: 2 };
    return [...items].sort((a, b) => (rank[a.status] ?? 3) - (rank[b.status] ?? 3) || Date.parse(b.starts_at || 0) - Date.parse(a.starts_at || 0));
  }
  function getEvents() { return sortByStatus(events).map(item => ({ ...item, claimed:claimedEventIds.has(item.id) })); }
  function getPools() { return sortByStatus(pools).map(item => ({ ...item, cardIds: [...item.cardIds], characterNames: [...item.characterNames] })); }
  function getCatalogue() { return catalogue.map(item => ({ ...item })); }
  function getSkins() { return skins.map(item => ({ ...item })); }
  function getLastError() { return lastError; }
  async function claimEvent(eventId) {
    const sb = getClient();
    const user = await getSessionUser();
    if (!user) return { ok:false, needsLogin:true, message:'請先使用 Google 帳號登入，才能領取活動獎勵。' };
    const event = events.find(item => item.id === eventId);
    if (!event || event.status !== 'active') return { ok:false, message:'此活動目前不在可領取期間。' };
    if (claimedEventIds.has(eventId)) return { ok:false, message:'這個活動獎勵已領取。' };
    const { data, error } = await sb.rpc('tcs_claim_event', { p_event_id:eventId });
    if (error) throw error;
    const result = typeof data === 'string' ? JSON.parse(data) : data;
    if (!result?.ok) {
      if (!result?.needsLogin && /已領取/.test(result?.message || '')) claimedEventIds.add(eventId);
      return { ok:false, needsLogin:!!result?.needsLogin, message:result?.message || '活動獎勵領取失敗。' };
    }
    claimedEventIds.add(eventId);
    return { ok:true, reward:Number(result.reward)||0, message:result.message || `成功領取 ${Number(result.reward)||0} 小奇點！` };
  }

  async function uploadBanner(file) {
    const user = await getUser();
    if (!user || !isAdminEmail(user.email)) throw new Error('只有管理員可以上傳橫幅。');
    if (!(file instanceof File)) throw new Error('請選擇圖片或 GIF。');
    const form = new FormData();
    form.append('action','upload-banner');
    form.append('file',file,file.name);
    const { data, error } = await getClient().functions.invoke('tcs-media',{body:form});
    if (error) throw error;
    if (!data?.ok || !data.publicUrl) throw new Error(data?.error || '橫幅上傳失敗。');
    return data;
  }

  async function submitFeedback(subject, message, files = []) {
    const sb = getClient();
    const user = await getSessionUser();
    if (!user) return { ok:false, needsLogin:true, message:'請先登入 Google 帳號，再送出意見。' };
    const cleanSubject = String(subject || '玩家意見').trim().slice(0,120) || '玩家意見';
    const cleanMessage = String(message || '').trim();
    if (!cleanMessage) throw new Error('請先輸入意見內容。');
    if (cleanMessage.length > 10000) throw new Error('意見文字不可超過 10,000 字。');
    const created = await sb.from('tcs_feedback').insert({
      user_id:user.id, user_email:user.email || '', subject:cleanSubject, message:cleanMessage
    }).select('id').single();
    if (created.error) throw created.error;
    const feedbackId = created.data.id;
    const uploaded = [];
    const failures = [];
    for (const file of files.slice(0,5)) {
      try {
        const form = new FormData();
        form.append('action','upload-feedback');
        form.append('feedbackId',feedbackId);
        form.append('file',file,file.name);
        const { data, error } = await sb.functions.invoke('tcs-media',{body:form});
        if (error) throw error;
        if (!data?.ok) throw new Error(data?.error || '附件上傳失敗。');
        const saved = await sb.from('tcs_feedback_attachments').insert({
          feedback_id:feedbackId, storage_bucket:data.bucket, storage_path:data.path,
          original_name:data.originalName, mime_type:data.mimeType, size_bytes:data.sizeBytes
        });
        if (saved.error) throw saved.error;
        uploaded.push(data.originalName);
      } catch (error) {
        failures.push(`${file.name}: ${error?.message || '上傳失敗'}`);
      }
    }
    return {
      ok:true, feedbackId, uploaded,
      message: failures.length
        ? `意見已送出，成功附加 ${uploaded.length} 個檔案；有 ${failures.length} 個附件上傳失敗。`
        : `意見已送到管理後台，附件 ${uploaded.length} 個。`,
      failures
    };
  }

  async function getFeedbackDownloadUrl(path) {
    const user = await getUser();
    if (!user || !isAdminEmail(user.email)) throw new Error('只有管理員可以下載意見箱附件。');
    const form = new FormData();
    form.append('action','signed-feedback-download');
    form.append('path',String(path || ''));
    const { data, error } = await getClient().functions.invoke('tcs-media',{body:form});
    if (error) throw error;
    if (!data?.ok || !data.signedUrl) throw new Error(data?.error || '無法建立附件下載連結。');
    return data.signedUrl;
  }
  function watchPublicContent(callback) {
    const sb = getClient();
    const channel = sb.channel('tcs-public-content')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tcs_events' }, async () => { await refreshPublicContent(); callback?.(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tcs_gacha_pools' }, async () => { await refreshPublicContent(); callback?.(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tcs_gacha_pool_characters' }, async () => { await refreshPublicContent(); callback?.(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tcs_skins' }, async () => { await refreshPublicContent(); callback?.(); })
      .subscribe();
    return () => sb.removeChannel(channel);
  }
  window.TCSCloud = {
    config: CONFIG, init, getClient, signIn, signOut, getSessionUser, getUser, requireAdmin, isAdminEmail,
    refreshPublicContent, getEvents, getPools, getCatalogue, getSkins, getLastError, claimEvent,
    syncCharacterCatalogue, uploadBanner, submitFeedback, getFeedbackDownloadUrl, watchPublicContent
  };
})();
