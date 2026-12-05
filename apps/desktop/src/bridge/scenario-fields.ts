import { Schema } from "effect";

export const scenarioTitleMaxLength = 80;
export const scenarioDescriptionMaxLength = 300;

export const ScenarioTitle = Schema.String.check(Schema.isMaxLength(scenarioTitleMaxLength));
export const ScenarioDescription = Schema.String.check(
  Schema.isMaxLength(scenarioDescriptionMaxLength),
);
