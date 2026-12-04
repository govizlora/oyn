import { StarIcon } from "@phosphor-icons/react/ssr";
import { Button } from "@/components/ui/oyn/button";

export default function ButtonIconSizes() {
  return (["icon-xs", "icon-sm", "icon", "icon-lg"] as const).map((size) => (
    <Button key={size} size={size} aria-label="Favorite">
      <StarIcon size="1em" aria-hidden="true" />
    </Button>
  ));
}
