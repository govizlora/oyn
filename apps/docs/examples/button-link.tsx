import { Button } from "@/components/ui/oyn/button";

export default function ButtonLink() {
  return (
    <Button variant="link" render={<a href="#installation" />}>
      Installation
    </Button>
  );
}
