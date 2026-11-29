import { Greeter } from "@jaquelene/greeter";
import { ManagedRuntime } from "effect";

export const runtime = ManagedRuntime.make(Greeter.layer);
