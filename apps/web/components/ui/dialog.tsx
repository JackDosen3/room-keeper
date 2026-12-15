"use client";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
export const Dialog = DialogPrimitive.Root;
export function DialogContent({
  title,
  description,
  wide = false,
  children,
}: {
  title: string;
  description?: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-sm" />
      <DialogPrimitive.Content
        className={cn(
          "fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white shadow-2xl",
          wide
            ? "flex max-h-[94dvh] max-w-[920px] flex-col overflow-hidden"
            : "max-h-[90vh] max-w-xl overflow-y-auto p-7",
        )}
      >
        <div className={wide ? "relative shrink-0 border-b border-slate-200 px-4 py-4 sm:px-8 sm:py-5" : undefined}>
          <DialogPrimitive.Title className="pr-8 text-xl font-bold text-slate-900">
            {title}
          </DialogPrimitive.Title>
          <DialogPrimitive.Description
            className={wide ? "mt-1 break-keep text-xs text-slate-500 sm:text-sm" : "mt-2 text-sm text-slate-500"}
          >
            {description || "내용을 확인하고 저장해 주세요."}
          </DialogPrimitive.Description>
          <DialogPrimitive.Close
            className="absolute right-5 top-5 rounded-md p-1 text-slate-400 hover:bg-slate-100"
            aria-label="닫기"
          >
            <X size={20} />
          </DialogPrimitive.Close>
        </div>
        <div className={wide ? "flex min-h-0 flex-col" : "mt-6"}>{children}</div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
