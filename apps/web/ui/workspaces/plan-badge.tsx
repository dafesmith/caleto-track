import { caletoPlanName } from "@/lib/caleto/plans";
import { PlanProps } from "@/lib/types";
import { Badge } from "@dub/ui";

export default function PlanBadge({ plan }: { plan: PlanProps }) {
  return (
    <Badge
      variant={
        plan === "enterprise"
          ? "violetGradient"
          : plan === "advanced"
            ? "amberGradient"
            : plan.startsWith("business")
              ? "blueGradient"
              : plan === "pro"
                ? "blueGradient"
                : "neutralGradient"
      }
    >
      {caletoPlanName(plan)}
    </Badge>
  );
}
