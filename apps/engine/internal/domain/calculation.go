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
	BuildID       string             `json:"buildId"`
	GameVersionID string             `json:"gameVersionId"`
	BaseStats     map[string]float64 `json:"baseStats"`
	Modifiers     []Modifier         `json:"modifiers"`
}

type StatBreakdown struct {
	Base              float64  `json:"base"`
	Flat              float64  `json:"flat"`
	PercentAdd        float64  `json:"percentAdd"`
	PercentMultiplier float64  `json:"percentMultiplier"`
	Final             float64  `json:"final"`
	Sources           []string `json:"sources"`
}

type CalculateResponse struct {
	BuildID       string                   `json:"buildId"`
	GameVersionID string                   `json:"gameVersionId"`
	Stats         map[string]StatBreakdown `json:"stats"`
}
