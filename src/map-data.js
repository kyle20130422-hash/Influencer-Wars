/* 地圖規則與像素場景配色。地圖外觀目前由 Canvas 程式繪製，日後可替換成正式地圖素材。 */
window.MapData = {
  maps: {
    twitch: {
      id: 'twitch', name: 'Twitch：深夜直播台', shortName: 'Twitch',
      description: '直播舞台、觀眾席與設備區。',
      bonusText: '回復力 +5', healingMultiplier: 1.05, damageMultiplier: 1, moveSpeed: 1,
      palette: { floor: '#211d3b', a: '#29234a', b: '#252044', grid: '#55458a', accent: '#ad65ef', detail: '#55d9f0', dark: '#17152d' }
    },
    threads: {
      id: 'threads', name: 'Threads：網路論戰街區', shortName: 'Threads',
      description: '訊息看板、留言牆與霓虹街道。',
      bonusText: '攻擊力 +10｜速度 -5', healingMultiplier: 1, damageMultiplier: 1.10, moveSpeed: 0.95,
      palette: { floor: '#28212b', a: '#352532', b: '#2e202d', grid: '#704052', accent: '#f0759b', detail: '#f4b2c0', dark: '#1b151e' }
    },
    yt: {
      id: 'yt', name: 'YT：創作者工作室', shortName: 'YT',
      description: '攝影棚、剪輯區與器材走道。',
      bonusText: '無特殊加成', healingMultiplier: 1, damageMultiplier: 1, moveSpeed: 1,
      palette: { floor: '#202c3b', a: '#26384a', b: '#223143', grid: '#526b82', accent: '#71b7e8', detail: '#e7c56e', dark: '#17212e' }
    }
  }
};
