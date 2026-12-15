package calculator

import (
	"math"
	"testing"

	"buildmind/engine/internal/domain"
)

func TestCalculate(t *testing.T) {
	req := domain.CalculateRequest{
		BuildID:       "build-001",
		GameVersionID: "version-001",
		BaseStats: map[string]float64{
			"attack": 100,
		},
		Modifiers: []domain.Modifier{
			{
				Stat:      "attack",
				Operation: domain.ModifierFlat,
				Value:     20,
				Source:    "weapon",
			},
			{
				Stat:      "attack",
				Operation: domain.ModifierPercentAdd,
				Value:     0.1,
				Source:    "affix-a",
			},
			{
				Stat:      "attack",
				Operation: domain.ModifierPercentMultiplier,
				Value:     0.2,
				Source:    "skill-a",
			},
		},
	}

	result, err := Calculate(req)
	if err != nil {
		t.Fatalf("Calculate() error = %v", err)
	}

	actual := result.Stats["attack"].Final
	expected := 158.4

	if math.Abs(actual-expected) > 0.000001 {
		t.Errorf("expected %v, got %v", expected, actual)
	}
}
