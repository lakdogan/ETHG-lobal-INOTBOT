import { Badge } from "@/components/ui/badge";

type Tone = "neutral" | "success" | "warning" | "danger";

interface StatusBadgeProps {
  label: string;
  tone: Tone;
}

export function StatusBadge({ label, tone }: StatusBadgeProps) {
  return <Badge variant={tone}>{label}</Badge>;
}
