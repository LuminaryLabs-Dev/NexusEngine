import {createEngine} from "nexusengine";
import {createTransactionLedgerKit} from "nexusengine/domains/runtime/transaction";
import * as S from "nexusengine/domains/simulation";
function run(cash) {
  const cost = {account:"cash",amount:5};
  const {n} = createEngine({kits:[
    createTransactionLedgerKit(), S.createSimulationKit(),
    S.createEconomyAccountKit({accounts:{cash}}),
    S.createFacilityOperationsKit({facilities:[{
      id:"mill",status:"closed",intervalSeconds:1,firstAt:1,
      output:{account:"cash",amount:4},upkeep:{account:"cash",amount:1}
    }]}),
    S.createLifecycleProgressionKit({items:[{
      id:"open-mill",durationSeconds:0,cost,effects:{
        economy:{account:"cash",amount:2},
        facility:{facilityId:"mill",status:"open"}
      }
    }]}),
    S.createLifecycleEconomyAdapterKit(),
    S.createLifecycleFacilityAdapterKit(),
    S.createFacilityEconomyAdapterKit()
  ]});
  const balance = () => n.economy.getState().accounts.cash;
  const status = () => n.facilityOperations.getState().facilities[0].status;
  if (!n.economy.canAfford(cost.account,cost.amount))
    return ["declined", balance(), status()];
  const lifecycleReceipt = n.lifecycleProgression.start({
    operationId:"open:1",itemId:"open-mill"
  });
  const debit = {operationId:"pay:1",lifecycleReceipt};
  n.lifecycleEconomy.apply(debit);
  n.lifecycleEconomy.apply(debit);
  const next = balance();
  n.lifecycleFacility.apply({operationId:"unlock:1",lifecycleReceipt});
  const facilityReceipt = n.facilityOperations.advance({
    operationId:"cycle:1",delta:1
  });
  n.facilityEconomy.apply({operationId:"yield:1",facilityReceipt});
  return [cash,next,balance(),status()];
}
console.log(run(20),run(4));
