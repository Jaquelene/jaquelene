import { Schema } from "effect";

export const scenarioTitleMaxLength = 80;
export const scenarioDescriptionMaxLength = 300;

export const ScenarioTitleText = Schema.String.check(Schema.isMaxLength(scenarioTitleMaxLength));
export const ScenarioDescriptionText = Schema.String.check(
  Schema.isMaxLength(scenarioDescriptionMaxLength),
);
