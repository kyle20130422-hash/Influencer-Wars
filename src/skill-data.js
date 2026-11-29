/* 通用技能與被動：第三個通用技能「分享」是本原型先提出的暫定設計。 */
window.SkillData = {
  universal: {
    subscribe: {id:'subscribe',name:'訂閱',category:'通用技能',trigger:'auto',maxLevel:5,cooldown:5.8,damage:20,shots:2,description:'召喚粉絲應援，向附近敵人發射追蹤應援彈。強化增加粉絲數與傷害。'},
    like: {id:'like',name:'按讚',category:'通用技能',trigger:'auto',maxLevel:5,cooldown:6.8,damage:32,radius:132,description:'累積按讚能量，週期性向周圍釋放脈衝。強化增加範圍與傷害。'},
    share: {id:'share',name:'分享',category:'通用技能',trigger:'auto',maxLevel:5,cooldown:7.2,damage:27,bounces:3,range:190,description:'分享內容在敵人之間傳播，對多個目標造成連鎖傷害。'}
  },
  passives: {
    bell: {id:'bell',name:'開啟小鈴鐺',category:'被動能力',maxLevel:5,description:'所有技能冷卻時間縮短 6%。'},
    membership: {id:'membership',name:'頻道會員',category:'被動能力',maxLevel:5,description:'最大生命值增加 15，並立即恢復 15 點生命。'},
    algorithm: {id:'algorithm',name:'演算法推薦',category:'被動能力',maxLevel:5,description:'獲得經驗值增加 10%。'},
    chat: {id:'chat',name:'超級聊天室',category:'被動能力',maxLevel:5,description:'經驗晶片吸取範圍增加 25%。'},
    support: {id:'support',name:'觀眾應援',category:'被動能力',maxLevel:5,description:'所有攻擊傷害增加 8%。'}
  }
};
