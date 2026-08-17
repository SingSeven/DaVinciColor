/*
 * 星柒七简易配色v1.0 - 内置流行配色库
 * 每条: { name, cat, colors: ["#RRGGBB", ...] }
 * 可在 PS 中右键色块设为前景/背景，或点「应用到选中图层」一键铺色。
 * 想扩充：直接往 DAVINCI_PALETTES 数组里加对象即可。
 */
window.DAVINCI_PALETTES = [
  // ---------- 流行 / 现代 ----------
  { name: "莫兰迪灰调", cat: "流行", colors: ["#A89A8D", "#C4B7A6", "#8E9AAF", "#B8B0A3", "#6D6875"] },
  { name: "珊瑚橘日系", cat: "流行", colors: ["#FF6F61", "#FFB26B", "#FFD56B", "#F7F3E3", "#6B4226"] },
  { name: "雾霾蓝", cat: "流行", colors: ["#7C9EB2", "#A7C4BC", "#D6E0CA", "#E8E8E8", "#5C6B73"] },
  { name: "薄荷奶绿", cat: "流行", colors: ["#B8E0D2", "#95D1BE", "#D6EFD8", "#F4F9F9", "#65B891"] },
  { name: "奶油裸粉", cat: "流行", colors: ["#F7CAC9", "#F9E0D2", "#E2C2B3", "#C9A9A6", "#92A8A4"] },
  { name: "赛博石墨", cat: "流行", colors: ["#2B2D42", "#8D99AE", "#EDF2F4", "#EF233C", "#D90429"] },
  { name: "落日余晖", cat: "流行", colors: ["#FF9A8B", "#FF6A88", "#FF99AC", "#FFC3A0", "#FFB347"] },
  { name: "极简黑白灰", cat: "流行", colors: ["#1A1A1A", "#4D4D4D", "#808080", "#B3B3B3", "#F2F2F2"] },
  { name: "蜜桃乌龙", cat: "流行", colors: ["#FFDAB9", "#FFC0CB", "#FFE4E1", "#F0E68C", "#D2B48C"] },
  { name: "森系大地", cat: "流行", colors: ["#6B4423", "#8B5A2B", "#A9744F", "#C19A6B", "#E4C9A0"] },

  // ---------- 自然 / 风景 ----------
  { name: "森林晨雾", cat: "自然", colors: ["#2D6A4F", "#40916C", "#74C69D", "#B7E4C7", "#D8F3DC"] },
  { name: "海洋深处", cat: "自然", colors: ["#03045E", "#023E8A", "#0077B6", "#00B4D8", "#90E0EF"] },
  { name: "晚霞天空", cat: "自然", colors: ["#FF7B00", "#FF8800", "#FFAA00", "#FFD000", "#FFF3B0"] },
  { name: "春樱", cat: "自然", colors: ["#FFB7C5", "#FFC9D6", "#FDE2E4", "#CDB4DB", "#B5E2FA"] },
  { name: "秋叶", cat: "自然", colors: ["#9C6644", "#B5835A", "#CB997E", "#DDBEA9", "#FFE8D6"] },
  { name: "冰川", cat: "自然", colors: ["#CDE7F6", "#A9D6E5", "#87C0CD", "#5C9EAD", "#3A7CA5"] },
  { name: "薰衣草田", cat: "自然", colors: ["#9966CC", "#B088E0", "#C9A9E0", "#E0BBE4", "#F4D9F0"] },
  { name: "沙漠黄昏", cat: "自然", colors: ["#E9C46A", "#F4A261", "#E76F51", "#264653", "#2A9D8F"] },
  { name: "竹林", cat: "自然", colors: ["#386641", "#6A994E", "#A7C957", "#D9ED92", "#F2E8CF"] },
  { name: "极光", cat: "自然", colors: ["#0B3D2E", "#1B998B", "#2EC4B6", "#3FDC97", "#C5F7E1"] },

  // ---------- 柔和 / 马卡龙 ----------
  { name: "马卡龙拼盘", cat: "柔和", colors: ["#FFB5A7", "#FCD5CE", "#F8EDEB", "#A8DADC", "#457B9D"] },
  { name: "棉花糖", cat: "柔和", colors: ["#FFC8DD", "#FFAFCC", "#BDE0FE", "#A2D2FF", "#CDB4DB"] },
  { name: "淡彩水粉", cat: "柔和", colors: ["#EAD7C3", "#D6E2E9", "#B8C9BD", "#F7D9C4", "#C8B6E2"] },
  { name: "婴儿蓝粉", cat: "柔和", colors: ["#CDE7F6", "#BFD7EA", "#F7CAC9", "#F9E0D2", "#E2C2B3"] },
  { name: "抹茶拿铁", cat: "柔和", colors: ["#DDE5B6", "#C7D9A4", "#A3B18A", "#BBD0C3", "#E9EDC9"] },
  { name: "蜜粉轻甜", cat: "柔和", colors: ["#FFD6E0", "#FFEFCF", "#D4F0F0", "#EAD7F0", "#FCE1E4"] },

  // ---------- 复古 / 胶片 ----------
  { name: "70年代复古", cat: "复古", colors: ["#D4A373", "#FAEDCD", "#E9EDC9", "#CCD5AE", "#A3B18A"] },
  { name: "胶片暖褐", cat: "复古", colors: ["#582F0E", "#7F4F24", "#936639", "#A68A64", "#BCB8B1"] },
  { name: "褪色记忆", cat: "复古", colors: ["#8E9AAF", "#CBC0D3", "#EFD3D7", "#FEEAFA", "#DEC5E3"] },
  { name: "酒红丝绒", cat: "复古", colors: ["#6A040F", "#9D0208", "#D00000", "#DC2F02", "#E85D04"] },
  { name: "墨绿古铜", cat: "复古", colors: ["#283618", "#606C38", "#FEFAE0", "#DDA15E", "#BC6C25"] },
  { name: "老电影", cat: "复古", colors: ["#3D312B", "#6B5849", "#A3907C", "#C9B7A3", "#E8DCC8"] },

  // ---------- 品牌 / 科技 ----------
  { name: "Instagram 风", cat: "品牌", colors: ["#405DE6", "#5851DB", "#833AB4", "#C13584", "#FD1D1D"] },
  { name: "Spotify 绿", cat: "品牌", colors: ["#191414", "#1DB954", "#1ED760", "#FFFFFF", "#535353"] },
  { name: "Twitter 蓝", cat: "品牌", colors: ["#1DA1F2", "#AAB8C2", "#14171A", "#E1E8ED", "#FFAD1F"] },
  { name: "Netflix 红", cat: "品牌", colors: ["#E50914", "#B81D24", "#221F1F", "#F5F5F1", "#000000"] },
  { name: "微信绿", cat: "品牌", colors: ["#07C160", "#10AEFF", "#FAA90E", "#6467F0", "#FA5151"] },
  { name: "Material 原色", cat: "品牌", colors: ["#2196F3", "#F44336", "#4CAF50", "#FFC107", "#9C27B0"] },

  // ---------- 霓虹 / 暗黑 ----------
  { name: "霓虹紫粉", cat: "霓虹", colors: ["#FF00FF", "#FF6EC7", "#8A2BE2", "#00FFFF", "#7DF9FF"] },
  { name: "电竞黑红", cat: "霓虹", colors: ["#0D0D0D", "#1A1A1D", "#FF003C", "#FF4D4D", "#8B0000"] },
  { name: "赛博朋克", cat: "霓虹", colors: ["#0ABDC6", "#EA00D9", "#711C91", "#133E7C", "#091833"] },
  { name: "荧光绿黑", cat: "霓虹", colors: ["#39FF14", "#00FF7F", "#0A0A0A", "#1A1A1A", "#7CFC00"] },
  { name: "蒸汽波", cat: "霓虹", colors: ["#FF71CE", "#01CDFE", "#05FFA1", "#B967FF", "#FFFB96"] },

  // ---------- 美食 / 温暖 ----------
  { name: "焦糖咖啡", cat: "美食", colors: ["#4B3621", "#6F4E37", "#A67B5B", "#C8A27C", "#E4C8A1"] },
  { name: "草莓奶油", cat: "美食", colors: ["#FF4D6D", "#FF8FA3", "#FFB3C1", "#FFCCD5", "#FFF0F3"] },
  { name: "柠檬气泡", cat: "美食", colors: ["#FFF44F", "#FFE600", "#FFD400", "#FCD757", "#FFF9C4"] },
  { name: "蓝莓酸奶", cat: "美食", colors: ["#3A0CA3", "#4361EE", "#4CC9F0", "#B5179E", "#F72585"] },
  { name: "抹茶红豆", cat: "美食", colors: ["#7CB518", "#A3C644", "#E63946", "#F1FAEE", "#A8DADC"] },

  // ---------- 高级灰 / 莫兰迪 ----------
  { name: "高级灰蓝", cat: "高级灰", colors: ["#5C6B73", "#7C8B93", "#9DAAAF", "#C2C9C9", "#E3E7E7"] },
  { name: "高级灰粉", cat: "高级灰", colors: ["#B08B8B", "#C9A9A6", "#DDC3B6", "#E8D5CE", "#F2E9E4"] },
  { name: "高级灰绿", cat: "高级灰", colors: ["#70867A", "#8FA08C", "#AABBA3", "#CBD6C2", "#E6EBDD"] },
  { name: "水泥灰", cat: "高级灰", colors: ["#3A3A3A", "#5A5A5A", "#7D7D7D", "#A0A0A0", "#C8C8C8"] },

  // ---------- 渐变灵感（多色） ----------
  { name: "紫红渐变", cat: "渐变", colors: ["#5F0A87", "#A4508B", "#E85D75", "#FF847C", "#FFB26B"] },
  { name: "蓝紫渐变", cat: "渐变", colors: ["#03001E", "#7303C0", "#EC38BC", "#FDEFF9", "#0FA3B1"] },
  { name: "橙黄渐变", cat: "渐变", colors: ["#FF416C", "#FF4B2B", "#FF8008", "#FFC837", "#FFF59D"] },
  { name: "青绿渐变", cat: "渐变", colors: ["#00467F", "#00829B", "#00B4A6", "#5FD1A0", "#C9F2D8"] },
  { name: "粉紫渐变", cat: "渐变", colors: ["#F72585", "#B5179E", "#7209B7", "#560BAD", "#480CA8"] },
  { name: "暖阳渐变", cat: "渐变", colors: ["#FF9A9E", "#FAD0C4", "#FBC2EB", "#A18CD1", "#FBC687"] }
];
