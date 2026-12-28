import { Input } from "@registry/ceramic/input";

export default function InputDemo() {
  return (
    <div style={{ width: "min(100%, 20rem)" }}>
      <Input aria-label="Recording name" placeholder="Name your recording" />
    </div>
  );
}
