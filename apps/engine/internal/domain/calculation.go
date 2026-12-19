package domain

type ModifierOperation string

const (
	ModifierFlat              ModifierOperation = "flat"
	ModifierPercentAdd        ModifierOperation = "percent_add"
	ModifierPercentMultiplier ModifierOperation = "percent_multiplier"
)

type Modifier struct {
	Stat      string            `json:"stat"`
	Operation ModifierOperation `json:"operation"`
	Value     float64           `json:"value"`
	Source    string            `json:"source"`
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
	Flat              float64  `json:"flat"`
	PercentAdd        float64  `json:"percentAdd"`
	PercentMultiplier float64  `json:"percentMultiplier"`
	Sources           []string `json:"sources"`
}

type CalculateResponse struct {
	BuildID       string                     `json:"buildId"`
	GameVersionID string                     `json:"gameVersionId"`
	Effects       map[string]EffectBreakdown `json:"effects"`
}
