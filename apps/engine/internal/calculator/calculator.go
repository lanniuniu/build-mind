package calculator

import (
	"fmt"

	"buildmind/engine/internal/domain"
)

func Calculate(req domain.CalculateRequest) (domain.CalculateResponse, error) {
	if req.BuildID == "" {
		return domain.CalculateResponse{}, fmt.Errorf("buildId is required")
	}

	if req.GameVersionID == "" {
		return domain.CalculateResponse{}, fmt.Errorf("gameVersionId is required")
	}

	effects := make(map[string]domain.EffectBreakdown)

	for _, modifier := range req.Modifiers {
		if modifier.Stat == "" {
			return domain.CalculateResponse{}, fmt.Errorf(
				"modifier stat is required",
			)
		}

		result, exists := effects[modifier.Stat]
		if !exists {
			result = domain.EffectBreakdown{
				PercentMultiplier: 1,
				Sources:           []domain.EffectSource{},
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

		if modifier.Source.Type != "" {
			result.Sources = append(result.Sources, modifier.Source)
		}

		effects[modifier.Stat] = result
	}

	return domain.CalculateResponse{
		BuildID:       req.BuildID,
		GameVersionID: req.GameVersionID,
		Effects:       effects,
	}, nil
}
