import { Separator } from "@/components/ui/separator";

const facts = [
  "WalletConnect-ready wallet onboarding",
  "Server-side World ID proof validation",
  "Duplicate protection with in-memory storage",
];

export function ProjectFacts() {
  return (
    <div className="rounded-[2rem] border border-white/15 bg-card/55 p-5 shadow-[0_24px_80px_rgba(15,23,42,0.1)] backdrop-blur-xl">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center">
        {facts.map((fact, index) => (
          <div className="flex flex-1 items-center gap-4" key={fact}>
            <div className="h-2.5 w-2.5 rounded-full bg-primary" />
            <p className="text-sm font-medium text-foreground">{fact}</p>
            {index < facts.length - 1 ? (
              <Separator className="hidden xl:block" orientation="vertical" />
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
