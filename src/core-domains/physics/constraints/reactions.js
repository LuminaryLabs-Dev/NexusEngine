import { canonical, unique, requireValue as check } from "../integration/integration-contracts.js";
import { evaluateConstraintBreak } from "./constraints-contracts.js";

// Apply after convergence inside the same atomic tick as the Body commit.
// Use final row reactions, including contact loading, never commanded effort.
export function commitReactions(registry,records,report) {
  const reactions=unique(report.joints), events=[];
  for (const {constraint,status,revision} of records) {
    if (status!=="enabled") continue;
    const id=constraint.id, reaction=reactions.get(id);
    check(reaction && registry.getRecord(id)?.revision===revision,"stale constraint reaction");
    const measurement=reaction.evaluation.measurement;
    check(measurement.tickId===report.tickId &&
      canonical(evaluateConstraintBreak(constraint.breakPolicy,measurement))===canonical(reaction.evaluation),
      "invalid reaction measurement");
    if (!reaction.evaluation.shouldBreak) continue;
    registry.breakConstraint({operationId:JSON.stringify(["break",id,revision,report.tickId]),
      constraintId:id,expectedRevision:revision,measurement});
    events.push({id,type:"break",measurement});
  }
  return events;
}
