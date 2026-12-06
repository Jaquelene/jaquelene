import { Schema } from "effect";

export const fileKinds = ["document", "image"] as const;
export const FileKind = Schema.Literals(fileKinds);
export type FileKind = typeof FileKind.Type;

export const isFileKind = Schema.is(FileKind);

export const fileSources = ["generated", "added"] as const;
export const FileSource = Schema.Literals(fileSources);
export type FileSource = typeof FileSource.Type;
