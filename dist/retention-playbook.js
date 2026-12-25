import { writeRetentionPlaybook } from './rw-launch.js';
// Run 22 (writer cg-w2): the retention playbook (or the churn discovery kit when no reasons are given) is written by writeRetentionPlaybook in src/rw-launch.ts.
export function generateRetentionPlaybook(args, annualLossShare) {
    return writeRetentionPlaybook(args, annualLossShare);
}
//# sourceMappingURL=retention-playbook.js.map