import * as React from "react";
import { Popover } from "@base-ui/react/popover";
import { CircleHelp } from "lucide-react";
import { cn } from "cn";

interface HelpTipProps {
  content: React.ReactNode;
  label?: string;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  className?: string;
  iconClassName?: string;
}

/**
 * Ícone compacto de ajuda ("?") que exibe instruções ao passar o mouse (hover)
 * ou ao clicar/tocar, mantendo a interface limpa e concisa.
 */
export function HelpTip({
  content,
  label = "Mais informações",
  side = "top",
  align = "center",
  className,
  iconClassName,
}: HelpTipProps) {
  return (
    <Popover.Root>
      <Popover.Trigger
        type="button"
        openOnHover
        delay={120}
        closeDelay={100}
        aria-label={label}
        onClick={(e) => {
          e.stopPropagation();
        }}
        className={cn(
          "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-brand-light hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 cursor-pointer align-middle",
          className
        )}
      >
        <CircleHelp className={cn("h-3.5 w-3.5", iconClassName)} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          side={side}
          align={align}
          sideOffset={6}
          collisionPadding={10}
          className="z-[70]"
        >
          <Popover.Popup className="max-w-64 rounded-lg border border-gray-200 bg-ink px-2.5 py-2 text-[11px] leading-relaxed font-normal text-white shadow-lg outline-none">
            <Popover.Description className="text-[11px] leading-relaxed text-white/95 m-0">
              {content}
            </Popover.Description>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
