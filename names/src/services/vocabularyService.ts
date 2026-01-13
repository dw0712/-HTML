import { pinyin } from 'pinyin-pro';
import { VocabularyCategory, VocabularyItem, VocabularyLibrary } from '../types';

/**
 * Convert Chinese character to pinyin with tone marks
 */
export function toPinyin(chinese: string): string {
  return pinyin(chinese, { toneType: 'symbol', type: 'array' }).join(' ');
}

/**
 * Create a vocabulary item with Chinese and pinyin
 */
export function createVocabularyItem(chinese: string): VocabularyItem {
  return {
    chinese,
    pinyin: toPinyin(chinese),
  };
}

/**
 * Comprehensive vocabulary library for common children's scenarios
 * Each scenario includes roles, items, and environment vocabulary
 */
const vocabularyLibrary: VocabularyLibrary = {
  '超市': {
    roles: ['收银员', '理货员', '顾客', '保安'].map(createVocabularyItem),
    items: ['苹果', '牛奶', '推车', '货架', '购物篮', '面包', '鸡蛋', '蔬菜', '香蕉', '橙汁', '饼干', '酸奶'].map(createVocabularyItem),
    environment: ['出口', '入口', '收银台', '促销牌', '灯光', '墙', '地板', '价签', '冷柜', '货架'].map(createVocabularyItem),
  },
  '市场': {
    roles: ['摊主', '顾客', '帮工'].map(createVocabularyItem),
    items: ['鱼', '肉', '菜', '豆腐', '鸡蛋', '调料', '米', '油', '水果', '葱', '姜', '蒜'].map(createVocabularyItem),
    environment: ['摊位', '过道', '灯', '招牌', '台秤', '水池', '地面', '顶棚'].map(createVocabularyItem),
  },
  '医院': {
    roles: ['医生', '护士', '病人', '保安'].map(createVocabularyItem),
    items: ['听诊器', '体温计', '药', '针筒', '病历本', '口罩', '床', '输液瓶', '压舌板', '镊子', '纱布', '绷带'].map(createVocabularyItem),
    environment: ['挂号处', '药房', '候诊区', '急诊', '走廊', '诊室', '输液室', '化验室', '洗手池', '椅子'].map(createVocabularyItem),
  },
  '公园': {
    roles: ['老人', '孩子', '大人', '清洁工'].map(createVocabularyItem),
    items: ['树', '花', '草', '椅子', '秋千', '滑梯', '鸟', '风筝', '球', '水壶', '书包', '帽子'].map(createVocabularyItem),
    environment: ['湖', '桥', '路', '山', '门', '广场', '凉亭', '路灯', '长椅', '草坪'].map(createVocabularyItem),
  },
  '学校': {
    roles: ['老师', '学生', '校长', '保安'].map(createVocabularyItem),
    items: ['书', '笔', '本子', '黑板', '粉笔', '书包', '课桌', '椅子', '橡皮', '尺子', '字典', '地球仪'].map(createVocabularyItem),
    environment: ['教室', '走廊', '操场', '图书馆', '办公室', '大门', '黑板', '讲台', '窗户', '地板'].map(createVocabularyItem),
  },
  '动物园': {
    roles: ['饲养员', '游客', '导游', '售票员'].map(createVocabularyItem),
    items: ['熊猫', '老虎', '狮子', '大象', '猴子', '长颈鹿', '兔子', '孔雀', '鹦鹉', '企鹅', '海豚', '鱼'].map(createVocabularyItem),
    environment: ['笼子', '池塘', '草地', '假山', '桥', '大门', '路', '树', '房子', '牌子'].map(createVocabularyItem),
  },
  '消防站': {
    roles: ['消防员', '司机', '指挥官'].map(createVocabularyItem),
    items: ['消防车', '水枪', '水带', '梯子', '头盔', '防护服', '斧头', '灭火器', '警报器', '对讲机', '绳索', '手套'].map(createVocabularyItem),
    environment: ['车库', '瞭望塔', '训练场', '办公室', '灯', '门', '窗', '地面', '墙', ' pole'].map(createVocabularyItem),
  },
  '警察局': {
    roles: ['警察', '警官', '警员', '司机'].map(createVocabularyItem),
    items: ['警车', '对讲机', '手铐', '警棍', '盾牌', '制服', '帽子', '枪套', '手电筒', '照相机', '记录本', '印章'].map(createVocabularyItem),
    environment: ['办公室', '牢房', '接待室', '审讯室', '停车场', '门', '窗', '桌子', '椅子', '墙'].map(createVocabularyItem),
  },
  '图书馆': {
    roles: ['图书管理员', '读者', '学生'].map(createVocabularyItem),
    items: ['书', '杂志', '报纸', '书架', '桌子', '椅子', '电脑', '借书卡', '印章', '笔', '笔记本', '书包'].map(createVocabularyItem),
    environment: ['阅览室', '书库', '服务台', '走廊', '入口', '出口', '窗户', '灯', '地板', '天花板'].map(createVocabularyItem),
  },
  '火车站': {
    roles: ['列车员', '司机', '安检员', '售票员'].map(createVocabularyItem),
    items: ['火车', '票', '行李', '座位', '行李架', '桌子', '杯子', '书', '手机', '钱包', '包', '地图'].map(createVocabularyItem),
    environment: ['站台', '轨道', '候车室', '售票处', '安检处', '出口', '入口', '大屏', '椅子', '通道'].map(createVocabularyItem),
  },
  '飞机场': {
    roles: ['飞行员', '空乘', '安检员', '地勤'].map(createVocabularyItem),
    items: ['飞机', '票', '行李', '护照', '座位', '安全带', '窗户', '桌子', '餐车', '饮料', '杂志', '耳机'].map(createVocabularyItem),
    environment: ['登机口', '跑道', '候机厅', '安检处', '行李区', '大厅', '商店', '餐厅', '厕所', '电梯'].map(createVocabularyItem),
  },
  '游泳池': {
    roles: ['救生员', '教练', '游泳者', '孩子'].map(createVocabularyItem),
    items: ['泳镜', '泳帽', '泳衣', '浮板', '救生圈', '毛巾', '拖鞋', '跳水板', '水枪', '球', '浮标', '梯子'].map(createVocabularyItem),
    environment: ['泳池', '更衣室', '淋浴间', '池边', '水', '跳台', '扶梯', '排水口', '灯', '椅子'].map(createVocabularyItem),
  },
  '公交车站': {
    roles: ['司机', '乘客', '交警'].map(createVocabularyItem),
    items: ['公交车', '票', '座位', '扶手', '吊环', '投币箱', '刷卡机', '屏幕', '报纸', '包', '手机', '雨伞'].map(createVocabularyItem),
    environment: ['车站', '站牌', '路', '树', '长椅', '遮雨棚', '马路', '人行道', '路口', '灯'].map(createVocabularyItem),
  },
  '邮局': {
    roles: ['邮递员', '营业员', '顾客'].map(createVocabularyItem),
    items: ['信', '包裹', '邮票', '信封', '明信片', '盒子', '胶带', '笔', '表格', '排队号码', '秤', '印章'].map(createVocabularyItem),
    environment: ['柜台', '窗口', '等候区', '邮箱', '架子', '桌', '椅', '门', '窗', '墙'].map(createVocabularyItem),
  },
  '面包店': {
    roles: ['面包师', '收银员', '顾客'].map(createVocabularyItem),
    items: ['面包', '蛋糕', '饼干', '甜甜圈', '牛角包', '吐司', '蛋挞', '泡芙', '马卡龙', '披萨', '三明治', '蛋卷'].map(createVocabularyItem),
    environment: ['烤箱', '展示柜', '货架', '柜台', '收银台', '门', '窗', '灯', '墙', '地板'].map(createVocabularyItem),
  },
};

/**
 * Get vocabulary for a specific scenario
 * @param scenario - The scenario name (e.g., '超市', '医院', '公园')
 * @returns Vocabulary category with roles, items, and environment
 */
export function getVocabularyForScenario(scenario: string): VocabularyCategory {
  // Try exact match first
  if (vocabularyLibrary[scenario]) {
    return vocabularyLibrary[scenario];
  }

  // Try partial match (e.g., '超级市场' -> '超市')
  for (const [key, value] of Object.entries(vocabularyLibrary)) {
    if (scenario.includes(key) || key.includes(scenario)) {
      return value;
    }
  }

  // Return a generic/default vocabulary if no match found
  return getGenericVocabulary(scenario);
}

/**
 * Generate generic vocabulary for unknown scenarios
 */
function getGenericVocabulary(scenario: string): VocabularyCategory {
  return {
    roles: [
      createVocabularyItem('人'),
      createVocabularyItem('工作人员'),
    ],
    items: [
      createVocabularyItem('物品'),
      createVocabularyItem('工具'),
      createVocabularyItem('设备'),
    ],
    environment: [
      createVocabularyItem('建筑'),
      createVocabularyItem('门'),
      createVocabularyItem('窗'),
    ],
  };
}

/**
 * Get all available scenarios
 */
export function getAllScenarios(): string[] {
  return Object.keys(vocabularyLibrary);
}

/**
 * Format vocabulary list for prompt generation
 */
export function formatVocabularyForPrompt(vocabulary: VocabularyCategory): {
  roles: string;
  items: string;
  environment: string;
} {
  const formatItems = (items: VocabularyItem[]) => {
    return items.map(item => `${item.pinyin} ${item.chinese}`).join(', ');
  };

  return {
    roles: formatItems(vocabulary.roles.slice(0, 5)),
    items: formatItems(vocabulary.items.slice(0, 8)),
    environment: formatItems(vocabulary.environment.slice(0, 5)),
  };
}
