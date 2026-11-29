/* 角色與專屬技能資料。正式數值可再依測試調整。 */
window.CreatorData = {
  characters: {
    zun: {
      id: 'zun', name: '尊', color: '#e8bd62', initialSkill: 'zunSlash', ultimateSkill: 'zunDragon',
      skills: ['zunSlash', 'zunFly', 'zunDragon'],
      stats: { cooldowns: [0.62, 7.5, 19], attack: 125, hp: 100, speed: 205, recovery: 0 }
    },
    fire: {
      id: 'fire', name: '放火', color: '#ec805e', initialSkill: 'fireGold', ultimateSkill: 'fireStar',
      skills: ['fireGold', 'fireFist', 'fireStar'],
      stats: { cooldowns: [0.95, 1.75, 24], attack: 100, hp: 100, speed: 205, recovery: 0 }
    },
    mai: {
      id: 'mai', name: '歐麥麥麥', color: '#8ecbe7', initialSkill: 'maiGull', ultimateSkill: 'maiHeadache',
      skills: ['maiGull', 'maiHeadache', 'maiProtected'],
      stats: { cooldowns: [1.1, 23, 8.5], attack: 100, hp: 100, speed: 205, recovery: 0.2 }
    }
  },
  skills: {
    zunSlash: {id:'zunSlash', owner:'zun', name:'星氣爆元斬', category:'近戰武器', trigger:'auto', weapon:true, maxLevel:7, evolutionName:'星氣爆元・龍脈斬', evolutionDescription:'進化為多重龍脈劍氣，向前方大範圍連續斬擊。', cooldown:0.62, damage:42, radius:106, description:'強化後的高速寬幅斬擊，可同時命中多名正前方敵人。武器升級可進一步強化傷害、攻速、範圍與命中數。'},
    zunFly: {id:'zunFly', owner:'zun', name:'台灣人會飛', category:'閃避', trigger:'dash', maxLevel:3, cooldown:7.5, duration:0.42, invulnerable:0.62, speed:590, description:'朝移動方向高速閃避，期間短暫無敵。按 Shift 使用。'},
    zunDragon: {id:'zunDragon', owner:'zun', name:'我的右手！撐不住了！黑延龍之力！', category:'範圍控場大招', trigger:'ultimate', maxLevel:5, cooldown:19, radius:310, damage:88, stun:3.15, description:'黑延龍之力全面解放，向大範圍敵人造成強力爆發、擊退與長時間暈眩。按 Space 使用。'},
    fireGold: {id:'fireGold', owner:'fire', name:'金條攻擊', category:'遠程武器', trigger:'auto', weapon:true, maxLevel:7, evolutionName:'金條暴雨', evolutionDescription:'進化為空中金條轟炸，在目標區域連續降下大量金條。', cooldown:0.95, damage:24, speed:470, pierce:1, description:'朝敵人射出金條，可穿透敵人。武器升級可增加金條數量、攻擊速度與穿透。'},
    fireFist: {id:'fireFist', owner:'fire', name:'獸控之拳', category:'近戰武器', trigger:'auto', weapon:true, maxLevel:7, evolutionName:'獸控・裂地拳雨', evolutionDescription:'進化為遠距離連續拳波，穿透敵群並造成多段重擊。', cooldown:1.75, damage:48, radius:98, knockback:160, description:'向附近敵人轟出重拳，造成高傷害與擊退。武器升級可強化拳擊威力、攻擊速度與震波範圍。'},
    fireStar: {id:'fireStar', owner:'fire', name:'星氣爆元斬火火放！青青石！', category:'範圍大招', trigger:'ultimate', maxLevel:5, cooldown:24, radius:270, damage:96, burn:3.5, description:'爆發星氣與火焰，落下青石衝擊，對大範圍敵人造成傷害與燃燒。按 Space 使用。'},
    maiGull: {id:'maiGull', owner:'mai', name:'飛吧！海鷗！', category:'遠程武器', trigger:'auto', weapon:true, maxLevel:7, evolutionName:'海鷗空軍大隊', evolutionDescription:'進化為海鷗空軍編隊，多方向追蹤俯衝並穿透敵群。', cooldown:1.1, damage:27, speed:390, pierce:2, homing:2.1, description:'召喚海鷗飛向敵人，可追蹤並穿透多名敵人。武器升級可增加海鷗數量、追蹤能力與攻擊速度。'},
    maiHeadache: {id:'maiHeadache', owner:'mai', name:'頭痛攻擊', category:'範圍大招', trigger:'ultimate', maxLevel:5, cooldown:23, radius:245, damage:88, stun:0.6, description:'引發大範圍頭痛衝擊，對周圍敵人造成大量傷害。按 Space 使用。'},
    maiProtected: {id:'maiProtected', owner:'mai', name:'大家知道海鷗是保育類動物嗎', category:'控場武器', trigger:'auto', weapon:true, maxLevel:7, evolutionName:'海鷗保育結界', evolutionDescription:'進化為持續環繞玩家的保育結界，週期性釋放大型共鳴波。', cooldown:8.5, radius:205, damage:10, stun:2.8, description:'保育宣導形成擴散音波，傷害較低，但能長時間暈眩範圍敵人。武器升級可增加控場範圍、攻擊力與攻擊速度。'}
  }
};
