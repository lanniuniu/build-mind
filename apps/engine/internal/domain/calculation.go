package domain

type ModifierOperation string

const (
	ModifierFlat              ModifierOperation = "flat"
	ModifierPercentAdd        ModifierOperation = "percent_add"
	ModifierPercentMultiplier ModifierOperation = "percent_multiplier"
)

// EffectSource 描述一条装备效果的来源。
// 根据 Type 判断具体使用哪些字段。
type EffectSource struct {
	Type string `json:"type"`

	// equipment_stat / equipment_affix
	EquipmentID   string `json:"equipmentId,omitempty"`
	EquipmentName string `json:"equipmentName,omitempty"`

	// equipment_affix
	AffixType string `json:"affixType,omitempty"`

	// equipment_set_bonus
	EquipmentSetID   string `json:"equipmentSetId,omitempty"`
	EquipmentSetName string `json:"equipmentSetName,omitempty"`
	RequiredCount    int    `json:"requiredCount,omitempty"`

	// 所有来源类型共用
	Name string `json:"name"`
}

type Modifier struct {
	Stat      string            `json:"stat"`
	Operation ModifierOperation `json:"operation"`
	Value     float64           `json:"value"`
	Source    EffectSource      `json:"source"`
}

type CalculateRequest struct {
	BuildID       string `json:"buildId"`
	GameVersionID string `json:"gameVersionId"`

	// 暂时保留请求字段，兼容现有 NestJS 调用。
	// 当前装备效果聚合阶段不使用角色基础属性。
	BaseStats map[string]float64 `json:"baseStats"`

	Modifiers []Modifier `json:"modifiers"`
}

// EffectBreakdown 表示某项效果从装备中聚合得到的加成。
// 这里不计算角色最终属性。
type EffectBreakdown struct {
	Flat              float64        `json:"flat"`
	PercentAdd        float64        `json:"percentAdd"`
	PercentMultiplier float64        `json:"percentMultiplier"`
	Sources           []EffectSource `json:"sources"`
}

type CalculateResponse struct {
	BuildID       string                     `json:"buildId"`
	GameVersionID string                     `json:"gameVersionId"`
	Effects       map[string]EffectBreakdown `json:"effects"`
}
