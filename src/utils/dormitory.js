// src/utils/dormitory.js
// 寮（dormitory）関連の共通定数・ヘルパー（DormitoriesView / RoomsView 共通利用）

export const GENDER_TYPES = [
  { value: 'male',   label: '男性専用', tagType: 'primary' },
  { value: 'female', label: '女性専用', tagType: 'danger'  },
  { value: 'mixed',  label: '男女混合', tagType: 'warning' }
]

const GENDER_TYPE_MAP = Object.fromEntries(GENDER_TYPES.map(g => [g.value, g]))

export function genderLabel(val) {
  return GENDER_TYPE_MAP[val]?.label || val || '-'
}

export function genderTagType(val) {
  return GENDER_TYPE_MAP[val]?.tagType || 'info'
}

/**
 * 都道府県・市区町村・町域・丁目番地号・建物名を結合した住所文字列を返す
 * @param {{ prefecture?: string, city?: string, town?: string, address_line?: string, building_name?: string }} d
 */
export function fullAddress(d) {
  const parts = [d.prefecture, d.city, d.town, d.address_line, d.building_name].filter(Boolean)
  return parts.join('') || '-'
}

export const PREFECTURES = [
  '北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県',
  '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県',
  '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県',
  '静岡県', '愛知県', '三重県', '滋賀県', '京都府', '大阪府', '兵庫県',
  '奈良県', '和歌山県', '鳥取県', '島根県', '岡山県', '広島県', '山口県',
  '徳島県', '香川県', '愛媛県', '高知県', '福岡県', '佐賀県', '長崎県',
  '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県'
]
