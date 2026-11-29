export type WithClassName<Props> = Omit<Props, "className"> & { className?: string };
