/* 普通敵人與 Boss 數值。外觀只使用幾何佔位符，正式素材等待使用者提供。 */
window.EnemyData = {
  normal: {
    threads: {
      id: 'threads', name: 'Threads 網軍', role: '重擊近戰',
      hp: 68, speed: 52, damage: 27, radius: 13, xp: 2, color: '#d66a82',
      weight: 0.22, description: '移動較慢，但貼身攻擊傷害極高。'
    },
    ytMaster: {
      id: 'ytMaster', name: 'YT 科普大師', role: '遠程範圍控場',
      hp: 78, speed: 43, damage: 9, radius: 14, xp: 3, color: '#79a9d8',
      weight: 0.18, range: 250, cooldown: 4.2, attack: 'knowledgeZone',
      description: '在玩家位置施放知識範圍，命中後造成減速與短暫定身。'
    },
    dcKid: {
      id: 'dcKid', name: 'DC 屁孩', role: '遠程攻擊',
      hp: 43, speed: 58, damage: 10, radius: 11, xp: 2, color: '#a88ae2',
      weight: 0.24, range: 280, cooldown: 2.15, attack: 'chatProjectile',
      description: '保持距離，連續發射訊息彈。'
    },
    igKid: {
      id: 'igKid', name: 'IG 小學生', role: '快速近戰',
      hp: 31, speed: 116, damage: 8, radius: 10, xp: 1, color: '#e78eae',
      weight: 0.36, description: '生命較低、移動快速，擅長成群包圍。'
    }
  },
  bosses: [
    {
      id: 'qingqing', name: '青青', targetCharacter: 'fire', targetName: '放火',
      hp: 1500, speed: 42, damage: 19, radius: 30, xp: 24, color: '#ed805c',
      attack: 'fireZone', cooldown: 2.65, targetMultiplier: 3.5,
      description: '朝玩家位置召喚延遲爆發的火焰範圍。'
    },
    {
      id: 'gullWrecker', name: '海鷗保護園區破壞者', targetCharacter: 'mai', targetName: '歐麥麥麥',
      hp: 2150, speed: 48, damage: 18, radius: 32, xp: 28, color: '#7bb9d7',
      attack: 'featherVolley', cooldown: 2.2, targetMultiplier: 3.5,
      description: '向玩家扇形發射多枚羽毛彈。'
    },
    {
      id: 'deadStudent', name: '死小學生', targetCharacter: 'zun', targetName: '尊',
      hp: 2850, speed: 50, damage: 22, radius: 34, xp: 32, color: '#d6bc69',
      attack: 'chargeSlam', cooldown: 3.35, targetMultiplier: 3.5,
      description: '短暫蓄力後高速衝撞，對指定角色造成巨大傷害。'
    }
  ]
};
