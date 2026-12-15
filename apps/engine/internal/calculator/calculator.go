package calculator

import (
	"fmt"
	"sort"

	"buildmind/engine/internal/domain"
)

func Calculate(req domain.CalculateRequest) (domain.CalculateResponse, error) {
	if req.BuildID == "" {
		return domain.CalculateResponse{}, fmt.Errorf("buildId is required")
	}

	if req.GameVersionID == "" {
		return domain.CalculateResponse{}, fmt.Errorf("gameVersionId is required")
	}

	stats := make(map[string]domain.StatBreakdown)

	// 初始化基础属性
	for stat, base := range req.BaseStats {
		stats[stat] = domain.StatBreakdown{
			Base:              base,
			PercentMultiplier: 1,
			Sources:           []string{},
		}
	}

	// 汇总修正项
	for _, modifier := range req.Modifiers {
		if modifier.Stat == "" {
			return domain.CalculateResponse{}, fmt.Errorf(
				"modifier stat is required",
			)
		}

		result, exists := stats[modifier.Stat]
		if !exists {
			result = domain.StatBreakdown{
				PercentMultiplier: 1,
				Sources:           []string{},
			}
		}

		switch modifier.Operation {
		case domain.ModifierFlat:
			result.Flat += modifier.Value

		case domain.ModifierPercentAdd:
			result.PercentAdd += modifier.Value

		case domain.ModifierPercentMultiplier:
			result.PercentMultiplier *= 1 + modifier.Value

		default:
			return domain.CalculateResponse{}, fmt.Errorf(
				"unsupported modifier operation: %s",
				modifier.Operation,
			)
		}

		if modifier.Source != "" {
			result.Sources = append(result.Sources, modifier.Source)
		}

		stats[modifier.Stat] = result
	}

	// 计算最终属性
	keys := make([]string, 0, len(stats))
	for key := range stats {
		keys = append(keys, key)
	}
	sort.Strings(keys)

	for _, key := range keys {
		result := stats[key]

		result.Final =
			(result.Base + result.Flat) *
				(1 + result.PercentAdd) *
				result.PercentMultiplier

		stats[key] = result
	}

	return domain.CalculateResponse{
		BuildID:       req.BuildID,
		GameVersionID: req.GameVersionID,
		Stats:         stats,
	}, nil
}
