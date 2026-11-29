import { Greeter } from "@jaquelene/core/greeter";
import { ManagedRuntime } from "effect";

export const runtime = ManagedRuntime.make(Greeter.layer);
