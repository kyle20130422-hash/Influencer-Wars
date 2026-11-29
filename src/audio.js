/* 音效預留映射。收到使用者提供的音檔後，只需放入 assets/audio 並更新路徑。 */
window.GameAudio = (() => {
  const files = {
    zunSlash: 'assets/audio/zun/星氣爆元斬.mp3',
    zunFly: 'assets/audio/zun/台灣人會飛.mp3',
    zunDragon: 'assets/audio/zun/黑延龍之力.mp3',
    fireGold: 'assets/audio/fire/金條攻擊.mp3',
    fireFist: 'assets/audio/fire/獸控之拳.mp3',
    fireStar: 'assets/audio/fire/星氣爆元斬火火放青青石.mp3',
    maiGull: 'assets/audio/mai/飛吧海鷗.mp3',
    maiHeadache: 'assets/audio/mai/頭痛攻擊.mp3',
    maiProtected: 'assets/audio/mai/海鷗保育類.mp3',
    subscribe: 'assets/audio/common/訂閱.mp3',
    like: 'assets/audio/common/按讚.mp3',
    share: 'assets/audio/common/分享.mp3',
    levelUp: 'assets/audio/ui/升級.mp3',
    boss: 'assets/audio/ui/Boss出現.mp3'
  };
  const cache = new Map();
  function play(id, volume = 0.8) {
    const src = files[id];
    if (!src) return;
    let audio = cache.get(id);
    if (!audio) { audio = new Audio(src); cache.set(id, audio); }
    try { audio.pause(); audio.currentTime = 0; audio.volume = Math.max(0, Math.min(1, volume)); audio.play().catch(() => {}); } catch (_) {}
  }
  return {play, files};
})();
