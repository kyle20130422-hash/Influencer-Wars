/* 像素美術資源載入器：將 ZIP 地圖與角色參考素材、生成動畫及敵人圖接入遊戲。 */
(() => {
  'use strict';

  const base = 'assets';
  const states = ['idle', 'attack', 'skill1', 'skill2', 'skill3'];
  const TCSArt = {
    characters: {
      zun: {
        skillIcon: `${base}/characters/zun/skill-icon.webp`,
        animations: Object.fromEntries(states.map(state => [state, `${base}/characters/zun/${state}.webp`]))
      },
      fire: {
        skillIcon: `${base}/characters/fire/skill-icon.webp`,
        animations: Object.fromEntries(states.map(state => [state, `${base}/characters/fire/${state}.webp`]))
      },
      mai: {
        skillIcon: `${base}/characters/mai/skill-icon.webp`,
        animations: Object.fromEntries(states.map(state => [state, `${base}/characters/mai/${state}.webp`]))
      }
    },
    maps: {
      twitch: `${base}/maps/twitch.webp`,
      threads: `${base}/maps/threads.webp`,
      yt: `${base}/maps/yt.webp`
    },
    enemies: {
      threads: `${base}/enemies/threads.webp`,
      ytMaster: `${base}/enemies/yt-master.webp`,
      dcKid: `${base}/enemies/dc-kid.webp`,
      igKid: `${base}/enemies/ig-kid.webp`,
      qingqing: `${base}/enemies/boss-qingqing.webp`,
      gullWrecker: `${base}/enemies/boss-gull-wrecker.webp`,
      deadStudent: `${base}/enemies/boss-dead-student.webp`
    }
  };

  window.TCSArt = TCSArt;

  for (const [id, art] of Object.entries(TCSArt.characters)) {
    const character = window.CreatorData?.characters?.[id];
    if (character) character.animations = { ...(character.animations || {}), ...art.animations };
  }
  for (const [id, src] of Object.entries(TCSArt.maps)) {
    if (window.MapData?.maps?.[id]) window.MapData.maps[id].background = src;
  }
  if (window.EnemyData) {
    for (const [id, src] of Object.entries(TCSArt.enemies)) {
      if (EnemyData.normal[id]) EnemyData.normal[id].sprite = src;
      const boss = EnemyData.bosses?.find(item => item.id === id);
      if (boss) boss.sprite = src;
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
        image.src = TCSArt.characters[id].animations.idle;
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
      icon.src = TCSArt.characters.zun.skillIcon;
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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountArt, { once: true });
  } else {
    mountArt();
  }
})();
