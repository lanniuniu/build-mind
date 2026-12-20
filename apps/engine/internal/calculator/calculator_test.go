package calculator

import (
	"math"
	"testing"

	"buildmind/engine/internal/domain"
)

func almostEqual(a, b float64) bool {
	return math.Abs(a-b) < 0.000001
}

func TestCalculateAggregatesEquipmentEffects(t *testing.T) {
	req := domain.CalculateRequest{
		BuildID:       "build-001",
		GameVersionID: "version-001",
		BaseStats: map[string]float64{
			"attack": 100,
		},
		Modifiers: []domain.Modifier{
			{
				Stat:      "strong_attack_damage",
				Operation: domain.ModifierPercentAdd,
				Value:     0.079,
				Source: domain.EffectSource{
					Type:             "equipment_set_bonus",
					EquipmentSetID:   "set-001",
					EquipmentSetName: "游历剑士装束",
					RequiredCount:    3,
					Name:             "梦想一刀 - 3件",
				},
			},
			{
				Stat:      "strong_attack_damage",
				Operation: domain.ModifierPercentAdd,
				Value:     0.05,
				Source: domain.EffectSource{
					Type:          "equipment_affix",
					EquipmentID:   "equipment-001",
					EquipmentName: "测试武器",
					AffixType:     "innate",
					Name:          "武技伤害",
				},
			},
			{
				Stat:      "strong_attack_damage",
				Operation: domain.ModifierFlat,
				Value:     10,
				Source: domain.EffectSource{
					Type:          "equipment_stat",
					EquipmentID:   "equipment-001",
					EquipmentName: "测试武器",
					Name:          "攻击力",
				},
			},
			{
				Stat:      "strong_attack_damage",
				Operation: domain.ModifierPercentMultiplier,
				Value:     0.2,
				Source: domain.EffectSource{
					Type: "equipment_affix",
					Name: "乘区测试1",
				},
			},
			{
				Stat:      "strong_attack_damage",
				Operation: domain.ModifierPercentMultiplier,
				Value:     0.1,
				Source: domain.EffectSource{
					Type: "equipment_affix",
					Name: "乘区测试2",
				},
			},
		},
	}

	result, err := Calculate(req)
	if err != nil {
		t.Fatalf("Calculate() error = %v", err)
	}

	effect, exists := result.Effects["strong_attack_damage"]
	if !exists {
		t.Fatal("expected strong_attack_damage effect")
	}

	if !almostEqual(effect.Flat, 10) {
		t.Errorf("expected flat 10, got %v", effect.Flat)
	}

	if !almostEqual(effect.PercentAdd, 0.129) {
		t.Errorf("expected percentAdd 0.129, got %v", effect.PercentAdd)
	}

	if !almostEqual(effect.PercentMultiplier, 1.32) {
		t.Errorf("expected percentMultiplier 1.32, got %v", effect.PercentMultiplier)
	}

	if len(effect.Sources) != 5 {
		t.Fatalf("expected 5 sources, got %d", len(effect.Sources))
	}

	setSource := effect.Sources[0]

	if setSource.Type != "equipment_set_bonus" {
		t.Errorf("expected source type equipment_set_bonus, got %s", setSource.Type)
	}

	if setSource.EquipmentSetID != "set-001" {
		t.Errorf("expected equipmentSetId set-001, got %s", setSource.EquipmentSetID)
	}

	if setSource.EquipmentSetName != "游历剑士装束" {
		t.Errorf("unexpected equipmentSetName: %s", setSource.EquipmentSetName)
	}

	if setSource.RequiredCount != 3 {
		t.Errorf("expected requiredCount 3, got %d", setSource.RequiredCount)
	}

	if result.BuildID != req.BuildID {
		t.Errorf("expected buildId %s, got %s", req.BuildID, result.BuildID)
	}

	if result.GameVersionID != req.GameVersionID {
		t.Errorf(
			"expected gameVersionId %s, got %s",
			req.GameVersionID,
			result.GameVersionID,
		)
	}
}

func TestCalculateEmptyModifiers(t *testing.T) {
	req := domain.CalculateRequest{
		BuildID:       "build-001",
		GameVersionID: "version-001",
		BaseStats: map[string]float64{
			"attack": 100,
		},
	}

	result, err := Calculate(req)
	if err != nil {
		t.Fatalf("Calculate() error = %v", err)
	}

	if len(result.Effects) != 0 {
		t.Errorf("expected empty effects, got %d", len(result.Effects))
	}
}

func TestCalculateRejectsInvalidOperation(t *testing.T) {
	req := domain.CalculateRequest{
		BuildID:       "build-001",
		GameVersionID: "version-001",
		Modifiers: []domain.Modifier{
			{
				Stat:      "strong_attack_damage",
				Operation: "unknown",
				Value:     0.1,
			},
		},
	}

	_, err := Calculate(req)
	if err == nil {
		t.Fatal("expected error for unsupported operation")
	}
}

func TestCalculateRejectsEmptyStat(t *testing.T) {
	req := domain.CalculateRequest{
		BuildID:       "build-001",
		GameVersionID: "version-001",
		Modifiers: []domain.Modifier{
			{
				Operation: domain.ModifierPercentAdd,
				Value:     0.1,
			},
		},
	}

	_, err := Calculate(req)
	if err == nil {
		t.Fatal("expected error for empty stat")
	}
}

func TestCalculateSkipsEmptySource(t *testing.T) {
	req := domain.CalculateRequest{
		BuildID:       "build-001",
		GameVersionID: "version-001",
		Modifiers: []domain.Modifier{
			{
				Stat:      "strong_attack_damage",
				Operation: domain.ModifierPercentAdd,
				Value:     0.079,
			},
		},
	}

	result, err := Calculate(req)
	if err != nil {
		t.Fatalf("Calculate() error = %v", err)
	}

	effect := result.Effects["strong_attack_damage"]

	if len(effect.Sources) != 0 {
		t.Errorf("expected 0 sources, got %d", len(effect.Sources))
	}
}
