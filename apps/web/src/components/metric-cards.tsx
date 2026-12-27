import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@midubot/ui/components/ui/card";
import { Text } from "@midubot/ui/components/ui/text";

export interface MetricItem {
  label: string;
  value: string;
  hint: string;
}

export const MetricCards = ({ items }: { items: MetricItem[] }) => (
  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    {items.map((item) => (
      <Card key={item.label} className="gap-3 py-5">
        <CardHeader className="gap-1">
          <Text>{item.label}</Text>
          <CardTitle className="text-2xl font-semibold tracking-tight tabular-nums">
            {item.value}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Text className="text-pretty">{item.hint}</Text>
        </CardContent>
      </Card>
    ))}
  </div>
);
