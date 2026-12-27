// 十个角色：外形、配色、介绍。武器和招式在 kit.js / kits.js
export const CAST={
 bai:{v:'vs',w:'剑',sub:'剑，快，会突进',title:'雨中的流浪剑客',sash:0xb3261e,g:'m'},
 tie:{v:'va',w:'斧',sub:'巨斧，慢，一下很痛',title:'守山的巨汉',scale:1.1,sash:0x35204e,g:'m'},
 shuang:{v:'gb',w:'枪',sub:'长枪，站得远刺得准',title:'冰原警备队长',sash:0x5fb4ff,rib:'scarf',g:'f'},
 hong:{v:'ga',w:'双刀',sub:'双刀，最快，连打不停',title:'地下擂台女王',sash:0xffb52e,rib:'scarf',g:'f'},
 zi:{v:'gc',vr:.95,w:'镰',sub:'大镰刀，横扫，会勾人',title:'墓园的守夜人',sash:0x8c5cff,rib:'sash',g:'f'},
 qing:{v:'gb',vr:.93,w:'伞',sub:'铁伞，边挡边打',title:'茶楼老板娘',sash:0xf3d68a,rib:'sash',g:'f'},
 fei:{v:'gc',vr:1.04,w:'太刀',sub:'居合，等一刀定胜负',title:'黑帮千金',sash:0xc31234,rib:'sash',g:'f'},
 cang:{v:'va',vr:1.07,w:'大剑',sub:'大剑，霸道，打不断',title:'拆城佣兵',scale:1.08,sash:0x7a3a12,rib:'cape',g:'m'},
 ying:{v:'vs',vr:1.06,w:'匕首',sub:'双匕首，瞬移到背后',title:'没有名字的刺客',sash:0x1f9a5a,rib:'scarf',g:'m'},
 xuan:{v:'vx',w:'魔刀',sub:'魔刀，刀气很远',title:'雨的主人',scale:1.05,sash:0x8f0f20,rib:'cape',g:'m'}};
export const IDS=Object.keys(CAST);
