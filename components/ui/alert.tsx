import { cn } from "@/lib/utils/cn";

type AlertProps = React.HTMLAttributes<HTMLDivElement>;

export function Alert({ className, ...props }: AlertProps) {
  return (
    <div
      className={cn(
        "rounded-[1.5rem] border border-border bg-secondary/45 p-4 backdrop-blur",
        className,
      )}
      role="alert"
      {...props}
    />
  );
}
