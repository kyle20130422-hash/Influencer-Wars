/* 像素美術資源載入器：ZIP 地圖、角色狀態圖、技能圖示、普通敵人與 Boss。 */
(() => {
  'use strict';

  const path = (value) => `assets/${value}`;
  const states = ['idle', 'attack', 'skill1', 'skill2', 'skill3'];
  const files = {
    characters: {
      zun: { skillIcon: path('characters/zun/skill-icon.webp'), animations: Object.fromEntries(states.map(s => [s, path(`characters/zun/${s}.webp`)])) },
      fire: { skillIcon: path('characters/fire/skill-icon.webp'), animations: Object.fromEntries(states.map(s => [s, path(`characters/fire/${s}.webp`)])) },
      mai: { skillIcon: path('characters/mai/skill-icon.webp'), animations: Object.fromEntries(states.map(s => [s, path(`characters/mai/${s}.webp`)])) }
    },
    maps: {
      twitch: path('maps/twitch.webp'),
      threads: path('maps/threads.webp'),
      yt: path('maps/yt.webp')
    },
    enemies: {
      threads: path('enemies/threads.webp'),
      ytMaster: path('enemies/yt-master.webp'),
      dcKid: path('enemies/dc-kid.webp'),
      igKid: path('enemies/ig-kid.webp'),
      qingqing: path('enemies/boss-qingqing.webp'),
      gullWrecker: path('enemies/boss-gull-wrecker.webp'),
      deadStudent: path('enemies/boss-dead-student.webp')
    }
  };

  const TCSArt = { characters: {}, maps: {}, enemies: {}, loadedFromPack: false };
  window.TCSArt = TCSArt;
  window.TCSArtBlobUrls = window.TCSArtBlobUrls || [];

  async function loadPackedAssets() {
    if (!window.JSZip) return false;
    const response = await fetch('assets/pixel-art-pack.zip', { cache: 'no-store' });
    if (!response.ok) return false;
    const zip = await window.JSZip.loadAsync(await response.arrayBuffer());

    async function createImageUrl(entryPath) {
      const entry = zip.file(entryPath);
      if (!entry) return entryPath;
      const bytes = await entry.async('uint8array');
      const url = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }));
      window.TCSArtBlobUrls.push(url);
      return url;
    }

    for (const [id, data] of Object.entries(files.characters)) {
      const animations = {};
      for (const state of states) animations[state] = await createImageUrl(data.animations[state]);
      TCSArt.characters[id] = {
        animations,
        skillIcon: await createImageUrl(data.skillIcon)
      };
    }
    for (const [id, entryPath] of Object.entries(files.maps)) {
      TCSArt.maps[id] = await createImageUrl(entryPath);
    }
    for (const [id, entryPath] of Object.entries(files.enemies)) {
      TCSArt.enemies[id] = await createImageUrl(entryPath);
    }
    TCSArt.loadedFromPack = true;
    return true;
  }

  function applyManifest() {
    for (const [id, art] of Object.entries(files.characters)) {
      const loaded = TCSArt.characters[id] || art;
      const character = window.CreatorData?.characters?.[id];
      if (character) {
        character.animations = { ...(character.animations || {}), ...(loaded.animations || art.animations) };
        character.skillIcon = loaded.skillIcon || art.skillIcon;
      }
    }
    for (const [id, entryPath] of Object.entries(files.maps)) {
      if (window.MapData?.maps?.[id]) window.MapData.maps[id].background = TCSArt.maps[id] || entryPath;
    }
    if (window.EnemyData) {
      for (const [id, entryPath] of Object.entries(files.enemies)) {
        const sprite = TCSArt.enemies[id] || entryPath;
        if (EnemyData.normal[id]) EnemyData.normal[id].sprite = sprite;
        const boss = EnemyData.bosses?.find(item => item.id === id);
        if (boss) boss.sprite = sprite;
      }
    }
  }

  function mountArt() {
    document.querySelectorAll('.map-card').forEach(card => {
      const src = TCSArt.maps[card.dataset.map];
      const preview = card.querySelector('.map-preview');
      if (!src || !preview || preview.querySelector('.map-preview-art')) return;
      const image = document.createElement('img');
      image.className = 'map-preview-art';
      image.alt = card.querySelector('h3')?.textContent || '地圖預覽';
      image.src = src;
      image.draggable = false;
      preview.insertBefore(image, preview.firstChild);
    });

    const home = document.querySelector('.home-art-panel');
    if (home && !home.querySelector('.home-character-art')) {
      for (const id of ['zun', 'fire', 'mai']) {
        const image = document.createElement('img');
        image.className = `home-character-art home-character-${id}`;
        image.src = TCSArt.characters[id]?.animations?.idle || files.characters[id].animations.idle;
        image.alt = ({ zun: '尊', fire: '放火', mai: '歐麥麥麥' })[id];
        image.draggable = false;
        home.appendChild(image);
      }
      const note = home.querySelector('.home-art-note');
      if (note) note.textContent = '三位創作者已集結';
    }

    const basicSkill = document.getElementById('basicSkillText');
    if (basicSkill?.parentElement && !basicSkill.parentElement.querySelector('.tcs-skill-icon')) {
      const icon = document.createElement('img');
      icon.className = 'tcs-skill-icon';
      icon.alt = '初始武器圖示';
      icon.src = TCSArt.characters.zun?.skillIcon || files.characters.zun.skillIcon;
      basicSkill.parentElement.insertBefore(icon, basicSkill);
    }

    const style = document.createElement('style');
    style.textContent = `
      .map-preview { position: relative; overflow: hidden; }
      .map-preview-art { position: absolute; inset: 0; z-index: 0; display: block; width: 100%; height: 100%; object-fit: cover; image-rendering: pixelated; }
      .map-preview > i, .map-preview > b { position: relative; z-index: 1; }
      .map-preview > b { padding: 3px 7px; border-radius: 4px; background: #10131ac9; }
      .character-placeholder { display: flex; align-items: flex-end; justify-content: center; overflow: hidden; }
      .character-placeholder .character-select-sprite { display: block; width: 100%; height: 100%; max-width: 100%; max-height: 100%; object-fit: contain; image-rendering: pixelated; }
      .home-art-panel { position: relative; overflow: hidden; }
      .home-character-art { position: absolute; z-index: 7; bottom: 3%; width: auto; height: 55%; max-width: 35%; object-fit: contain; image-rendering: pixelated; filter: drop-shadow(0 5px 2px #0009); pointer-events: none; }
      .home-character-zun { left: 2%; height: 56%; }
      .home-character-fire { left: 36%; height: 62%; bottom: 1%; }
      .home-character-mai { right: 1%; height: 58%; }
      .home-art-note { z-index: 9; }
      .tcs-skill-icon { display: inline-block; width: 42px; height: 38px; margin-right: 7px; vertical-align: middle; object-fit: contain; image-rendering: pixelated; }
    `;
    document.head.appendChild(style);
  }

  window.TCSArtReady = (async () => {
    try {
      await loadPackedAssets();
    } catch (error) {
      console.warn('[TCSArt] 素材 ZIP 載入失敗，改用直接路徑：', error);
    }
    applyManifest();
    const start = () => mountArt();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
    return TCSArt.loadedFromPack;
  })();
})();
