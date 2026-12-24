# BuildMind · Nioh 3 首批真实数据（Wayfarer Set）

本包用于先验证 BuildMind 现有装备导入流程，不是完整 Nioh 3 数据集。

## 内容
- `effect-definitions.json`：2 个有明确效果代码映射的效果定义。
- `equipment-sets.json`：Wayfarer Set，包含 2/3/4/5/6 件的累计套装阈值。
- `wayfarer-equipment.json`：5 件真实防具名称及部位。
- `import-equipment.payload.json`：可作为现有 `POST .../imports/equipment/preview` 的请求体。

## 来源
https://arpgdb.com/nioh-3/items/wayfarer-set/

页面记录：
- Light Armor
- 2 件：Life Recovery (Arts Proficiency Attack) D
- 3 件：Strong Attack Damage +7.9%
- 4 件：Martial Art Ki Damage +9.1%
- 5 件：Damage Bonus (Heart)
- 6 件：Rising Tide
- 部件：Wayfarer's Headband / Vest / Sleevelets / Hakama / Footwear

## 重要限制
1. 此包只有 1 套装、5 件防具，不能称为完整数据集。
2. 部件只录入真实名称、部位和轻甲分类；没有来源确认的单件重量、坚忍度、稀有度、需求能力值、固有词条，不伪造填充。
3. `strong_attack_damage` 和 `weapon_skill_ki_damage` 有效果代码；其他三条保留真实描述，但不假装 Go 引擎已支持计算。
4. 5 件装备不包含武器/饰品，也不包含 DLC 数据。
5. 若当前数据库已存在同名记录，现有导入器可能跳过；生产库为空时可按正常流程预览和导入。
6. 先导入 `effect-definitions.json` 中的效果定义，再调用装备导入接口。此文件是定义列表，不是装备导入接口的请求体。

## 导入步骤
1. 先将 `effect-definitions.json` 的数组逐条 POST 到：
   `POST /games/:gameId/versions/:versionId/effect-definitions`
2. 将 `import-equipment.payload.json` POST 到：
   `POST /games/:gameId/versions/:versionId/imports/equipment/preview`
3. 确认预览无错误后，将同一请求体 POST 到：
   `POST /games/:gameId/versions/:versionId/imports/equipment`

请勿运行 demo seed 脚本。
